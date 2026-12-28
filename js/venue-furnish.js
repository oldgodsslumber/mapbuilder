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
  // (a room of its own; a workshop's floor is one room, its areas open to each other: R.AREAS' works)
  const shut = (area) => !!area.room && !(R.AREAS[area.kind] || {}).works;
  const range = (lo, hi, step) => { const out = []; for (let v = lo; v <= hi + 1e-9; v += step) out.push(+v.toFixed(3)); return out; };

  // ---- the place being furnished ---------------------------------------------------------------------
  // A vault's door (js/furnish-utility.js: its frame, right through a wall as thick as F.VAULT_WALL): the wall
  // between it and the room before it made that thick, into the vault; the plan's door the gap its frame
  // fills, d.leaf the opening in the frame, the slab swinging out of the vault, the barred day gate into it
  // (js/interiors.js I.shell draws both). d.vault: where its piece stands.
  const VAULT = { w: 2.3, d: 1.77 };
  const vaultWall = (plan, H) => {
    for (const d of plan.doors.filter((q) => q.kind === 'vault' && !q.leaf)) {
      const a = plan.areas.find((q) => q.id === d.into), c = plan.areas.find((q) => q.id === d.from), wi = d.wi, w = plan.walls[wi], ax = w.x1 - w.x0 >= w.y1 - w.y0, i = ax ? 0 : 1, j = 1 - i, lo = a.rect[i], hi = a.rect[i + 2], s0 = Math.max(lo, c.rect[i]), s1 = Math.min(hi, c.rect[i + 2]);
      const past = a.rect[j] > c.rect[j], out = past ? -1 : 1, near = past ? (ax ? w.y0 : w.x0) : ax ? w.y1 : w.x1, far = near - out * F.VAULT_WALL, W = Math.min(VAULT.w, Math.max(2.2, s1 - s0 - 0.04)), gw = +(W + 0.004).toFixed(3);
      // (out of the way of the room's other doors)
      const others = plan.doors.filter((q) => q !== d && q.wall === 'inner' && (q.into === c.id || q.from === c.id) && q.kind !== 'vault').map((q) => { const v = plan.walls[q.wi], h = v.x1 - v.x0 >= v.y1 - v.y0; return [h ? q.x : (v.x0 + v.x1) / 2, h ? (v.y0 + v.y1) / 2 : q.x][i]; }), at = [s0 + gw / 2 + 0.02, s1 - gw / 2 - 0.02].sort((p, q) => Math.min(...others.map((v) => Math.abs(v - q)), 9) - Math.min(...others.map((v) => Math.abs(v - p)), 9)), x = +(s1 - s0 < gw + 0.05 ? (s0 + s1) / 2 : at[0]).toFixed(3);
      const turn = ax ? (out < 0 ? 0 : PI) : out > 0 ? PI / 2 : -PI / 2, plus = turn === 0 || turn === PI / 2 ? 1 : -1, op = F.vaultOpening({ d: VAULT.d }), p = plus > 0 ? x + op.ox0 : x - op.ox0 - op.ow, lf = { a: +p.toFixed(3), b: +(p + op.ow).toFixed(3), h: op.oh }, end = x - s0 > s1 - x, h = Math.min(2.8, Math.max(2.4, H - 0.12));
      const wall = (p0, p1, q0, q1) => (ax ? { x0: p0, y0: q0, x1: p1, y1: q1 } : { x0: q0, y0: p0, x1: q1, y1: p1 }), w0 = ax ? w.x0 : w.y0, w1 = ax ? w.x1 : w.y1, t0 = ax ? w.y0 : w.x0, t1 = ax ? w.y1 : w.x1;
      // (the wall as it was, either side of the vault's part of it)
      plan.walls[wi] = wall(lo, hi, Math.min(near, far), Math.max(near, far));
      for (const [u, v] of [[w0, lo], [hi, w1]]) if (v - u > 0.01) { plan.walls.push(Object.assign({}, w, wall(u, v, t0, t1))); for (const q of plan.doors) if (q !== d && q.wall === 'inner' && q.wi === wi && q.x > u && q.x < v) q.wi = plan.walls.length - 1; }
      a.rect = a.rect.slice(); a.rect[past ? j : j + 2] = +far.toFixed(4); plan.rooms[a.room] = Object.assign({}, plan.rooms[a.room], { rect: a.rect.slice() });
      const use = (v) => (ax ? [0, out * v] : [out * v, 0]), box = (u0, u1, v0, v1) => { const l = wall(u0, u1, Math.min(v0, v1), Math.max(v0, v1)); return [l.x0, l.y0, l.x1, l.y1]; };
      Object.assign(d, { x, w: gw, top: +(h + 0.002).toFixed(3), swing: out, hinge: undefined, use: use(0.8), leaf: Object.assign({ hinge: end ? 'end' : 'start' }, lf), floor: [box(lf.a - (end ? 0.1 : 0.45), lf.b + (end ? 0.45 : 0.1), near, near + out * 1.6), box(lf.a - 0.03, lf.b + 0.03, far, far - out * 1.15)] });
      d.vault = { at: ax ? [x, far] : [far, x], out: ax ? [0, out] : [out, 0], turn, w: W, d: VAULT.d, h };
      plan.doors.push(Object.assign({}, d, { kind: 'daygate', same: true, swing: -out, use: use(-0.1), leaf: Object.assign({ hinge: end ? 'start' : 'end' }, lf) }));
    }
  };
  function Place(plan0, def, opt) {
    const region = plan0.room.region, reg = R.REGIONS[region], rnd = C.rng(((opt.seed || 1) >>> 0) * 6151 + 29);
    const room = Object.assign({}, plan0.room, { recipe: String(def.replaces || 'bar').split('/')[0], place: def.id, seed: (opt.seed || 1) >>> 0, H: opt.H || 3.2, region, look: opt.look });
    if (!I.RECIPES[room.recipe] && room.recipe !== 'works') room.recipe = 'shop'; // (its own kind, for its services: js/interiors.js)
    const plan = Object.assign({}, plan0, { room, doors: plan0.doors.map((d) => Object.assign({}, d)), areas: plan0.areas.map((a) => Object.assign({}, a)), targets: [], pieces: null, staff: [], mouths: [], walls: plan0.walls.slice(), rooms: plan0.rooms.slice() });
    vaultWall(plan, room.H);
    // (a door to a room for singing has a window in it)
    for (const d of plan.doors) if (d.kind === 'suite' || (d.into && R.AREAS[String(d.into).replace(/ \d+$/, '')] || {}).door) d.lite = true;
    plan.doors[0].kind = 'front'; plan.doors[0].glass = true; plan.doors[0].top = plan.doors[0].top || 2.2;
    room.doors = [plan.doors[0]]; room.windows = plan.windows;
    const L = I.Layout(room), S = { L, plan, def, opt, region, reg, rnd, H: room.H, W: room.W, D: room.D, keep: (plan0.keep || []).map((r) => r.slice()), ways: plan0.ways || [], sets: {}, food: !!(def.serves || def.line), hold: (plan0.areas || []).filter((a) => a.on) };
    plan.pieces = L.pieces;
    Object.defineProperty(plan, 'L', { value: L }); // (js/interiors.js puts the services in with it; not saved)
    for (const d of plan.doors) { d.at = I.doorMid(plan, d); if (d.kind === 'bay') d.top = d.h || 3.6; }
    const pick = (l) => l[Math.floor(rnd() * l.length)];
    S.pick = pick;
    S.shuffle = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // (doors: the floor each side of one, and its leaf's swing)
    // (the floor before a stage, a DJ, a drink machine; a tiny place has none to spare)
    for (const a of S.hold) if (a.front && S.W * S.D >= 30) S.keep.push(a.front);
    for (const d of plan.doors) {
      // (a hall inside a building: a door in any of its four walls)
      if (d.wall === 'left' || d.wall === 'right') { const h = d.w / 2 + 0.05; S.keep.push(d.wall === 'left' ? [0, d.x - h, 1.0, d.x + h] : [S.W - 1.0, d.x - h, S.W, d.x + h]); (S.swings = S.swings || []).push(S.keep[S.keep.length - 1]); continue; }
      const w = d.wall === 'inner' ? plan.walls[d.wi] : null, sw = !!w && w.x1 - w.x0 < w.y1 - w.y0, h = d.w / 2 + 0.05, deep = Math.max(reg.aisle, d.w + 0.04);
      // (the side it opens away from: a step in; a small restroom that opens outward, less)
      const past = d.kind === 'restroom' && reg.restroom.out ? 0.6 : 0.8;
      const out = d.wall === 'front' ? [0, S.W * S.D < 30 ? 0.95 : 1.3] : d.wall === 'back' ? [1.0, 0] : d.fixed ? [0.5, 0.5] : d.swing > 0 ? [past, deep] : [deep, past];
      const y = d.wall === 'front' ? [0, 0] : d.wall === 'back' ? [S.D, S.D] : sw ? [w.x0, w.x1] : [w.y0, w.y1];
      if (d.leaf) { if (!d.same) S.keep.push(...d.floor); continue; } // (a vault's: its own)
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
      if (o.hung && S.leaves && p.z0 < 2.1 && R.clubby(def) && rs.some((r) => S.leaves.some((k) => over(r, k)))) return false; // (a club's sconces and pictures: clear of the doors as they open)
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
    // a wall put up while furnishing, and a door in it (o: x, w, swing): the staff's way behind a counter
    S.wallUp = (w, o) => {
      plan.walls.push(w); lined.push([w.x0, w.y0, w.x1, w.y1]); if (!o) return null;
      const d = Object.assign({ wall: 'inner', wi: plan.walls.length - 1, kind: 'staff', lite: true, own: true }, o); plan.doors.push(d); d.at = I.doorMid(plan, d);
      const sw = w.x1 - w.x0 < w.y1 - w.y0, h = d.w / 2 + 0.05, out = d.swing > 0 ? [0.75, d.w + 0.04] : [d.w + 0.04, 0.75];
      S.keep.push(sw ? [w.x0 - out[0], d.x - h, w.x1 + out[1], d.x + h] : [d.x - h, w.y0 - out[0], d.x + h, w.y1 + out[1]]);
      return (d.room = S.keep[S.keep.length - 1]);
    };
    S.wallsDown = (n) => { plan.doors = plan.doors.filter((d) => !(d.own && d.wi >= n)); plan.walls.length = n; lined.length = n; };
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
          if (!front || (S.clear(r, p.group, { in: shut(area) ? area.rect : null, own: area.id }) && (!o.reach || o.reach(r)) && !(o.offWays && S.ways.some((k) => over(k, r))))) { p.front = r; p.wallAt = g; p.u = u; if (o.hold) S.keep.push(r); return p; }
          L.pieces.pop();
        }
      }
      return null;
    };
    // (runs to 5 cm: the lengths tried share their shapes)
    const size = (spec, dims) => { const def2 = F.families[spec.family], s = Object.assign({}, spec); for (const k in dims) { const r = typeof def2.dims[k] === 'function' ? def2.dims[k](s) : def2.dims[k]; s[k] = +Math.max(r[0], Math.min(r[1], k === 'length' || k === 'side' ? Math.floor(dims[k] * 20 + 1e-6) / 20 : dims[k])).toFixed(3); } return s; };
    S.size = size;

    // ---- step 6: the style -----------------------------------------------------------------------------
    const MOODS = R.moodsFor(def, region), moods = Object.keys(MOODS).filter((m) => !MOODS[m].kept), near = (S.near = (opt.near || []).filter(Boolean)), kin = near.filter((n) => n.venue === def.id), left = moods.filter((m) => !kin.some((n) => n.region === region && n.mood === m));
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
      if (S.food && (obj === 'table' || obj === 'long table') && made[id].colors) { const k = area && def.serves ? area.id : '', c = (S.tops = S.tops || {})[k] = S.tops[k] || made[id].colors; if (made[id].colors !== c) made[id] = Object.assign({}, made[id], { colors: c }); }
      // (the host's stand and the servers' station: one finish, in the place's own wood or dark, never a stray color)
      if (S.food && (obj === 'host stand' || obj === 'server station') && made[id].colors && !(S.stained = S.stained || new Set()).has(id)) {
        const m = made[id], dark = S.stationDark = S.stationDark != null ? S.stationDark : S.mood.dado ? pick(S.mood.dado) : 0x2a2624, fin = m.finish === 'stainless' ? 'stainless' : (S.stationFin = S.stationFin || (m.finish === 'laminate' && !S.mood.dado ? 'black' : m.finish)), wood = F.STAIN[S.wood];
        made[id] = Object.assign({}, m, { finish: fin }, fin !== 'stainless' && m.top === 'stainless' ? { top: 'stone' } : {}, { colors: Object.assign({}, m.colors, { lam: dark, topLam: 0xe4ddd0, accent: dark }, wood != null ? { wood } : {}) }); S.stained.add(id);
      }
      // (its seats in the place's own shades: one for the soft seats, one for the stools and chairs)
      if (S.mood.cover && made[id].colors && made[id].colors.cover != null && !(S.housed = S.housed || new Set()).has(id)) {
        const c = (S.covers = S.covers || S.shuffle(S.mood.cover)), v = obj === 'bar stool' || obj === 'chair' ? c[1 % c.length] : c[0];
        made[id] = Object.assign({}, made[id], { colors: Object.assign({}, made[id].colors, { cover: v }) }); S.housed.add(id);
      }
      // (what is ordered at and carried back to: the place's own color, as its seats)
      if (S.mood.cover && (obj === 'order counter' || obj === 'tray return') && made[id].colors && !(S.branded = S.branded || new Set()).has(id)) { const c = (S.covers = S.covers || S.shuffle(S.mood.cover))[0]; made[id] = Object.assign({}, made[id], { colors: Object.assign({}, made[id].colors, { lam: c }) }); S.branded.add(id); }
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
        if (!S.clear(r, grp, { own: area.id })) { L.pieces.pop(); continue; }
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
  const gridOf = (S, bounds, set, gap, stag, few, turns = [0, 1]) => {
    const all = [];
    for (const turn of turns) {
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
    'lottery stand': (S, area) => onWallKit(S, area, 'lottery stand', fixture(S, 'lottery stand'), { front: 0.7 }),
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
    const step = (d) => { const w = S.plan.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, s = roomPast(S, d) === area.room ? d.swing || 1 : -(d.swing || 1); if (d.leaf) { const m = (d.leaf.a + d.leaf.b) / 2, k = s * ((s === d.swing) === (d.kind === 'vault') ? 1.05 : 0.7); return sw ? [d.at[0] + k, m] : [m, d.at[1] + k]; } return sw ? [d.at[0] + s * 0.45, d.at[1]] : [d.at[0], d.at[1] + s * 0.45]; };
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
    const reach = shut(area) ? reachIn(S, area) : null;
    for (const sp of [].concat(spec)) {
      const p = S.stand(area, walls, sp, Object.assign({ role: obj, front: (R.OBJECTS[obj] || { clear: { front: 0.6 } }).clear.front, in: area.rect, reach }, o));
      if (p) { p.must = !!o.must; const c = [(p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2]; S.aim('the ' + obj, c[0], c[1], p, 0.35); return p; }
    }
    return null;
  };
  const sizes = (S, obj, area, fix, ws, more = {}, key = '') => ws.map((w) => S.make(obj, area, fix, Object.assign({ w }, more), key));
  const kitchen = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    // (a drive-through: its window's station before anything, the bags handed out over it)
    const win = driveOf(S, area); if (win && !driveUnit(S, area, win, 'food')) return false;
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
    if (S.def.inner) return true; // (a hall inside a building: the building's panel is elsewhere)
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
    const stockOf = R.calls(S.def) ? ['boxes'] : null, first = racks(S, area, W, stockOf || ['bottles'], 'stockroom', 1);
    panel(S, area);
    if (!S.plan.areas.some((a) => a.kind === 'utility') && !small) kit(S, area, W, 'mop sink', S.make('mop sink', area));
    if (S.plan.areas.some((a) => a.kind === 'bar') && !small) kit(S, area, W, 'kegs', S.make('kegs', area));
    const n = first + racks(S, area, W, stockOf || ['boxes', 'crates', 'cans', 'mixed', 'bottles'], 'stockroom');
    // (a big one: racks back to back down its middle too, room to walk all round them)
    const [x0, y0, x1, y1] = area.rect, along = x1 - x0 >= y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, walk = 0.8, run = (along ? x1 - x0 : y1 - y0) - 2 * (0.5 + walk), reach = reachIn(S, area), goods = S.shuffle(stockOf || ['boxes', 'crates', 'cans', 'mixed', 'bottles']);
    for (let len = run; len >= 0.9; len -= 0.3) if (S.attempt(() => {
      const k = Math.max(1, Math.ceil(len / 1.5)), w = Math.max(0.7, len / k), grp = 'racks ' + area.id;
      let r = null;
      for (let i = 0; i < k; i++) for (const s of [-1, 1]) {
        const sp = S.L.rolled('rack', 'stockroom', { kind: ['wire'], goods: [goods[(2 * i + (s + 1) / 2) % goods.length]] }, { w, d: 0.46 }), d = S.deep(sp) / 2 + 0.01, u = (i - (k - 1) / 2) * (w + 0.01);
        const p = S.put(area, sp, along ? cx + u : cx + s * d, along ? cy + s * d : cy + u, along ? (s < 0 ? 0 : PI) : s < 0 ? -PI / 2 : PI / 2, 0, { role: 'storage rack', group: grp });
        if (!p) return false;
        r = r ? boxOf([r, p.rect]) : p.rect;
      }
      const ring = [r[0] - walk, r[1] - walk, r[2] + walk, r[3] + walk];
      return S.clear(ring, grp, { in: area.rect }) && reach([r[0] - 0.45, r[1], r[0] - 0.35, r[3]]) && reach([r[2] + 0.35, r[1], r[2] + 0.45, r[3]]);
    })) break;
    if (!n) return kit(S, area, W, 'storage rack', [0.9, 0.7, 0.6].map((v) => S.L.roll('rack', 'stockroom', { kind: ['wire'], goods: stockOf || ['bottles'] }, { w: v, d: 0.36 })), { front: 0.5, must: true });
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
  // (a theater or a clinic: its closet's sink before the panel)
  const sinkFirst = (S) => ['theater', 'rehab'].includes(sells(S));
  const utility = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const W = wallOrder(S, area, area.layout), ok = kit(S, area, W, 'mop sink', S.make('mop sink', area), { must: true, front: 0.45 }) || kit(S, area, W, 'mop sink', S.make('mop sink', area, null, { w: 0.61, d: 0.61 }), { must: true, front: 0.4, step: 0.05 });
    if (house(S) || sinkFirst(S)) panel(S, area); // (its sink before the panel's own floor is spoken for)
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
    for (const s of S.shuffle([-1, 1])) { const u = b.u + s * hw, g = b.wallAt; if (u - S.wide(ds) / 2 < g.a + 0.02 || u + S.wide(ds) / 2 > g.b - 0.02 || (S.leaves || []).some((k) => over(k, S.rect(g, u - S.wide(ds) / 2, u + S.wide(ds) / 2, 0, 0.3)))) continue; if (S.onWall(area, g, u, ds, { role: 'dispensers', off: 0, hung: true, free: true })) break; }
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
    const side = { left: 'w', right: 'e', back: 's', front: 'n' }[a.wall], g = S.walls(a, false).filter((q) => q.side === side).sort((p, q) => q.len - p.len)[0];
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
  // (a shop's: in its cases' own wood or paint, a wood top)
  const tillOf = (S, area, length, obj = 'checkout counter') => { caseOf(S, 'wall'); const M = S.caseModel, painted = M.finish === 'painted', q = S.make(obj, area, painted ? { body: ['laminate'], front: ['fluted', 'plain'], top: ['butcher-block'], rightEnd: ['finished'] } : { body: ['wood'], front: ['panelled'], top: ['granite', 'butcher-block'], rightEnd: ['finished'] }, { length, depth: 0.66 }); return Object.assign({}, q, { species: SPECIES[S.wood] || 'oak', colors: Object.assign({}, q.colors, { wood: F.STAIN[S.wood], lam: shopPaint(S) }) }); };
  const desk1 = (S, area, rail) => {
    const { plan, L } = S, door = plan.doors[0], at = (g, u) => { const p = S.at(g, u, 1); return Math.hypot(p[0] - door.x, p[1] - 0.5); }, layout = (area.layout = V.layoutsOf(S, area)[0]);
    const what = area.kind === 'checkout' ? 'checkout counter' : area.kind === 'reception' ? 'front desk' : 'reception counter';
    const size0 = rail ? 1.8 : Math.min(3.4, 1.3 + (S.W * S.D) / 90), walls = S.walls(area, false).filter((g) => g.len > 1.25), facing = /facing/.test(layout), rank = (g) => (facing ? (g.side === 's' ? 0 : 1) : g.side === 's' ? 1 : 0) + (g.side === 'n' ? 3 : 0);
    walls.sort((a, b) => rank(a) - rank(b) || b.len - a.len);
    const gw = S.region === 'jp' ? 0.57 : 0.64;
    // (an office's faces the room and who comes in: its back to the street only where no other wall takes it)
    const tries = [[0.95, 1.0], [0.8, 0.9], [0.7, 0.75]], street = area.kind === 'reception' ? [false, true] : [null];
    for (const st of street) for (const [aisle, front] of tries) for (const len of [size0, size0 * 0.8, 1.5, 1.25]) for (const g of st === null ? walls : walls.filter((q) => (q.side === 'n') === st)) {
      const lo = area.rect[g.ax ? 0 : 1], hi = area.rect[g.ax ? 2 : 3], ln = Math.max(1.2, len), us = range(Math.max(g.a - 0.4, lo + ln / 2 + 0.02), Math.min(g.b + 0.4, hi - ln / 2 - 0.02), 0.15).sort((a, b) => at(g, a) - at(g, b));
      for (const u of us.filter((v, i) => i % 2 === 0)) {
        const ok = S.attempt(() => {
          let v = 0.02;
          if (rail) { const r = S.onWall(area, g, u, S.make('coat rail', area, null, { w: Math.min(2.2, ln + 0.3), d: 0.5, h: Math.min(2.3, S.H - 0.1) }), { role: 'coat rail', off: 0 }); if (!r) return false; r.must = true; v = S.deep(r.spec); }
          const sp = what === 'checkout counter' ? tillOf(S, area, ln) : what === 'front desk' ? tinted(S, S.make(what, area, null, { length: ln, depth: 0.75 })) : S.make(what, area, null, { length: ln, depth: 0.62 }), f = L.fp(sp), v0 = v + aisle, w = S.wide(sp), c = S.put(area, sp, ...S.at(g, u, v0 + f.mx[1]), g.ang, 0, { role: what, in: [Math.max(0, area.rect[0] - 0.25), Math.max(0, area.rect[1] - 0.25), Math.min(S.W, area.rect[2] + 0.25), Math.min(S.D, area.rect[3] + 0.25)] });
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
  // (food: a kitchen's, whether it is brought to the table or ordered at a counter)
  const serves = (S) => S.food, between = (S) => (S.food ? S.reg.served : S.reg.sets);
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
    const win = driveOf(S, area); if (win && !driveUnit(S, area, win, 'food')) return false;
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

  // ---- ordered at a counter ----------------------------------------------------------------------------------
  // The order counter along the kitchen's wall: what the type has behind it on that wall (def.behind), the
  // staff's aisle, the counter, the floor the line stands on. The kitchen's door opens behind it; the staff
  // come round one end; the other meets a wall, or turns back to it. Registers along it, the menu over it.
  const STAFFED = ['kitchen', 'storage', 'office', 'utility', 'pit room'];
  const orderCounter = (S, area) => { const ways = S.ways; S.ways = []; if (orderCounter1(S, area)) return true; S.ways = ways; return false; };
  const orderCounter1 = (S, area) => {
    const { L, plan, reg, H } = S, turned = V.layoutsOf(S, area)[0] === 'turned to the door', cook = plan.areas.find((q) => q.kind === 'kitchen'), doors = plan.doors.filter((d) => d.wall === 'inner' && d.from === area.id), grp = 'counter ' + area.id, front = plan.doors[0];
    // (the wall it works out of: the kitchen door's, else the longest it shares with the kitchen)
    const inner = S.walls(area, false).filter((g) => !g.outer), onIt = (d, g) => { const w = plan.walls[d.wi]; return (w.x1 - w.x0 >= w.y1 - w.y0) === g.ax && Math.abs((g.ax ? d.at[1] : d.at[0]) - g.base) < 0.12; }, kd = doors.find((d) => cook && d.into === cook.id), share = (g) => { const k = cook ? cook.rect : area.rect; return Math.min(g.b, k[g.ax ? 2 : 3]) - Math.max(g.a, k[g.ax ? 0 : 1]); };
    const back = inner.filter((g) => !kd || onIt(kd, g)).sort((a, b) => share(b) - share(a))[0]; if (!back) return false;
    const ax = back.ax, lo = area.rect[ax ? 0 : 1], hi = area.rect[ax ? 2 : 3], g = Object.assign({}, back, { a: lo, b: hi, len: hi - lo }), mine = doors.filter((d) => onIt(d, g)), kitchenAt = kd ? kd.x : null, publics = mine.filter((d) => !STAFFED.includes(d.kind) && !STAFFED.includes((plan.areas.find((q) => q.id === d.into) || {}).kind)), depth = area.rect[ax ? 3 : 2] - area.rect[ax ? 1 : 0];
    const wallAt = (u, v) => { const p = S.at(g, u, v); return p[0] < 0.05 || p[1] < 0.05 || p[0] > S.W - 0.05 || p[1] > S.D - 0.05 || plan.walls.some((w) => p[0] > w.x0 - 0.05 && p[0] < w.x1 + 0.05 && p[1] > w.y0 - 0.05 && p[1] < w.y1 + 0.05); };
    const base = S.make('order counter', area), list = S.def.behind || [], tight = S.W * S.D < 60 || depth < 2.75, cd = tight ? 0.6 : 0.66, line0 = tight ? 0.85 : 1.2; // (a small one: a shallower counter, less floor before it)
    // what stands on the kitchen's wall behind it, between u0 and u1: its depth, and what went there
    const behind = (u0, u1, most) => {
      const segs = S.walls(area, false).filter((q) => q.side === g.side && Math.abs(q.base - g.base) < 0.05).map((q) => ({ a: Math.max(q.a, u0), b: Math.min(q.b, u1) })).filter((q) => q.b - q.a > 0.5);
      let v = 0, n = 0;
      const put = (o, q) => {
        const room = q.b - q.a - 0.04, on = o === 'rice cooker' || o === 'griddle', sp = o === 'worktable' || on ? S.make('worktable', area, { splash: ['splash'] }, { w: Math.min(1.5, room), d: 0.61 }) : o === 'deck oven' ? S.make(o, area, null, { w: 1.2, d: 0.82 }) : o === 'reach-in' ? S.make(o, area, null, { w: Math.min(1.3, room), d: 0.72 }) : S.make(o, area), w = S.wide(sp);
        if (w > room + 0.02 || S.deep(sp) + 0.02 > most) return false;
        const p = S.onWall(area, g, q.a + 0.02 + w / 2, sp, { role: on ? 'worktable' : o, group: grp }); if (!p) return false;
        if (o === 'deck oven') { const h = L.roll('equipment', 'diner', { kind: ['hood'] }, { w: 1.35, d: 0.95 }); if (H < 2.6 || S.swings.some((k) => over(k, S.rect(g, q.a, q.a + w + 0.2, 0, 0.97))) || !S.onWall(area, g, q.a + 0.02 + Math.max(w, 1.35) / 2, h, { role: 'hood', off: 0, free: true })) { L.pieces.pop(); return false; } }
        if (on) { const t = S.make(o, area), f = L.fp(t); S.put(area, t, ...S.at(g, q.a + 0.02 + w / 2, 0.06 + f.mx[1]), g.ang, sp.h + 0.003, { role: o, on: p, sure: true }); }
        p.must = true; v = Math.max(v, 0.02 + S.deep(sp)); q.a += Math.max(w, o === 'deck oven' ? 1.4 : 0) + 0.02; n++;
        return true;
      };
      for (let i = 0; i < 12; i++) { const o = list[i % list.length]; if (!segs.some((q) => put(o, q)) && i >= list.length) break; }
      return { v, n };
    };
    // units butted from u0 to u1, their inner ends closed against each other; or null
    const units = (u0, u1, v0, wallLo, wallHi) => {
      const len = u1 - u0, n = Math.max(1, Math.ceil((len - 0.03) / 3.6)), fwd = g.sgn > 0, out = [], shut = [fwd ? wallLo : wallHi, fwd ? wallHi : wallLo], over0 = (i) => (i === 0 && !shut[0] ? 0.025 : 0) + (i === n - 1 && !shut[1] ? 0.025 : 0);
      const one = (len - (shut[0] ? 0 : 0.025) - (shut[1] ? 0 : 0.025)) / n; if (one < 1.2) return null;
      let u = fwd ? u0 : u1;
      for (let i = 0; i < n; i++) {
        const sp = S.size(Object.assign({}, base, { leftEnd: i || shut[0] ? 'wall' : 'finished', rightEnd: i < n - 1 || shut[1] ? 'wall' : 'finished' }), { length: one, depth: cd }), f = L.fp(sp), w = f.mx[0] - f.mn[0], c = u + g.sgn * (w / 2);
        const p = S.put(area, sp, ...S.at(g, c - (g.sgn * (f.mn[0] + f.mx[0])) / 2, v0 + f.mx[1]), g.ang, 0, { role: 'order counter', group: grp }); if (!p) return null;
        p.must = true; p.u = c; out.push(p); u += g.sgn * (w + 0.001);
      }
      return { p: out, vF: v0 + S.deep(out[0].spec) };
    };
    const tryAt = (u0, u1, open, stocks, aisle, turn, ahead) => S.attempt(() => {
      const b = stocks ? behind(u0, u1, depth - aisle - cd - 0.03 - ahead) : { v: 0, n: 0 }; if (stocks && !b.n) return false;
      const vB = Math.max(b.v, 0.02) + aisle, shut = [wallAt(u0 - 0.06, vB), wallAt(u1 + 0.06, vB)], c = units(u0, u1, vB, shut[0], shut[1]); if (!c) return false;
      const { vF } = c, pass = S.W * S.D < 45 ? 0.68 : 0.8, gap = open < 0 ? [u0 - pass, u0 - 0.02] : [u1 + 0.02, u1 + pass], hole = S.rect(g, gap[0], gap[1], Math.max(0.05, vB - 0.6), vF);
      if (!S.clear(hole, grp)) return false;
      // (its other end: a wall, or turned back to the kitchen's)
      const far = open < 0 ? 1 : 0; let back2 = false;
      if (!shut[far] && turn && vB - b.v > 0.6) {
        const v1 = b.v || 0.02, sp = vB - v1 >= 1.2 ? S.size(Object.assign({}, base, { leftEnd: 'wall', rightEnd: 'wall' }), { length: vB - v1 - 0.01, depth: 0.6 }) : null;
        if (sp) { const w = S.wide(sp), dp = S.deep(sp), uc = far ? u1 - dp / 2 - 0.02 : u0 + dp / 2 + 0.02, face = g.ax ? [far ? 1 : -1, 0] : [0, far ? 1 : -1], p = S.put(area, sp, ...S.at(g, uc, vB - w / 2 - 0.005), Math.atan2(face[0], -face[1]), 0, { role: 'order counter', group: grp }); if (p) { p.must = true; back2 = true; } }
      }
      const staff = S.rect(g, u0, u1, 0, vF), strip = S.rect(g, u0 + (back2 && !far ? 0.7 : 0.02), u1 - (back2 && far ? 0.7 : 0.02), b.v + 0.03, vB - 0.02), line = S.rect(g, u0 + 0.05, u1 - 0.05, vF + 0.02, vF + ahead);
      if (!S.clear(strip) || !S.clear(line)) return false;
      // (nobody goes behind it for the restroom)
      for (const d of plan.doors) if (d.wall !== 'inner' ? d.wall !== 'front' && over(staff, [d.at[0] - 0.5, d.at[1] - 0.6, d.at[0] + 0.5, d.at[1] + 0.6]) : !STAFFED.includes(d.kind) && d.from === area.id && over(staff, [d.at[0] - 0.45, d.at[1] - 0.45, d.at[0] + 0.45, d.at[1] + 0.45])) return false;
      const m = S.at(g, (gap[0] + gap[1]) / 2, vF + 0.35), t = [[...S.at(g, (u0 + u1) / 2, vB - aisle / 2), 0.35], [...S.at(g, (u0 + u1) / 2, vF + 0.5), 0.35]];
      S.keep.push(strip, line, hole); plan.mouths.push(m); plan.staff.push(staff);
      S.aim('behind the order counter', t[0][0], t[0][1], c.p[0], 0.35); S.aim('the order counter', t[1][0], t[1][1], c.p[0], 0.35);
      if (!reached(S, t)) return false;
      const solid = L.pieces.filter((p) => !p.zone && !p.flat && p.z0 < 1.5).flatMap((p) => rectsOf(p)), ways = C.ways(Object.assign({}, plan), solid, plan.mouths); if (!ways) return false;
      // (the menu, over its staff on the kitchen's wall: as many boards as the counter is long)
      let hung = 0;
      const solidWall = (p, q) => plan.walls.some((w) => (g.ax ? w.x0 <= p + 0.02 && w.x1 >= q - 0.02 && Math.abs((g.n[1] > 0 ? w.y1 : w.y0) - g.base) < 0.05 : w.y0 <= p + 0.02 && w.y1 >= q - 0.02 && Math.abs((g.n[0] > 0 ? w.x1 : w.x0) - g.base) < 0.05));
      const mb = S.make('menu board', area), f = L.fp(mb), hB = f.mx[2] - f.mn[2]; let mw = S.wide(mb), spec = mb;
      if (mw > u1 - u0) { spec = S.make('menu board', area, { mount: ['wall'], content: ['menu'] }, { size: 43 }); mw = S.wide(spec); }
      const boards = Math.max(1, Math.min(5, Math.floor((u1 - u0 + 0.1) / (mw + 0.12)))), z = Math.min(H - 0.12 - hB, 2.14) - L.fp(spec).mn[2], doorTop = 2.12;
      const hang = (u) => { if (!solidWall(u - mw / 2, u + mw / 2) || (z + L.fp(spec).mn[2] < doorTop && mine.some((d) => Math.abs(d.x - u) < mw / 2 + d.w / 2))) return null; const p = S.onWall(area, g, u, spec, { role: 'menu board', z, off: 0, hung: true, free: true }); if (p) { p.must = true; hung++; } return p; };
      for (let i = 0; i < boards; i++) hang((u0 + u1) / 2 + (i - (boards - 1) / 2) * (mw + 0.12));
      if (!hung) for (const u of range(u0 + mw / 2, u1 - mw / 2, 0.15)) if (!hung) hang(u);
      if (!hung) return false;
      // the registers: one every couple of meters, their keys to the staff; the type's own things between them
      const run = u1 - u0, regs = Math.max(1, Math.min(4, Math.round(run / 2.3))), rg = S.make('register', area), top = (p) => p.spec.topH + 0.002, unitAt = (u, hw) => c.p.find((p) => { const a = p.rect[g.ax ? 0 : 1], e = p.rect[g.ax ? 2 : 3]; return u - hw >= a + 0.01 && u + hw <= e - 0.01; }), taken = [];
      const set = (sp, role, u, v, a) => { const hw = S.wide(sp) / 2, on = unitAt(u, hw); if (!on || taken.some(([p, q]) => u - hw < q + 0.05 && u + hw > p - 0.05)) return false; const q = S.put(area, sp, ...S.at(g, u, v), a, top(on), { role, on, sure: true }); q.must = true; taken.push([u - hw, u + hw]); return true; };
      const mid = vB + 0.33; let got = 0;
      for (let i = 0; i < regs; i++) for (const e of [0, 0.25, -0.25, 0.5, -0.5]) if (set(rg, 'register', u0 + (run * (i + 0.5)) / regs + e, mid, g.ang + PI)) { got++; break; }
      if (!got) return false;
      for (const o of S.def.ontop || []) { const sp = S.make(o, area); for (const u of range(u0 + 0.5, u1 - 0.5, 0.2).sort((a, b) => Math.abs(b - (u0 + u1) / 2) - Math.abs(a - (u0 + u1) / 2))) if (set(sp, o, u, mid - 0.02, g.ang)) break; }
      S.ways = ways; area.layout = back2 ? 'turned to the door' : 'along the kitchen';
      return true;
    });
    // the longest first, over the kitchen's door; its open end the one further from the way in
    const pass = S.W * S.D < 45 ? 0.68 : 0.8, span = hi - lo, most = Math.min(10.5, span - 0.04), nearLo = Math.hypot(S.at(g, lo, 1)[0] - front.x, S.at(g, lo, 1)[1]) < Math.hypot(S.at(g, hi, 1)[0] - front.x, S.at(g, hi, 1)[1]), cands = [];
    for (const len of [1, 0.88, 0.76, 0.64, 0.52, 0.42, 0.34].map((k) => most * k).concat([1.9, 1.5, 1.25])) for (const open of nearLo ? [1, -1] : [-1, 1]) {
      const p = lo + 0.02 + (open < 0 ? pass : 0), q = hi - 0.02 - (open > 0 ? pass : 0); if (q - p < Math.min(len, 1.24)) continue;
      const l = Math.min(len, q - p); for (const u of new Set([open > 0 ? p : q - l, open > 0 ? q - l : p, Math.max(p, Math.min(q - l, (kitchenAt || (p + q) / 2) - l / 2))].map((v) => +v.toFixed(3)))) {
        // (the kitchen's door behind it, or by its open end)
        if (kitchenAt != null && (kitchenAt < u - (open < 0 ? pass : 0) + 0.3 || kitchenAt > u + l + (open > 0 ? pass : 0) - 0.3)) continue;
        if (publics.some((d) => d.x > u - 0.45 && d.x < u + l + 0.45)) continue;
        cands.push([u, u + l, open]);
      }
    }
    const seen = new Set();
    for (const [u0, u1, open] of cands) {
      const k = [u0, u1, open].map((v) => v.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k);
      for (const [stocks, aisle, turn, ahead] of [[true, 1.25, true, line0], [true, 0.95, false, line0], [true, reg.barAisle, false, 0.8], [false, 1.25, true, line0], [false, reg.barAisle + 0.05, false, line0]]) {
        if ((stocks && !list.length) || (turn && !turned) || depth < (stocks ? 0.65 : 0) + aisle + cd + 0.03 + ahead) continue;
        if (tryAt(u0, u1, open, stocks, aisle, turn, ahead)) return true;
      }
    }
    return false;
  };
  // steam tables end to end, walked round on every side: in twos side by side, one long run, or on the wall
  const buffetLine = (S, area) => { const ways = S.ways; S.ways = []; if (buffetLine1(S, area)) return true; S.ways = ways; return false; };
  const buffetLine1 = (S, area) => {
    const { L, plan } = S, [X0, Y0, X1, Y1] = area.rect, base = S.make('steam table', area), walk = S.region === 'jp' ? 1.0 : 1.15, need = R.foodRun(plan);
    // (one run: n tables along u from its middle)
    const island = (x, y, turn, n, w, k) => {
      const sp = S.size(base, { w, d: 0.85 }), sw = S.wide(sp), a = turn ? PI / 2 : 0, out = [];
      for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * (sw + 0.005), p = S.put(area, sp, x + (turn ? 0 : e), y + (turn ? e : 0), a + (i % 2 ? PI : 0), 0, { role: 'steam table', group: `buffet ${area.id} ${k}` }); if (!p) return null; p.must = true; out.push(p); }
      return out;
    };
    const finish = (rects, ps) => {
      for (const r of rects) S.keep.push([r[0] - walk, r[1] - walk, r[2] + walk, r[3] + walk]);
      for (const p of ps) for (const s of [-1, 1]) { const long = p.rect[2] - p.rect[0] > p.rect[3] - p.rect[1], c = [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2]; S.aim('the buffet', long ? c[0] : s < 0 ? p.rect[0] - 0.5 : p.rect[2] + 0.5, long ? (s < 0 ? p.rect[1] - 0.5 : p.rect[3] + 0.5) : c[1], p, 0.35); }
      const solid = L.pieces.filter((p) => !p.zone && !p.flat && p.z0 < 1.5).flatMap((p) => rectsOf(p)), ways = C.ways(Object.assign({}, plan), solid.concat(plan.staff), plan.mouths);
      if (!ways || !reached(S, plan.targets.filter((t) => t.what === 'the buffet').map((t) => [...t.p, 0.35]))) return false;
      S.ways = ways; return true;
    };
    const free = (r) => S.clear([r[0] - walk + 0.02, r[1] - walk + 0.02, r[2] + walk - 0.02, r[3] + walk - 0.02], null, { own: area.id });
    const floor = (many) => {
      // (as many runs side by side as the floor takes, the most food first)
      const all = [];
      for (const turn of X1 - X0 >= Y1 - Y0 ? [0, 1] : [1, 0]) {
        const U = turn ? Y1 - Y0 : X1 - X0, Q = turn ? X1 - X0 : Y1 - Y0, dp = 0.92;
        for (let rows = Math.min(3, Math.floor((Q - walk) / (dp + walk))); rows >= 1; rows--) { if (many ? rows < 2 : rows > 1) continue; for (const len of [U - 2 * walk, U - 2 * walk - 0.6, U - walk, 4.8, 3.6, 2.4, 1.8, 1.5]) { const l = Math.min(len, many ? 5.4 : 8.2); if (l < 1.5 || l > U || 2 * rows * l < need) continue; all.push({ turn, rows, len: l, U, Q, dp }); } }
      }
      all.sort((a, b) => b.rows * b.len - a.rows * a.len);
      for (const o of all) for (const shift of [0, 0.3, -0.3, 0.6, -0.6]) if (S.attempt(() => {
        const n = Math.max(1, Math.round(o.len / 2.3)), w = Math.max(1.5, Math.min(3, o.len / n)), rects = [], ps = [], step = Math.min(o.dp + walk + 1.2, o.Q / o.rows);
        for (let i = 0; i < o.rows; i++) {
          const q = (i - (o.rows - 1) / 2) * step, x = (X0 + X1) / 2 + (o.turn ? q : shift), y = (Y0 + Y1) / 2 + (o.turn ? shift : q), hl = (n * w) / 2 + 0.03, r = o.turn ? [x - 0.46, y - hl, x + 0.46, y + hl] : [x - hl, y - 0.46, x + hl, y + 0.46];
          if (!free(r)) return false;
          rects.push(r);
        }
        for (let i = 0; i < rects.length; i++) { const r = rects[i], l = island((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, o.turn, n, w, i); if (!l) return false; ps.push(...l); }
        return finish(rects, ps);
      })) return o;
      return null;
    };
    const wall = () => {
      for (const g of S.walls(area, false).filter((q) => q.len > 1.7 && q.side !== 'n').sort((a, b) => b.len - a.len)) for (const l of [Math.min(8, g.len - 0.1), Math.min(6, g.len * 0.7), 3, 1.6]) if (l >= Math.max(1.55, need) && l <= g.len - 0.05 && S.attempt(() => {
        const n = Math.max(1, Math.round(l / 2.3)), w = Math.max(1.5, Math.min(3, l / n - 0.01)), sp = S.size(base, { w, d: 0.8 }), sw = S.wide(sp), c = (g.a + g.b) / 2, ps = [];
        for (let i = 0; i < n; i++) { const p = S.onWall(area, g, c + (i - (n - 1) / 2) * (sw + 0.005), sp, { role: 'steam table', group: `buffet ${area.id}` }); if (!p) return false; p.must = true; ps.push(p); }
        const r = S.rect(g, c - (n * sw) / 2, c + (n * sw) / 2, S.deep(sp) + 0.03, S.deep(sp) + walk); if (!S.clear(r, null, { own: area.id })) return false;
        S.keep.push(r); for (const p of ps) S.aim('the buffet', ...S.at(g, g.ax ? (p.rect[0] + p.rect[2]) / 2 : (p.rect[1] + p.rect[3]) / 2, S.deep(sp) + 0.5), p, 0.35);
        const solid = L.pieces.filter((p) => !p.zone && !p.flat && p.z0 < 1.5).flatMap((p) => rectsOf(p)), ways = C.ways(Object.assign({}, plan), solid.concat(plan.staff), plan.mouths); if (!ways) return false;
        S.ways = ways; return true;
      })) return true;
      return null;
    };
    for (const k of [...V.layoutsOf(S, area).slice(0, 1), 'islands', 'one long island', 'along the wall']) if (k === 'islands' ? floor(true) : k === 'one long island' ? floor(false) : wall()) {
      area.layout = k;
      // (and what goes along its walls: the salads and sauces, the ice cream)
      for (const o of S.shuffle(['fixings bar', 'soft serve'])) { const p = S.stand(area, S.shuffle(S.walls(area)), S.make(o, area), { role: o, front: 0.9, offWays: true }); if (p) { S.keep.push(p.front); S.aim('the ' + o, (p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2, p, 0.35); } }
      return true;
    }
    return false;
  };
  // long tables with a bench down each side: two end to end, one, a short one where there is no more room
  const longTables = (S, area) => {
    const { L } = S, layout = (area.layout = V.layoutsOf(S, area)[0]), base = S.make('long table', area), bn = S.make('bench', area), [X0, Y0, X1, Y1] = area.rect, b = [X0 + 0.06, Y0 + 0.06, X1 - 0.06, Y1 - 0.06];
    const set = (n, W) => {
      const tb = S.size(base, { W, D: 0.78 }), be = S.size(bn, { w: Math.max(1.0, W - 0.12), d: 0.36 }), tw = S.wide(tb), td = S.deep(tb), bd = S.deep(be), dy = td / 2 + bd / 2 + 0.03, f = L.fp(be);
      return { w: n * tw + 0.02, d: 2 * (dy + bd / 2) + 0.02, seats: n * 2 * Math.max(2, Math.floor(W / 0.6)), put: (x, y, turn) => S.attempt(() => {
        const o = { group: `set ${area.id} ${S.sets.n = (S.sets.n || 0) + 1}`, atWindow: true }, c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => [x + c * u - s * v, y + s * u + c * v]; let first = null;
        for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * tw, t = S.put(area, tb, ...at(u, 0), turn, 0, Object.assign({ role: 'long table' }, o)); if (!t) return false; first = first || t;
          for (const e of [-1, 1]) if (!S.put(area, be, ...at(u, e * (dy - (f.mn[1] + f.mx[1]) / 2)), turn + (e < 0 ? PI : 0), 0, Object.assign({ role: 'bench' }, o))) return false;
        }
        first.set = true;
        return first;
      }) };
    };
    const two = set(2, 1.8), one = set(1, 1.8), few = set(1, 1.2), way = layout === 'rows the other way' ? 1 : 0, long = X1 - X0 >= Y1 - Y0 ? 0 : 1, turn = long ^ way;
    return spaced(S, (gap) => {
      const l = [two, one].map((s) => ({ s, g: gridOf(S, b, s, gap, layout === 'staggered', few, [turn]) || gridOf(S, b, s, gap, layout === 'staggered', few) })).filter((q) => q.g).sort((p, q) => q.g.v - p.g.v)[0];
      if (l) for (const [x, y] of l.g.spots) l.s.put(x, y, l.g.turn);
      for (const s of [one, few]) for (const [x, y, t] of pairs(S, b, s, gap, [])) s.put(x, y, t);
    }, [S.region === 'jp' ? 0.7 : 0.85, 0.62]);
  };
  // the pit: smokers along a wall or two, each with room to open; a table to rub and rest the meat; wood
  const pitRoom = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), W = wallOrder(S, area, layout), m2 = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]), must = { must: true };
    const pit = () => { for (const front of [1.2, 0.95, 0.8]) { const p = kit(S, area, W, 'smoker', sizes(S, 'smoker', area, null, [2.0, 1.7, 1.45], { d: 0.7 }), Object.assign({ front }, must)); if (p) return p; } return null; };
    if (!pit() || !kit(S, area, W, 'worktable', sizes(S, 'worktable', area, { splash: ['splash'] }, [1.8, 1.2, 0.9, 0.7]), must)) return false;
    kit(S, area, W, 'hand sink', S.make('hand sink', area), { front: 0.6 });
    if (m2 > 12) pit();
    if (m2 > 20) pit();
    racks(S, area, W, ['pantry', 'cans'], 'kitchen', 3);
    return true;
  };
  const trays = (S, area) => {
    const q = insetWall(S, area); if (!q) return false;
    area.layout = Math.min(q.u - q.g.a, q.g.b - q.u) < q.len ? 'corner' : 'one wall';
    for (const w of [Math.min(1.4, q.len - 0.04), 1.0, 0.8, 0.6]) for (const e of [0, 0.1, -0.1]) { const p = S.onWall(area, q.g, q.u + e, S.make('tray return', area, null, { w, d: Math.min(0.62, q.deep - 0.03) }), { role: 'tray return', in: [area.rect[0] - 0.12, area.rect[1] - 0.12, area.rect[2] + 0.12, area.rect[3] + 0.12] }); if (p) { p.must = true; S.aim('the trays', ...S.at(q.g, q.u, S.deep(p.spec) + 0.45), p, 0.4); return true; } }
    return false;
  };
  // a ledge on the front glass, stools along it, looking out; every window: one at each window there is room by
  const windowCounter = (S, area) => {
    const layout = V.layoutsOf(S, area)[0], stool = S.make('bar stool', area), key = S.make('window ledge', area), host = S.plan.areas.find((q) => q.id === area.on) || area; let n = 0;
    const at = (own, lo, hi) => S.attempt(() => {
      const g = S.walls(own, false).filter((q) => q.side === 'n' && q.a < hi - 0.5 && q.b > lo + 0.5).sort((p, q) => Math.min(q.b, hi) - Math.max(q.a, lo) - (Math.min(p.b, hi) - Math.max(p.a, lo)))[0]; if (!g) return false;
      const a = Math.max(lo, g.a) + 0.02, b = Math.min(hi, g.b) - 0.02, k = Math.ceil((b - a) / 3.5 - 1e-6), sp = S.size(key, { w: (b - a) / k - 0.004, d: 0.36 }), w = S.wide(sp), grp = `window ${area.id} ${n}`; if (w < 0.9) return false;
      for (let i = 0; i < k; i++) { const p = S.onWall(own, g, (a + b) / 2 + (i - (k - 1) / 2) * (w + 0.004), sp, { role: 'window ledge', group: grp, atWindow: true, free: true }); if (!p) return false; p.must = true; }
      const v = S.deep(sp) + 0.02, was = S.L.pieces.length, sat = stoolRow(S, own, grp, stool, 0.5)(S.at(g, a + 0.05, v - 0.1), S.at(g, b - 0.05, v - 0.1), g.n);
      for (const p of S.L.pieces.slice(was)) p.atWindow = true;
      return sat >= 2 && ++n;
    });
    if (!at(area, area.rect[0], area.rect[2])) return false;
    if (layout === 'every window') for (const w of S.plan.windows) { if (w.wall !== 'front' || w.b - w.a < 1.3 || (w.a < area.rect[2] && w.b > area.rect[0]) || w.a < host.rect[0] || w.b > host.rect[2]) continue; at(host, w.a - 0.05, Math.min(w.b + 0.05, w.a + 4)); }
    area.layout = n > 1 ? 'every window' : 'one window';
    return true;
  };

  // ---- eaten at the counter: Japan's noodle, sushi and beef bowl shops, and the belts of a conveyor place ------
  // The cooks' floor along the kitchen's wall, closed off by a counter with its stools outside: straight, with
  // one arm back to the wall (L), or two (U; a horseshoe runs out into the room, staff up its middle). The
  // kitchen's door opens behind it; there is always a way in for the staff, at an end or through the short arm.
  const eatCounter = (S, area) => { const ways = S.ways; S.ways = []; if (eatCounter1(S, area)) return true; S.ways = ways; return false; };
  const wallNear = (S, p, e = 0.05) => p[0] < e || p[1] < e || p[0] > S.W - e || p[1] > S.D - e || S.plan.walls.some((w) => p[0] > w.x0 - e && p[0] < w.x1 + e && p[1] > w.y0 - e && p[1] < w.y1 + e);
  const reroute = (S) => { const solid = S.L.pieces.filter((p) => !p.zone && !p.flat && !p.on && p.z0 < 1.5).flatMap((p) => rectsOf(p)); return C.ways(Object.assign({}, S.plan), solid.concat(S.plan.staff), S.plan.mouths); };
  const eatCounter1 = (S, area) => {
    const { L, plan, reg, H } = S, obj = R.AREAS[area.kind].needs[0], sushi = obj === 'sushi counter', cook = plan.areas.find((q) => q.kind === 'kitchen'), doors = plan.doors.filter((d) => d.wall === 'inner' && d.from === area.id), front = plan.doors[0], layouts = V.layoutsOf(S, area);
    const onIt = (d, g) => { const w = plan.walls[d.wi]; return (w.x1 - w.x0 >= w.y1 - w.y0) === g.ax && Math.abs((g.ax ? d.at[1] : d.at[0]) - g.base) < 0.12; }, kd = doors.find((d) => cook && d.into === cook.id), share = (g) => { const k = cook ? cook.rect : area.rect; return Math.min(g.b, k[g.ax ? 2 : 3]) - Math.max(g.a, k[g.ax ? 0 : 1]); };
    const back = S.walls(area, false).filter((g) => !g.outer && (!kd || onIt(kd, g))).sort((a, b) => share(b) - share(a))[0]; if (!back) return false;
    const ax = back.ax, lo = area.rect[ax ? 0 : 1], hi = area.rect[ax ? 2 : 3], g = Object.assign({}, back, { a: lo, b: hi, len: hi - lo }), mine = doors.filter((d) => onIt(d, g)), kitchenAt = kd ? kd.x : null, deep = area.rect[ax ? 3 : 2] - area.rect[ax ? 1 : 0], m2 = (hi - lo) * deep, tight = S.W * S.D < 45;
    const publics = mine.filter((d) => !STAFFED.includes(d.kind) && !STAFFED.includes((plan.areas.find((q) => q.id === d.into) || {}).kind));
    const stool = S.make('bar stool', area, { height: ['counter'] }), sD = S.deep(stool) + 0.06, room = S.region === 'jp' ? (tight ? 0.5 : 0.6) : 0.75, pass = tight ? 0.68 : 0.8;
    const base = S.size(S.make(obj, area), { depth: sushi ? 0.74 : 0.62 }), cd = S.deep(base), list = S.def.behind || [];
    // (how far out from the wall there is floor: past this area's own where the next is open too)
    let far = deep; while (far < deep + 1.4 && !wallNear(S, S.at(g, (lo + hi) / 2, far + 0.1), 0.02)) far += 0.1;
    let grp = '';
    // one run of units along u (at v0) or, side given, out from the wall (from v0 to v1, its face at u0): butted
    const place = (n, len, at, a, free) => {
      const out = [], one = len / n; if (one < 1.2) return null;
      for (let i = 0; i < n; i++) {
        const sp = S.size(Object.assign({}, base, { leftEnd: free[0] && !i ? 'finished' : 'wall', rightEnd: free[1] && i === n - 1 ? 'finished' : 'wall' }), { length: one - (free[0] && !i ? 0.025 : 0) - (free[1] && i === n - 1 ? 0.025 : 0), depth: base.depth }), f = L.fp(sp), p = S.put(area, sp, ...at(-len / 2 + one * (i + 0.5), f), a, 0, { role: obj, group: grp }); if (!p) return null;
        p.must = true; out.push(p);
      }
      return out;
    };
    const run = (u0, u1, v0, freeLo, freeHi) => { const len = u1 - u0; return place(Math.max(1, Math.ceil(len / 3.6 - 1e-6)), len, (x, f) => S.at(g, (u0 + u1) / 2 + g.sgn * (x - (f.mn[0] + f.mx[0]) / 2), v0 + f.mx[1]), g.ang, g.sgn > 0 ? [freeLo, freeHi] : [freeHi, freeLo]); };
    const arm = (s, u, v0, v1, free) => {
      const f0 = g.ax ? [s, 0] : [0, s], a = Math.atan2(f0[0], -f0[1]), up = Math.cos(a) * g.n[0] + Math.sin(a) * g.n[1] > 0 ? 1 : -1, len = v1 - v0;
      return place(Math.max(1, Math.ceil(len / 3.6 - 1e-6)), len, (x, f) => S.at(g, u - s * -f.mn[1], (v0 + v1) / 2 + up * (x - (f.mn[0] + f.mx[0]) / 2)), a, up > 0 ? [free, false] : [false, free]);
    };
    // what the cooks have on the wall behind them, between u0 and u1: how deep it is, or null without the first
    const behind = (u0, u1, most) => {
      const segs = S.walls(area, false).filter((q) => q.side === g.side && Math.abs(q.base - g.base) < 0.05).map((q) => ({ a: Math.max(q.a, u0), b: Math.min(q.b, u1) })).filter((q) => q.b - q.a > 0.45).sort((p, q) => q.b - q.a - (p.b - p.a));
      let v = 0.02, n = 0;
      const put = (o, q) => {
        const space = q.b - q.a - 0.03, top = o === 'rice cooker', d = Math.min(0.61, most - 0.04); if (space < 0.45) return false;
        const sp = o === 'worktable' || top ? S.make('worktable', area, { splash: ['splash'] }, { w: Math.min(1.5, Math.max(0.6, space)), d }) : o === 'noodle boiler' ? S.make(o, area, null, { w: Math.min(0.62, space), d: 0.62 }) : o === 'stock pot' ? S.make(o, area, null, { w: Math.min(0.55, space) }) : o === 'reach-in' ? S.make(o, area, null, { w: Math.min(0.8, space), d: 0.7 }) : S.make(o, area), w = S.wide(sp);
        if (w > space + 0.02 || S.deep(sp) + 0.02 > most) return false;
        const p = S.onWall(area, g, q.a + 0.015 + w / 2, sp, { role: top ? 'worktable' : o, group: grp }); if (!p) return false;
        if (top) { const t = S.make(o, area), f = L.fp(t); S.put(area, t, ...S.at(g, q.a + 0.015 + w / 2, 0.06 + f.mx[1]), g.ang, sp.h + 0.003, { role: o, on: p, sure: true }); }
        p.must = true; v = Math.max(v, 0.02 + S.deep(sp)); q.a += w + 0.02; n++;
        return true;
      };
      if (list.length && !segs.some((q) => put(list[0], q)) && list[0] === 'noodle boiler') return null;
      for (let i = 1; i < 10; i++) { const o = list[i % list.length] || 'worktable'; if (o === 'noodle boiler' && u1 - u0 < 4) continue; if (!segs.some((q) => put(o, q)) && i > list.length) break; }
      return { v, n };
    };
    // c: {u0, u1, aisle or vB, ends: [low, high], each 'gap' (the staff's way in), 'wall', 'arm' or 'short'}
    const tryAt = (c, name) => S.attempt(() => {
      grp = `${obj} ${area.id} ${c.key || 0}`;
      const { u0, u1, ends } = c, armed = ends.map((e) => e === 'arm' || e === 'short'), i0 = u0 + (armed[0] ? cd : 0), i1 = u1 - (armed[1] ? cd : 0);
      const b = c.stock ? behind(i0 + 0.03, i1 - 0.03, c.vB ? Math.min(0.72, c.vB - 0.8) : 0.72) : { v: 0.02 }; if (!b) return false;
      const vB = c.vB || b.v + c.aisle, vF = vB + cd;
      if (vF + sD > far + 0.05) return false;
      const head = run(u0, u1, vB, ends[0] !== 'wall', ends[1] !== 'wall'); // (an arm stands behind its end: the corner is seen)
      if (!head) return false;
      const units = head.slice(), outer = [];
      for (const [i, s] of [[0, -1], [1, 1]]) if (armed[i]) { const v0 = ends[i] === 'short' ? 0.02 + pass : 0.02, l = arm(s, i ? u1 : u0, v0, vB, ends[i] === 'short'); if (!l) return false; units.push(...l); outer.push([s, i ? u1 : u0, v0]); }
      // (the staff's way in, kept clear and got to)
      const ways0 = []; ends.forEach((e, i) => { const s = i ? 1 : -1, u = i ? u1 : u0; if (e === 'gap') ways0.push([S.rect(g, Math.min(u + s * 0.02, u + s * pass), Math.max(u + s * 0.02, u + s * pass), Math.max(0.05, vB - 0.6), vF), S.at(g, u + (s * pass) / 2, vF + 0.3)]); if (e === 'short') ways0.push([S.rect(g, Math.min(u + s * 0.75, u - s * cd), Math.max(u + s * 0.75, u - s * cd), 0.04, pass), S.at(g, u + s * 0.4, 0.04 + pass / 2)]); });
      const way = ways0.find(([r]) => S.clear(r, grp)); if (!way) return false;
      const strip = S.rect(g, i0 + 0.02, i1 - 0.02, b.v + 0.02, vB - 0.02); if (!S.clear(strip)) return false;
      const staff = S.rect(g, u0, u1, 0, vF);
      for (const d of plan.doors) if (d.wall !== 'inner' ? over(staff, [d.at[0] - 0.55, d.at[1] - 0.7, d.at[0] + 0.55, d.at[1] + 0.7]) : !STAFFED.includes(d.kind) && over(staff, [d.at[0] - 0.45, d.at[1] - 0.45, d.at[0] + 0.45, d.at[1] + 0.45])) return false;
      S.keep.push(way[0], strip); plan.mouths.push(way[1]);
      const mid = S.at(g, (i0 + i1) / 2, (b.v + vB) / 2);
      S.aim('behind the counter', mid[0], mid[1], units[0], 0.35);
      const row = stoolRow(S, area, grp, stool, room);
      let sat = row(S.at(g, u0 + 0.06, vF - 0.06), S.at(g, u1 - 0.06, vF - 0.06), g.n);
      for (const [s, u, v0] of outer) sat += row(S.at(g, u - s * 0.06, v0 + 0.1), S.at(g, u - s * 0.06, vF - 0.08), g.ax ? [s, 0] : [0, s]);
      if (sat < c.least) return false;
      const ways = reroute(S); if (!ways) return false;
      const reach = I.flood(I.grid(plan), front); if (!reach(mid[0], mid[1], 0.35)) return false;
      if (plan.targets.filter((t) => t.of && t.of.role === 'bar stool' && t.of.group === grp && reach(t.p[0], t.p[1], t.r)).length < c.least) return false;
      plan.staff.push(staff);
      // on it: the fish before the guests, or what goes on a bowl
      const onTop = (p, spec, role, along0, out) => { const f = L.fp(p.spec), x = Math.cos(p.a), y = Math.sin(p.a); return Object.assign(S.put(area, spec, p.x + x * along0 - y * out, p.y + y * along0 + x * out, p.a, p.spec.topH + 0.002, { role, on: p, sure: true, group: grp }), { must: true }), f; };
      units.forEach((p, i) => {
        const w = S.wide(p.spec);
        if (sushi && w >= 1.45) { const fc = Object.assign({}, S.make('fish case', area, null, { w: Math.min(2.4, w - 0.22), d: 0.31 })); fc.colors = i ? Object.assign({}, fc.colors, { stock: ((fc.colors.stock || fc.seed) + i * 7919) % 1000000007 }) : fc.colors; onTop(p, fc, 'fish case', 0, L.fp(p.spec).mx[1] - 0.05 - S.deep(fc) / 2); }
        const set = S.caddy = S.caddy || L.roll('dressing', 'ramen', null), n = Math.max(1, Math.round(w / 1.5)); for (let k = 0; k < n; k++) onTop(p, set, 'condiments', -w / 2 + (w * (k + 0.5)) / n + 0.3 * (w > 1.6), L.fp(p.spec).mn[1] + 0.13);
      });
      if (sushi && !L.pieces.some((p) => p.role === 'fish case')) return false;
      S.lamps = [...(S.lamps || []), [area, [S.at(g, u0 + 0.35, vF - cd / 2), S.at(g, u1 - 0.35, vF - cd / 2)]]];
      S.ways = ways; area.layout = name;
      return true;
    });
    // every way each shape could stand between p and q, the most stools first
    const shapes = (kind, p, q, key) => {
      const out = [], span = q - p, wLo = wallNear(S, S.at(g, p - 0.05, 1)), wHi = wallNear(S, S.at(g, q + 0.05, 1)), least = Math.min(tight ? 3 : 4, Math.max(3, Math.round(m2 / 6))), seen = new Set(), stock = kind !== 'horseshoe' && list.length > 0, side = sD + room;
      const add = (c, n) => { const k = JSON.stringify([c.u0.toFixed(2), c.u1.toFixed(2), c.ends, c.vB, c.aisle]); if (seen.has(k) || publics.some((d) => d.x > c.u0 - 0.35 && d.x < c.u1 + 0.35)) return; seen.add(k); if (stock || !(list[0] === 'noodle boiler')) out.push(Object.assign({ stock, least, key }, c, { n: n + S.rnd() * 0.8 })); };
      const kept = (u0, u1) => kitchenAt == null || (kitchenAt > u0 + 0.3 && kitchenAt < u1 - 0.3);
      if (kind === 'straight' || kind === 'L') for (const len of [1, 0.85, 0.7, 0.55, 0.42].map((k) => Math.min(8, span - 0.04) * k).concat([1.9, 1.5, 1.25])) for (const open of [0, 1]) for (const slide of [0, 0.5, 1]) for (const aisle of [0.95, 0.76]) {
        const a = p + 0.02 + (open === 0 ? pass : 0), b = q - 0.02 - (open ? pass : 0), l = Math.min(len, b - a); if (l < 1.25) continue;
        const u0 = open === 0 ? a + (b - a - l) * slide : b - l - (b - a - l) * slide, u1 = u0 + l, end = open === 0 ? 1 : 0, shut = end ? wHi && u1 > q - 0.1 : wLo && u0 < p + 0.1;
        if (!kept(u0 - (open === 0 ? pass : 0), u1 + (open ? pass : 0))) continue;
        if (kind === 'L' ? shut || l < 2.0 || (end ? q - u1 : u0 - p) < (S.region === 'jp' ? 0.75 : 1) : false) continue;
        const e = [open === 0 ? 'gap' : 'x', open ? 'gap' : 'x']; e[end] = kind === 'L' ? 'arm' : shut ? 'wall' : 'gap';
        add({ u0, u1, aisle, ends: e }, l / reg.stool + (kind === 'L' ? 2 : 0) + (aisle > 0.9 ? 0.4 : 0));
      }
      else for (const vB of (kind === 'U' ? [2.0, 2.3, 2.7] : [far - cd - side, deep - cd - side, 3.4, 2.8, 2.4, 2.1, 1.98]).map((v) => +v.toFixed(2))) for (const w of kind === 'U' ? [span - side, span - 2 * side, 5, 4, 3.2, 2.8] : [2.25, 2.6, 3.0, 3.6, 2.12]) {
        if (vB < 1.98 || vB > 5.2 || vB + cd + sD > far || w < 2.1 || w > Math.min(7, span)) continue;
        for (const t of [0, 0.25, 0.5, 0.75, 1]) for (const sh of [0, 1]) { const u0 = p + 0.02 + (span - w - 0.04) * t, u1 = u0 + w, out0 = u0 - p, out1 = q - u1; if (kind === 'U' && !kept(u0 + cd, u1 - cd)) continue; if ((sh ? out1 : out0) < 0.72) continue; const e = [sh ? 'arm' : 'short', sh ? 'short' : 'arm'], other = sh ? out0 : out1; if (other < 0.03 && (sh ? wLo : wHi)) e[sh ? 0 : 1] = 'wall';
          add({ u0, u1, vB, ends: e }, w / reg.stool + ((out0 > side ? 1 : 0) + (out1 > side ? 1 : 0)) * ((vB - 0.4) / reg.stool)); }
      }
      return out.sort((a, b) => b.n - a.n);
    };
    const go = (kind, p, q, name, key, most) => shapes(kind, p, q, key).slice(0, most).some((c) => tryAt(c, name));
    const mid = (lo + hi) / 2;
    // (a straight one where no horseshoe fits)
    for (const k of [...(area.kind === 'horseshoe counter' && m2 > 18 ? layouts.filter((q) => q !== 'straight') : layouts), 'straight']) {
      if (k === 'two horseshoes') { if (hi - lo > 7.4 && S.attempt(() => go('horseshoe', lo, mid, k, 1, 24) && go('horseshoe', mid, hi, k, 2, 24))) return true; continue; }
      if (go(k === 'one horseshoe' ? 'horseshoe' : k, lo, hi, k, 0, k === 'straight' ? 90 : 36)) return true;
    }
    return false;
  };

  // The belt: lanes out from the kitchen's wall (its plates come through it), or along it; down each side
  // people on chairs, or booths end on to it. As many lanes as there is floor for, all in one finish.
  const lanes = (S, area) => { const ways = S.ways; S.ways = []; if (lanes1(S, area)) return true; S.ways = ways; return false; };
  const lanes1 = (S, area) => {
    const { L, plan, reg } = S, cook = plan.areas.find((q) => q.kind === 'kitchen'), first = plan.areas.find((q) => q.kind === 'sushi lanes'), booths = area.kind === 'belt booths', layout = V.layoutsOf(S, area)[0], base = S.size(S.make('sushi lane', first), { d: 1.0 }), dL = S.deep(base), rects = [area.rect, ...plan.areas.filter((q) => q.part === area.id).map((q) => q.rect)], jp = S.region === 'jp';
    const ch = S.make('chair', first), cD = S.deep(ch), cf = L.fp(ch), out0 = cD - 0.14 + (jp ? 0.55 : 0.7);
    const bo = S.make('booth', first, { layout: ['single'], people: ['2'], cap: ['plain', 'wood'] }), bL = S.wide(bo), bD = S.deep(bo), wood = S.make('table', first, { shape: ['square'] }), tb = L.roll('table', null, { shape: ['booth'], height: ['dining'], top: [['tablecloth', 'grill'].includes(wood.top) ? 'wood' : wood.top], species: [wood.species], base: ['pedestal-x', 'pedestal-disc'] }, { D: Math.min(1.2, bL - 0.04) }), tW = S.wide(tb), tL = S.deep(tb), unit = 2 * bD + tW - 0.06, outB = bL + (jp ? 0.65 : 0.8);
    const kin = (g) => { const k = cook.rect, mid = k[g.ax ? 1 : 0], end = k[g.ax ? 3 : 2]; return Math.abs((g.n[0] + g.n[1] > 0 ? end : mid) - g.base) < 0.2 ? [Math.max(g.a, k[g.ax ? 0 : 1]), Math.min(g.b, k[g.ax ? 2 : 3])] : [0, 0]; };
    let n = 0, seats = 0, sat = { stools: 0, booths: 0 };
    // one side of a lane: chairs or booths along the line e (n out from the lane), between a and b
    const seatSide = (e, a, b, kind, grp) => {
      let got = 0;
      if (kind === 'stools') {
        const k = Math.floor((b - a - 0.1) / 0.62);
        for (let i = 0; i < k; i++) { const u = (a + b) / 2 + (i - (k - 1) / 2) * 0.62, r = S.rect(e, u - 0.28, u + 0.28, 0, out0); if (!S.clear(r, grp)) continue; const p = S.put(area, ch, ...S.at(e, u, cf.mx[1] - 0.14), e.ang + PI, 0, { role: 'chair', group: grp }); if (!p) continue; S.keep.push(S.rect(e, u - 0.28, u + 0.28, cD - 0.12, out0)); S.aim('a seat at the belt', ...S.at(e, u, cD + 0.15), p, 0.35); got++; sat.stools++; }
        return got;
      }
      for (let u = a + 0.03; u + unit <= b - 0.02; ) {
        const c = u + unit / 2, ok = S.clear(S.rect(e, u, u + unit, 0.01, outB), grp) && S.attempt(() => {
          const g2 = `belt booth ${area.id} ${S.belts = (S.belts || 0) + 1}`, o = { group: g2, atWindow: true }, p = S.put(area, bo, ...S.at(e, c - unit / 2 + bD / 2, 0.02 + bL / 2), along(e, 1), 0, Object.assign({ role: 'booth' }, o)), q = p && S.put(area, bo, ...S.at(e, c + unit / 2 - bD / 2, 0.02 + bL / 2), along(e, -1), 0, Object.assign({ role: 'booth' }, o)), t = q && S.put(area, tb, ...S.at(e, c, 0.015 + tL / 2), e.ang + PI, 0, Object.assign({ role: 'booth table' }, o));
          if (!t) return false;
          S.keep.push(S.rect(e, u, u + unit, bL + 0.03, outB)); S.aim('a booth', ...S.at(e, c, bL + 0.35), t, 0.35);
          return true;
        });
        if (ok) { got += 4; sat.booths++; u += unit + 0.02; } else u += 0.15;
      }
      return got;
    };
    // a lane as {x0, y0, x1, y1}, running out (ax: along x): its two sides as lines
    const sidesOf = (r, alongX) => (alongX ? [line('n', true, [0, -1], r[0], r[2], r[1]), line('s', true, [0, 1], r[0], r[2], r[3])] : [line('w', false, [-1, 0], r[1], r[3], r[0]), line('e', false, [1, 0], r[1], r[3], r[2])]);
    const slots = (e, a, b, kind) => { const w = kind === 'stools' ? 0.62 : unit + 0.02, o = kind === 'stools' ? out0 : outB, k = Math.floor((b - a - 0.05) / w); let m = 0; for (let i = 0; i < k; i++) if (S.clear(S.rect(e, a + 0.03 + w * i, a + 0.03 + w * (i + 1), 0.01, o))) m += kind === 'stools' ? 1 : 4; return m; };
    const kindsFor = () => (layout === 'stools both sides' ? [['stools', 'stools'], ['booths', 'stools'], ['stools', 'booths']] : layout === 'booths both sides' ? [['booths', 'booths'], ['booths', 'stools'], ['stools', 'booths']] : booths ? [['booths', 'none'], ['none', 'booths'], ['booths', 'booths']] : [['booths', 'stools'], ['stools', 'booths']]);
    const place = (c) => S.attempt(() => {
      const { r, alongX, kinds, free } = c, len = alongX ? r[2] - r[0] : r[3] - r[1], k = Math.ceil(len / 9.6 - 1e-6), one = len / k, grp = `belt ${area.id} ${n}`; if (one < 2.4) return false;
      const mids = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; let head = null;
      for (let i = 0; i < k; i++) { const s = (i - (k - 1) / 2) * one, sp = S.size(i ? Object.assign({}, base, { colors: Object.assign({}, base.colors, { stock: (base.seed + i * 7919) % 1000000007 }) }) : base, { w: one }), p = S.put(area, sp, mids[0] + (alongX ? s : 0), mids[1] + (alongX ? 0 : s), alongX ? 0 : PI / 2, 0, { role: 'sushi lane', group: grp }); if (!p) return false; p.must = true; head = head || p; }
      if (free) { if (!S.clear(free, grp)) return false; S.keep.push(free); }
      const was = Object.assign({}, sat); let got = 0;
      sidesOf(r, alongX).forEach((e, i) => { if (kinds[i] !== 'none') got += seatSide(e, e.a, e.b, kinds[i], grp); });
      const ways = got >= 3 && reroute(S), reach = ways && I.flood(I.grid(plan), plan.doors[0]);
      if (!ways || plan.targets.filter((t) => t.of && (t.of.group === grp || t.group === grp || /^belt/.test(t.group || '')) && !reach(t.p[0], t.p[1], t.r)).length > got / 8) { sat = was; return false; }
      S.ways = ways; seats += got; n++;
      S.lamps = [...(S.lamps || []), [area, alongX ? [[r[0] + 0.5, mids[1]], [r[2] - 0.5, mids[1]]] : [[mids[0], r[1] + 0.5], [mids[0], r[3] - 0.5]]]];
      return true;
    });
    const cands = () => {
      const out = [], near = n && S.L.pieces.filter((p) => p.role === 'sushi lane');
      for (const rect of rects) for (const g of S.walls(Object.assign({}, area, { rect }), false)) {
        const [ka, kb] = n || !rects.some((r) => S.walls(Object.assign({}, area, { rect: r }), false).some((q) => !q.outer && kin(q)[1] - kin(q)[0] > dL + 0.1)) ? [g.a, g.b] : kin(g); if (g.outer || kb - ka < dL + 0.1) continue;
        const depth = g.ax ? rect[3] - rect[1] : rect[2] - rect[0];
        // out from the wall (the first out of the kitchen; the loop goes on past the rooms beside it)
        for (const u of range(ka + dL / 2 + 0.04, kb - dL / 2 - 0.04, 0.2)) {
          let len = 0; while (len < depth - 0.05 && S.clear(S.rect(g, u - dL / 2, u + dL / 2, 0.02, len + 0.3), null, { ways: true })) len += 0.1;
          for (const cut of [0, 0.15, 0.3]) { const l = +(Math.min(len, depth - 0.02) * (1 - cut) - (cut ? 0 : 0.02)).toFixed(2), pass = jp ? 0.85 : 0.95; if (l < 2.4) continue;
            for (const v1 of [l, l - pass]) { if (v1 < 2.4) continue; const r = S.rect(g, u - dL / 2, u + dL / 2, 0.02, v1), free = S.rect(g, u - dL / 2 - 0.3, u + dL / 2 + 0.3, v1 + 0.02, v1 + pass); if (!S.clear(free)) continue; const ss = sidesOf(r, !g.ax); for (const kinds of kindsFor()) { const v = ss.reduce((s, e, i) => s + (kinds[i] === 'none' ? 0 : slots(e, e.a, e.b, kinds[i])), 0); if (v >= 3) out.push({ r, alongX: !g.ax, kinds, free, v: v + S.rnd() * 2 + (kinds === kindsFor()[0] ? 1 : 0) }); } } }
        }
        // along it, its back to the wall: one side only
        for (const [a, b] of S.walls(Object.assign({}, area, { rect }), false).filter((q) => q.side === g.side && Math.abs(q.base - g.base) < 0.05).map((q) => [Math.max(q.a, ka - 6) + 0.05, Math.min(q.b, kb + 6) - 0.05])) { if (Math.min(b, kb) - Math.max(a, ka) < 1.2 || b - a < 2.45) continue; const r = S.rect(g, a, b, 0.02, 0.02 + dL); if (!S.clear(r, null, { ways: true })) continue; const ss = sidesOf(r, g.ax), i = ss.findIndex((e) => e.n[0] === g.n[0] && e.n[1] === g.n[1]); for (const kd of booths ? ['booths'] : ['stools', 'booths']) { const v = slots(ss[i], ss[i].a, ss[i].b, kd); if (v >= 3) out.push({ r, alongX: g.ax, kinds: i ? ['none', kd] : [kd, 'none'], v: v * 0.9 + S.rnd() * 2 }); } }
      }
      return out.sort((p, q) => q.v - p.v);
    };
    for (let k = 0; k < 6; k++) { let ok = false; for (const c of cands().slice(0, 26)) if (place(c)) { ok = true; break; } if (!ok) break; }
    if (!n || (booths && !sat.booths)) return false;
    area.layout = booths ? (sat.booths > 3 ? layout : 'booths one side') : !sat.booths ? 'stools both sides' : sat.stools ? 'booths one side' : 'booths both sides';
    return true;
  };

  // The raised tatami: against a wall, its step before it, low tables with cushions down both long sides, over
  // pits for the legs, or with lattice screens between; the shoe locker by it.
  const zashiki = (S, area) => { const ways = S.ways; S.ways = []; if (zashiki1(S, area)) return true; S.ways = ways; return false; };
  const zashiki1 = (S, area) => {
    const { L, plan, H } = S, layouts = V.layoutsOf(S, area), zab = S.make('floor cushion', area), zD = S.deep(zab), walls = S.walls(area, false).sort((a, b) => b.len - a.len), NB = F.PLATFORM_NOSE;
    const tryAt = (g, a, b, deep, kind) => S.attempt(() => {
      const pit = kind === 'sunken under the tables', tD = 0.8, least = pit ? 0.8 + 0.7 + 2 * zD + 0.32 : 0.8 + 2 * zD + 0.27, Dz = Math.min(3.6, Math.max(least, Math.min(deep, least + 0.35))); if (deep < least) return false;
      const W = b - a, shut = (u) => wallNear(S, S.at(g, u, Dz / 2), 0.07), openLo = !shut(a - 0.05), openHi = !shut(b + 0.05), eL = g.sgn > 0 ? openLo : openHi, eR = g.sgn > 0 ? openHi : openLo;
      const sp = Object.assign({}, S.make('zashiki', area, { pit: [pit ? 'horigotatsu' : 'none'], edges: [eL && eR ? 'both' : eL ? 'left' : eR ? 'right' : 'front'], stepstone: ['stone'] }, { W, D: Dz, pitW: 1.5, pitD: 1.5 })), h = sp.h;
      const x0 = -W / 2 + (eL ? NB : 0) + 0.05, x1 = W / 2 - (eR ? NB : 0) - 0.05, lat = L.roll('partition', 'izakaya', { kind: ['lattice'] }, { w: Math.min(1.8, Dz - 0.45), h: Math.min(1.8, H - h - 0.12) });
      let best = null;
      for (const tw of [1.8, 1.2]) { const ns = tw > 1.5 ? 3 : 2, bay = (pit ? tw + 0.39 : Math.max(tw, ns * 0.62)) + 0.16, gap = kind === 'screens between tables' ? 0.42 : 0.08, n = Math.floor((x1 - x0 + gap) / (bay + gap)); if (n > 0 && (!best || n * ns > best.n * best.ns)) best = { tw, ns, bay, gap, n }; }
      if (!best || (kind === 'screens between tables' && best.n < 2)) return false;
      const { tw, ns, bay, gap, n } = best, tb = pit ? L.roll('table', 'izakaya', { shape: ['rectangle'] }, { W: tw, D: tD }) : S.make('floor table', area, null, { W: tw, D: tD }, 't' + tw), td = S.deep(tb), pitD = td + 0.7, pitW = tw + 0.3, yf = -Dz / 2, ty = yf + (Dz + 0.1) / 2, off = (pit ? pitD / 2 + 0.05 : td / 2 + 0.03) + zD / 2, xs = Array.from({ length: n }, (_, i) => (x0 + x1) / 2 + (i - (n - 1) / 2) * (bay + gap));
      if (pit) sp.pits = xs.map((x) => [+(x - pitW / 2).toFixed(3), +(ty - pitD / 2).toFixed(3), +(x + pitW / 2).toFixed(3), +(ty + pitD / 2).toFixed(3)]);
      const grp = 'zashiki ' + area.id;
      for (const st of [0, 0.3, -0.3]) {
        sp.stepX = +(st * W).toFixed(3);
        const P = S.put(area, sp, ...S.at(g, (a + b) / 2, 0.01 + Dz / 2), g.ang, 0, { role: 'zashiki', group: grp, atWindow: true }); if (!P) continue;
        P.must = true;
        const at = (x, y) => [P.x + Math.cos(P.a) * x - Math.sin(P.a) * y, P.y + Math.sin(P.a) * x + Math.cos(P.a) * y], foot = S.rect(g, ...((u) => [u - 0.45, u + 0.45])((a + b) / 2 + g.sgn * sp.stepX), Dz + 0.36, Dz + 0.95);
        if (!S.clear(foot, grp)) { L.pieces.pop(); continue; }
        xs.forEach((x, i) => {
          const o = { on: P, group: grp, sure: true }, t = S.put(area, tb, ...at(x, ty), P.a, pit ? 0.012 : h, Object.assign({ role: 'floor table' }, o)); t.must = true;
          S.put(area, S.caddy = S.caddy || L.roll('dressing', 'ramen', null), ...at(x, ty), P.a, t.z1, { role: 'condiments', on: t, group: grp, sure: true });
          for (let k = 0; k < ns; k++) for (const s of [-1, 1]) S.put(area, zab, ...at(x + (k - (ns - 1) / 2) * 0.62, ty + s * off), P.a + (s < 0 ? PI : 0), h, Object.assign({ role: 'floor cushion' }, o));
          if (kind === 'screens between tables' && i + 1 < n && lat.h >= 1.2) S.put(area, lat, ...at((x + xs[i + 1]) / 2, Dz / 2 - 0.03 - lat.w / 2), P.a + PI / 2, h, Object.assign({ role: 'lattice' }, o));
        });
        S.keep.push(foot); const m = S.at(g, (a + b) / 2 + g.sgn * sp.stepX, Dz + 0.68); S.aim('the tatami step', m[0], m[1], P, 0.35);
        const ways = reroute(S); if (!ways || !I.flood(I.grid(plan), plan.doors[0])(m[0], m[1], 0.35)) return false;
        S.ways = ways; area.layout = kind;
        const sl = S.make('shoe locker', area), q = S.stand(area, S.walls(area), sl, { role: 'shoe locker', front: 0.5, from: (r) => Math.hypot(r[0] - m[0], r[1] - m[1]) }); if (q) { S.keep.push(q.front); S.aim('the shoe locker', (q.front[0] + q.front[2]) / 2, (q.front[1] + q.front[3]) / 2, q, 0.35); }
        return true;
      }
      return false;
    });
    for (const kind of layouts.concat(['one floor'])) for (const g of walls) {
      const deep = (g.ax ? area.rect[3] - area.rect[1] : area.rect[2] - area.rect[0]) - 0.02;
      for (const cut of [0, 0.5, 1, 1.6, 2.4, 3.4]) for (const t of cut ? [0, 1, 0.5] : [0]) { const a = g.a + 0.01 + cut * t, b = g.b - 0.01 - cut * (1 - t); if (b - a >= 1.45 && tryAt(g, a, b, deep, kind)) return true; }
    }
    return false;
  };
  // the meal tickets by the door, the water to help oneself to: each against its wall
  const onInset = (obj, what, lens, fix) => (S, area) => {
    const q = insetWall(S, area); if (!q) return false;
    area.layout = area.kind === 'ticket machine' ? (q.u < S.plan.doors[0].x ? 'left of the door' : 'right of the door') : Math.min(q.u - q.g.a, q.g.b - q.u) < q.len ? 'corner' : 'one wall';
    for (const w of lens) for (const e of [0, 0.1, -0.1]) { const p = S.onWall(area, q.g, q.u + e, S.make(obj, area, null, { w: Math.min(w, q.len - 0.04), d: Math.min(fix, q.deep - 0.03) }), { role: obj, atWindow: area.kind === 'ticket machine', in: [area.rect[0] - 0.12, area.rect[1] - 0.12, area.rect[2] + 0.12, area.rect[3] + 0.12] }); if (p) { p.must = true; S.aim(what, ...S.at(q.g, q.u, S.deep(p.spec) + 0.45), p, 0.4); return true; } }
    return false;
  };
  const tickets = onInset('ticket machine', 'the ticket machine', [0.68, 0.6], 0.5), water = onInset('water station', 'the water', [0.95, 0.75, 0.6], 0.55);

  // ---- shops -------------------------------------------------------------------------------------------------
  // A shop's floor (a type with `shop`): the checkout by the door; cases of one model all through it on
  // every wall that takes them; its islands, tables, children's things and chairs on the floor between, an
  // aisle round each. The ways are routed again when all of it stands (js/venue-carve.js C.ways).
  const AISLE = { us: 1.0, jp: 0.85 }, HEAD = 0.95;
  const SPECIES = { natural: 'oak', honey: 'pine', walnut: 'walnut', espresso: 'walnut', cherry: 'cherry', maple: 'maple', whiteoak: 'oak' };
  const shopPaint = (S) => S.paintOf != null ? S.paintOf : (S.paintOf = S.pick(S.fresh(S.mood.paint || [0xf0ece0, 0x3f5a56, 0x2e4258], 'paint')));
  // the place's one case model; this copy its kind, size and books
  const caseOf = (S, kind, dims, goods) => {
    const M = S.caseModel = S.caseModel || (() => { const q = S.make('wall bookcase', null, { ladder: ['none'] }), painted = q.finish === 'painted'; S.caseH = Math.min(S.H - 0.2, 2.2 + 0.1 * Math.floor(S.rnd() * 6)); S.caseD = 0.28 + 0.02 * Math.floor(S.rnd() * 3); return Object.assign({}, q, { species: SPECIES[S.wood] || 'oak', colors: Object.assign({}, q.colors, { frame: painted ? shopPaint(S) : F.STAIN[S.wood] }) }); })();
    const kids = goods === 'kids', b = M.build, build = kind === 'rack' || kind === 'bin' ? 'plain' : kind === 'low' ? (b === 'pipe' ? 'plain' : b === 'arched' ? 'cornice' : b) : kind === 'island' && b === 'arched' ? 'cornice' : b, n = (S.copies = (S.copies || 0) + 1);
    const colors = Object.assign({}, M.colors, { stock: (M.colors.stock * 31 + n * 7919) % 1000000007 }, kids && M.finish === 'painted' && S.mood.kids ? { frame: S.kidPaint = S.kidPaint || S.pick(S.mood.kids) } : {});
    const D = Object.assign({ depth: kind === 'rack' ? 0.36 : kind === 'bin' ? 0.5 : S.caseD }, dims); delete D.fix;
    return S.size(Object.assign({}, M, { kind, build, goods: goods || M.goods, ends: 'panel', ladder: 'none', run: true, colors }, dims && dims.fix), D);
  };
  const tableOf = (S, area, key, dims, fix) => {
    const M = (caseOf(S, 'wall'), S.caseModel), q = S.make('display table', area, M.finish === 'wood' ? Object.assign({ finish: ['wood'] }, fix) : fix, dims, key), n = (S.copies = (S.copies || 0) + 1), painted = q.finish === 'painted', used = M && M.goods === 'used';
    return Object.assign({}, q, { goods: used ? 'used' : 'new', lay: S.pick(['stacks', 'easels', 'pile']), species: SPECIES[S.wood] || 'oak', colors: Object.assign({}, q.colors, { wood: painted ? shopPaint(S) : F.STAIN[S.wood], top: F.STAIN[S.wood], stock: (q.colors.stock * 31 + n * 104729) % 1000000007 }) });
  };
  // is there floor for a thing here, off the doors and what stands (the ways don't hold it)
  const shopFree = (S, r, gap = 0) => S.clear(r, null, { ways: true, gap });
  // cases along these walls, each clear stretch filled with bays that fit it. o.kind(g, i), o.goods, o.h,
  // o.front (m kept to browse in), o.ladder: one tall run has a rolling ladder
  const shopWalls = (S, area, walls, o = {}) => {
    let n = 0;
    walls.forEach((g, gi) => {
      const kind = o.kind ? o.kind(g, gi) : 'wall', deep = (kind === 'rack' ? 0.36 : kind === 'bin' ? 0.5 : (caseOf(S, 'wall'), S.caseD)) + 0.02, front = o.front || 0.75, H = o.h || (kind === 'wall' ? S.caseH : kind === 'low' ? 0.9 : kind === 'bin' ? 0.68 : 1.2), trim = kind === 'wall' ? 0.055 : 0.025, open = [];
      let from = null;
      const us = range(g.a + 0.025, g.b - 0.025, 0.05);
      us.forEach((u, i) => {
        const ok = shopFree(S, S.rect(g, u - 0.024, u + 0.024, 0.015, deep + 0.05)) && S.clear(S.rect(g, u - 0.024, u + 0.024, deep + 0.05, deep + front));
        if (ok && from == null) from = u - 0.025;
        if (from != null && (!ok || i === us.length - 1)) { open.push([from, ok ? u + 0.025 : u - 0.025]); from = null; }
      });
      for (const [a, b] of open) {
        // (no longer than eight bays: a gap, and another)
        const parts = Math.ceil((b - a) / 7.4), L = (b - a) / parts;
        for (let k = 0; k < parts; k++) {
          const len = L - 2 * trim - 0.03; if (len < 0.71) continue;
          let N = Math.max(1, Math.round(len / 0.86)); if (len / N > 1) N++; if (len / N < 0.7) N--; N = Math.min(8, Math.max(1, N));
          const dims = { bays: N + 0.01, bayW: Math.min(1, len / N), height: H }, ladder = o.ladder && kind === 'wall' && !S.laddered && len > 2.2 && S.caseModel.build !== 'pipe';
          for (const [w, lad] of [[1, ladder], [1, false], [0.97, false], [0.93, false]]) {
            const sp = caseOf(S, kind, Object.assign({}, dims, { bayW: Math.max(0.7, dims.bayW * w), height: lad ? Math.max(2.35, H) : H }, lad ? { fix: { ladder: 'ladder' } } : {}), o.goods);
            const p = S.onWall(area, g, a + L * (k + 0.5), sp, { role: kind === 'wall' ? 'wall bookcase' : "children's bookcase", off: 0.006 });
            if (!p) continue;
            if (lad) S.laddered = true;
            p.wallAt = g; p.u = a + L * (k + 0.5);
            S.aim('the shelves', ...S.at(g, p.u, S.deep(sp) + 0.45), p, 0.45); n++;
            break;
          }
        }
      }
    });
    return n;
  };
  // islands in lines through an area, an aisle all round each: the start that stands the most shelf
  const floorRuns = (S, area, layout, w0) => {
    const air = AISLE[S.region], [X0, Y0, X1, Y1] = area.rect, along = layout !== 'cases across', lo = along ? Y0 : X0, hi = along ? Y1 : X1, c0 = along ? X0 : Y0, c1 = along ? X1 : Y1, box = (c, p, q, m = 0) => (along ? [c - w0 / 2 - m, p, c + w0 / 2 + m, q] : [p, c - w0 / 2 - m, q, c + w0 / 2 + m]);
    let best = null;
    const memo = new Map(), runsAt = (c) => {
      const key = Math.round(c * 20); if (memo.has(key)) return memo.get(key);
      const out = []; let from = null;
      for (let v = lo - air; v <= hi + air + 0.001; v += 0.1) { const ok = v <= hi + air - 0.05 && shopFree(S, box(c, v, v + 0.1, HEAD)); if (ok && from == null) from = v; if (from != null && !ok) { const p = Math.max(from + air, lo + 0.08), q = Math.min(v - air, hi - 0.08); if (q - p > 1.45) out.push([p, q]); from = null; } }
      memo.set(key, out); return out;
    };
    for (let s = 0; s < w0 + air; s += 0.15) {
      const list = []; let v = 0, j = 0;
      for (let c = c0 + w0 / 2 + 0.05 + s; c <= c1 - w0 / 2 - 0.05; c += w0 + air + 0.08, j++) for (let [p, q] of runsAt(c)) {
        if (layout === 'staggered' && j % 2 && q - p > 3.2) p += 1.1;
        const len = q - p, cuts = len > 5.6 ? Math.ceil((len + 1.2) / 5) : 1, L = (len - (cuts - 1) * 1.2) / cuts;
        for (let k = 0; k < cuts; k++) { list.push([c, p + k * (L + 1.2), L]); v += L; }
      }
      if (v && (!best || v > best.v + 0.2)) best = { v, list };
    }
    return best && best.list;
  };
  const shopIslands = (S, area, layout) => {
    const w0 = 2 * (caseOf(S, 'wall'), S.caseD) + 0.06, along = layout !== 'cases across', list = floorRuns(S, area, layout, w0);
    if (!list) return 0;
    let n = 0; const ends = S.caseModel.build !== 'pipe' && S.rnd() < 0.6 ? 'faceout' : 'panel', h = (S.islandH = S.islandH || 1.3 + 0.05 * Math.floor(S.rnd() * 5));
    for (const [c, p, L] of list) {
      const l = L - 0.16, N = Math.max(1, Math.min(8, Math.floor(l / 0.8))), sp = caseOf(S, 'island', { bays: N + 0.01, bayW: Math.min(1, l / N), height: h, fix: { ends } }), m = p + L / 2;
      const q = S.put(area, sp, along ? c : m, along ? m : c, along ? PI / 2 : 0, 0, { role: 'bookcase' });
      if (q) { n++; S.aim('an aisle', along ? c + w0 / 2 + 0.5 : m, along ? m : c + w0 / 2 + 0.5, q, 0.5); }
    }
    return n;
  };
  // tables on what is left of an area's floor; round: a big round one in the middle first
  const shopTables = (S, area, o = {}) => {
    const b = area.rect.map((v, i) => v + (i < 2 ? 0.05 : -0.05)), gap = o.gap || AISLE[S.region]; let n = 0;
    const lay = (sp, x, y, turn) => { const p = S.put(area, sp, x, y, turn, 0, { role: 'display table', group: `display ${area.id} ${S.sets.n = (S.sets.n || 0) + 1}` }); if (p) { p.set = true; n++; } return p; };
    if (o.round) {
      const W = [1.35, 1.2, 1.05].find((w) => { const c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; for (const [dx, dy] of [[0, 0], [0, 0.4], [0.4, 0], [-0.4, 0], [0, -0.4], [0, 0.8], [0.8, 0], [-0.8, 0]]) { const x = c[0] + dx, y = c[1] + dy, r = [x - w / 2, y - w / 2, x + w / 2, y + w / 2]; if (inside(r, b) && shopFree(S, r, gap - 0.05) && lay(tableOf(S, area, 'round', { w }, { look: ['round'] }), x, y, 0)) return true; } return false; });
      if (W && o.max === 1) return n;
    }
    const size = o.small ? [[1.15, 0.7]] : [[1.55, 0.86], [1.15, 0.72]], sets = size.map(([w, d]) => { const sp = tableOf(S, area, '', { w, d }), f = [S.wide(sp), S.deep(sp)]; return { w: f[0], d: f[1], seats: w, dims: { w, d } }; });
    if (sets.some((s) => s.w > 1.9 || s.d > 1.4)) return n;
    for (const s of sets) {
      if (o.max && n >= o.max) break;
      const g = gridOf(S, b, s, gap, o.stag, sets[sets.length - 1]); if (!g) continue;
      for (const [x, y] of g.spots) if (!o.max || n < o.max) lay(tableOf(S, area, '', s.dims), x, y, g.turn);
    }
    return n;
  };
  // the ways stay out of it till the floor is laid
  const shopFloor = (fn) => (S, area) => { S.ways = []; if (!S.windowed) (sells(S) ? sellWindow : shopWindow)(S); area.layout = V.layoutsOf(S, area)[0]; return fn(S, area, area.layout); };
  // the front windows: a low display of books at each, seen from the street
  const shopWindow = (S) => {
    S.windowed = true; let n = 0;
    for (const w of S.plan.windows.filter((q) => q.wall === 'front')) {
      const a = S.plan.areas.find((q) => !q.inset && !q.room && q.kind !== 'checkout' && q.rect[1] < 0.05 && Math.min(q.rect[2], w.b) - Math.max(q.rect[0], w.a) > 1.3); if (!a) continue;
      const g = { side: 'n', ax: true, n: [0, 1], a: Math.max(a.rect[0], w.a), b: Math.min(a.rect[2], w.b), base: 0, ang: Math.atan2(0, -1), sgn: Math.cos(Math.atan2(0, -1)) > 0 ? 1 : -1 }, sp0 = S.make('book platform', null, null, { depth: 0.6 }), sp = Object.assign({}, sp0, { species: SPECIES[S.wood] || 'oak', colors: Object.assign({}, sp0.colors, { frame: F.STAIN[S.wood] }) }), wd = S.wide(sp), k = Math.min(3, Math.floor((g.b - g.a - 0.1) / (wd + 0.05)));
      for (let i = 0; i < k; i++) { const u = (g.a + g.b) / 2 + (i - (k - 1) / 2) * (wd + 0.04), r = S.rect(g, u - wd / 2, u + wd / 2, 0.02, S.deep(sp) + 0.05); if (shopFree(S, r) && S.onWall(a, g, u, stocked(sp, i), { role: 'book platform', atWindow: true, off: 0.03 })) n++; }
    }
    return n;
  };
  const frontTables = shopFloor((S, area, layout) => {
    // (its walls to the cases first; a floor too narrow for both, the tables)
    const walls = () => shopWalls(S, area, S.walls(area), { front: 0.7, ladder: S.mood.ladder }), out = (gap) => shopTables(S, area, { round: /round/.test(layout), stag: layout === 'staggered', gap }), tight = () => shopTables(S, area, { small: true, gap: 0.85 });
    if (S.attempt(() => { walls(); return out(1.05) || tight(); })) return true;
    const ok = out(1.05) || tight(); walls();
    return ok;
  });
  const bookshelves = shopFloor((S, area, layout) => { const n = shopWalls(S, area, S.walls(area).sort((a, b) => b.len - a.len), { ladder: S.mood.ladder }); shopIslands(S, area, layout); return n; });
  const alcoves = shopFloor((S, area, layout) => {
    // tall cases back to back out from the wall, every two and a half meters or so
    const walls = S.walls(area).filter((g) => g.len > 3.2).sort((a, b) => b.len - a.len), first = walls[0]; let n = 0;
    if (!first) return false;
    const deepOf = (g) => (g.ax ? area.rect[3] - area.rect[1] : area.rect[2] - area.rect[0]), across = walls.find((g) => g.ax === first.ax && g.side !== first.side);
    for (const g of /both/.test(layout) && across && deepOf(first) > 4.4 ? [first, across] : [first]) {
      caseOf(S, 'wall'); const room = deepOf(g) / (/both/.test(layout) && across ? 2 : 1) - 0.6, h = Math.min(S.caseH, 2.2), half = S.caseD + 0.06, k = Math.max(1, Math.round(g.len / 2.55) - 1), step = g.len / (k + 1);
      for (let i = 1; i <= k; i++) for (const [N, bw] of [[3, 0.85], [2, 0.88], [2, 0.75], [1, 0.95]]) {
        const l = N * bw + 0.11; if (l > room + 0.05) continue;
        const u = g.a + step * i; if (!shopFree(S, S.rect(g, u - half - 0.8, u + half + 0.8, 0.02, l + 0.85))) continue;
        if (S.attempt(() => [-1, 1].every((s) => {
          const sp = caseOf(S, 'wall', { bays: N + 0.01, bayW: bw, height: h }), f = S.L.fp(sp), dir = g.ax ? [s, 0] : [0, s], a = Math.atan2(dir[0], -dir[1]), c = S.at(g, u, 0.03 + (f.mx[0] - f.mn[0]) / 2), back = f.mx[1] + 0.004;
          const p = S.put(area, sp, c[0] + dir[0] * back, c[1] + dir[1] * back, a, 0, { role: 'bookcase', group: `alcove ${area.id} ${g.side}${i}` });
          if (p) S.aim('an alcove', c[0] + dir[0] * (half + 0.5), c[1] + dir[1] * (half + 0.5), p, 0.45);
          return !!p;
        }))) { n++; break; }
      }
    }
    const w = shopWalls(S, area, S.walls(area), { front: 0.7, ladder: S.mood.ladder });
    shopTables(S, area, { small: true });
    return n && w;
  });
  const hearth = (S, area) => { const X = S.def.extras || {}; if (S.hearth || !X.fireplace || S.rnd() >= X.fireplace) return; S.hearth = true; const p = wallGame('fireplace')(S, area); if (p) p.must = false; };
  const bookRoom = shopFloor((S, area, layout) => {
    hearth(S, area);
    const n = shopWalls(S, area, S.walls(area), { front: 0.7, ladder: S.mood.ladder });
    if (/case/.test(layout)) shopIslands(S, area, area.rect[2] - area.rect[0] > area.rect[3] - area.rect[1] ? 'cases across' : 'cases running back');
    if (/table/.test(layout)) shopTables(S, area, { max: 1, round: S.rnd() < 0.4, gap: 0.9 });
    if (/all round/.test(layout)) seat(S, area, 1);
    return n;
  });
  // a rug, its color the children's; the low table and its stools; cases a child can reach
  const kidRug = (S, area, on) => {
    const c = on ? [on.x, on.y] : [(area.rect[0] + area.rect[2]) / 2, (area.rect[1] + area.rect[3]) / 2], room = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) - 0.9;
    const fit = (p) => 2 * Math.min(p[0] - area.rect[0], p[1] - area.rect[1], area.rect[2] - p[0], area.rect[3] - p[1]) - 0.1;
    const sp = S.L.roll('homerug', 'modern', { kind: ['round'], pattern: ['border'] }, { w: Math.max(1.2, Math.min(2.4, room, on ? fit(c) : 9)), d: Math.max(1.2, Math.min(2.4, room, on ? fit(c) : 9)) }), col = S.shuffle([[0x2f7f9a, 0xf2c14a, 0xe86a4a], [0x4a9a6a, 0xf0e8d0, 0xe8b03a], [0xc8503a, 0xf2e2c0, 0x3a6a9a], [0x5a62a8, 0xe8c24a, 0x7ac0b0]])[0];
    S.put(area, Object.assign({}, sp, { colors: Object.assign({}, sp.colors, { a: col[0], b: col[1], c: col[2] }) }), c[0], c[1], 0, 0.002, { role: 'rug', sure: true });
  };
  const kidTable = (S, area) => {
    const q = S.make("children's table", area), sp = Object.assign({}, q, { species: SPECIES[S.wood] || 'oak', colors: Object.assign({}, q.colors, { wood: q.finish === 'painted' ? (S.kidPaint = S.kidPaint || S.pick(S.mood.kids || [0x3f8a9a])) : F.STAIN[S.wood], top: F.STAIN[S.wood] }) }), w = S.wide(sp), d = S.deep(sp), b = area.rect;
    const c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], at = range(b[0] + w / 2, b[2] - w / 2, 0.1).flatMap((x) => range(b[1] + d / 2, b[3] - d / 2, 0.1).map((y) => [x, y])).sort((p, r) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(r[0] - c[0], r[1] - c[1])).find(([x, y]) => shopFree(S, [x - w / 2, y - d / 2, x + w / 2, y + d / 2], 0.6));
    if (!at) return null;
    const p = S.put(area, sp, at[0], at[1], 0, 0, { role: "children's table", group: 'kids ' + area.id }); if (p) p.set = true; return p;
  };
  const kids = shopFloor((S, area, layout) => {
    const walls = S.walls(area, false).sort((a, b) => b.len - a.len), room = R.AREAS[area.kind].walled, mix = S.shuffle(['rack', 'low', 'bin']);
    let n = shopWalls(S, area, walls, { kind: (g, i) => mix[i % 3], goods: 'kids', front: 0.6 });
    if (/round it/.test(layout)) for (const g of edgesOf(area, S.walls(area, false)).filter((e) => e.len > 2.3).slice(0, 2)) for (const N of [3, 2, 1]) {
      // (a low case along its open side, its back to the shop, a way in past its end)
      const sp = caseOf(S, 'low', { bays: N + 0.01, bayW: 0.85, height: 0.9 }, 'kids'), w = S.wide(sp), d = S.deep(sp); if (w > g.len - 1.05) continue;
      const u = [g.a + w / 2 + 0.05, g.b - w / 2 - 0.05].find((v) => shopFree(S, S.rect(g, v - w / 2, v + w / 2, 0, d + 0.8)) && shopFree(S, S.rect(g, v - w / 2, v + w / 2, -0.85, 0))); if (u == null) continue;
      const p = S.onWall(area, g, u, sp, { role: "children's bookcase", off: 0.02 }); if (p) { n++; S.aim("the children's shelves", ...S.at(g, u, d + 0.4), p, 0.4); break; }
    }
    if (!n) n = shopWalls(S, area, S.walls(area), { goods: 'kids', front: 0.6 }) ? 1 : 0;
    const t = /table/.test(layout) || S.rnd() < 0.35 ? kidTable(S, area) : null;
    kidRug(S, area, t);
    if (!t) { if (room && !/table/.test(layout)) seat(S, area, 1); }
    return S.L.pieces.some((p) => p.area === area.id && p.role === "children's bookcase");
  });
  // chairs to read in, side by side on a wall with a small table between (or one chair and its table), a
  // floor lamp behind, a rug under them
  const seat = (S, area, max) => {
    const ch = S.make('club chair', S.nook || (S.nook = area)), f = S.L.fp(ch), w = S.wide(ch), d = S.deep(ch), H = S.moodId, tb = S.L.roll('homegoods', 'home', { kind: ['endtable'] }), tw = S.wide(tb), lamp = S.L.roll('homegoods', 'home', { kind: ['floorlamp'] }), lw = S.wide(lamp), bright = (g) => S.plan.windows.some((q) => q.wall === { n: 'front', s: 'back', w: 'left', e: 'right' }[g.side] && Math.min(q.b, g.b) - Math.max(q.a, g.a) > 0.8);
    const walls = S.walls(area, false).sort((a, b) => (/window/.test(area.layout || '') ? bright(b) - bright(a) : 0) || a.len - b.len);
    let n = 0;
    for (const two of max > 1 ? [true, false] : [false]) for (const lit of [true, false]) for (const g of walls) {
      if (n) return n;
      const W = (two ? 2 * w : w) + tw + 0.16 + (lit ? lw + 0.04 : 0), us = [g.a + W / 2 + 0.05, g.b - W / 2 - 0.05, (g.a + g.b) / 2, ...range(g.a + W / 2 + 0.05, g.b - W / 2 - 0.05, 0.25)].filter((u) => u - W / 2 >= g.a && u + W / 2 <= g.b);
      for (const u of us) if (!n && S.attempt(() => {
        if (!shopFree(S, S.rect(g, u - W / 2, u + W / 2, 0.03, 0.1 + d)) || !S.clear(S.rect(g, u - W / 2, u + W / 2, 0.1 + d, 0.65 + d))) return false;
        const o = { group: `nook ${area.id}`, atWindow: true }; let x = u - W / 2;
        const set = (sp, wd, role, off) => { const q = S.L.fp(sp), p = S.put(area, sp, ...S.at(g, x + wd / 2 - (g.sgn * (q.mn[0] + q.mx[0])) / 2, off + q.mx[1]), g.ang, 0, Object.assign({ role }, o)); x += wd + 0.08; return p; };
        const c = set(ch, w, 'club chair', 0.07); if (!c) return false;
        if (!set(tb, tw, 'low table', 0.1)) return false;
        if (two && !set(ch, w, 'club chair', 0.07)) return false;
        if (lit) { x -= 0.04; if (!set(lamp, lw, 'floor lamp', 0.04)) return false; }
        const r = S.rect(g, u - W / 2, u + W / 2, 0.1 + d, 0.65 + d); S.keep.push(r); S.aim('a reading chair', ...S.at(g, u, 0.45 + d), c, 0.4);
        const rw = Math.min(2.3, W + 0.1), rg = S.make('rug', area, { kind: ['medium'] }, { w: rw, d: 1.4 }), rp = S.at(g, u, 0.35 + S.deep(rg) / 2), hx = (g.ax ? S.wide(rg) : S.deep(rg)) / 2, hy = (g.ax ? S.deep(rg) : S.wide(rg)) / 2, rr = [rp[0] - hx, rp[1] - hy, rp[0] + hx, rp[1] + hy];
        if (inside(rr, area.rect)) S.put(area, rg, rp[0], rp[1], g.ang, 0.002, { role: 'rug', group: o.group, sure: true });
        n += two ? 2 : 1;
        return true;
      })) break;
    }
    return n;
  };
  const nook = shopFloor((S, area) => { hearth(S, area); const n = seat(S, area, 2); if (n) shopWalls(S, area, S.walls(area), { front: 0.7 }); return n; });
  const checkout = (S, area) => {
    // (a corner too tight for one with a till's length of floor before it: served over a shorter one)
    if (!desk(S, area, false)) return sells(S) === 'pets' ? tradeDesk(S, area, area.layout, 'checkout counter') && S.L.pieces.some((q) => q.role === 'register' && q.area === area.id) : false;
    // the registers on it, their keys to the staff
    const c = S.L.pieces.find((p) => p.role === 'checkout counter' && p.area === area.id), rg = S.make('register', area), len = S.wide(c.spec), n = len > 3 ? 2 : 1, v = [Math.sin(c.a), -Math.cos(c.a)], u = [Math.cos(c.a), Math.sin(c.a)]; let got = 0;
    for (let i = 0; i < n; i++) { const s = n > 1 ? (i - 0.5) * len * 0.5 : len * 0.18, p = S.put(area, rg, c.x + u[0] * s - v[0] * 0.02, c.y + u[1] * s - v[1] * 0.02, c.a + PI, c.spec.topH + 0.002, { role: 'register', on: c, sure: true }); if (p) { p.must = true; got++; } }
    return got;
  };
  // (a gas station's: slips and scratch tickets, a cash machine, on the walls left by the till or the nearest there are)
  const payHere = (S, area) => {
    if (!checkout(S, area)) return false; if (sells(S) !== 'gas') return true; S.laid = S.laid || new Set(); S.lost = cutOff(S);
    const X = S.def.extras || {}, near = S.plan.areas.filter((a) => a === area || (!a.inset && !a.room && ['snack aisles', 'car supplies', "travelers' goods", 'cooler wall'].includes(a.kind)));
    for (const o of ['lottery stand', 'cash machine']) if (S.rnd() < (X[o] || 0)) for (const a of near) if (onWallKit(S, a, o, fixture(S, o), { front: 0.75 })) break; return true;
  };
  // the floor no area took up: cases on the walls left, tables where there is room to walk round them; then
  // the ways through all of it
  const shopRest = (S) => {
    const open = S.plan.areas.filter((a) => !a.inset && (!a.room || R.AREAS[a.kind].opening) && a.kind !== 'hall');
    for (const a of open) { const k = /^children/.test(a.kind); if (!k) shopWalls(S, a, S.walls(a), { front: 0.7, h: a.kind === 'checkout' ? Math.min(S.caseH || 2.2, 2.2) : 0 }); }
    for (const a of open) if (!a.room && !/^children|checkout/.test(a.kind)) shopIslands(S, a, a.kind === 'bookshelves' && a.layout ? a.layout : S.pick(['cases running back', 'cases across']));
    for (const a of open) if (!/^children/.test(a.kind)) shopTables(S, a, { small: true, gap: 0.95 });
    S.ways = reroute(S) || [];
  };

  // ---- antiques ----------------------------------------------------------------------------------------------
  // An antiques shop (its definition has a furniture floor): furniture in rows back to back, shoulder to
  // shoulder round the walls or in little groups, every piece its own things on it; prints, mirrors and
  // clocks over what is low; rooms laid out as rooms; dealers' booths, each its own stock.
  // (some from the homes' own old furniture: a sideboard, a slant-top desk, a chest, a rocker, a blanket rack, a mirror on a stand)
  const FROMHOME = { sideboard: ['homeserve', 'colonial', { kind: ['drawers'], finish: ['wood'] }], secretary: ['homedesk', 'colonial', { kind: ['secretary'] }], chest: ['bedgoods', 'colonial', { kind: ['cedar'], finish: ['wood', 'painted'] }], rocker: ['homechair', 'colonial', { kind: ['rocker'] }], wing: ['homechair', 'colonial', { kind: ['wing'] }], cheval: ['bedgoods', 'colonial', { kind: ['cheval'], finish: ['wood'] }], stand: ['homegoods', 'home', { kind: ['endtable'], wood: ['oak', 'walnut'] }] };
  const LOW = ['trunk', 'washstand', 'quiltrack', 'sideboard', 'chest', 'secretary', 'rocker'], TALL = ['dresser', 'hutch', 'wardrobe', 'dresser', 'secretary'];
  const AGED = [0x7d9187, 0x9c4f41, 0xd9cfb4, 0x566a7c, 0x6d7a5a, 0xc0a266, 0x8b8f86];
  const antiqueShop = (S) => (S.antiques = S.antiques != null ? S.antiques : S.def.areas.some((a) => a.type === 'furniture floor'));
  // the next of a list, dealt like cards: all of them before any again
  const deal = (S, key, list) => { const D = (S.decks = S.decks || {}); if (!D[key] || !D[key].length) D[key] = S.shuffle(list); return D[key].pop(); };
  const nth = (S) => (S.antN = (S.antN || 0) + 1);
  // (two or three of a kind in a shop, each copy its own things on top)
  const antique = (S, kind) => {
    const n = nth(S), k = kind + (n % 3), H = FROMHOME[kind], M = (S.olds = S.olds || {}); if (M[k]) return stocked(M[k], n);
    let sp = H ? S.L.roll(H[0], H[1], H[2]) : S.make('antique case piece', null, { kind: [kind] }, null, k);
    if (sp.finish === 'painted' && sp.colors && sp.colors.wood != null) sp = Object.assign({}, sp, { colors: Object.assign({}, sp.colors, { wood: deal(S, 'aged', AGED) }) });
    return stocked((M[k] = sp), n);
  };
  const oldChair = (S) => S.make('antique chair', null, null, null, 'c' + (nth(S) % 3));
  const relic = (S) => { const kind = deal(S, 'relic', ['binnacle', 'helmet', 'telescope', 'helm']); return S.make('nautical piece', null, { kind: [kind] }, null, kind); };
  const glass = (S, kind, dims) => stocked(S.size(S.make(kind === 'jewelry' ? 'jewelry case' : 'glass case', null, { kind: [kind] }), dims || {}), nth(S));
  const rack = (S, look) => { const l = look || deal(S, 'rack', ['trough', 'chest', 'tiers']); return stocked(S.make('print bin', null, { look: [l] }, null, l), nth(S)); };
  // a clear stretch of wall: floor to the depth of what stands there, and room before it to look
  const stretches = (S, g, deep, front) => {
    const out = [], us = range(g.a + 0.025, g.b - 0.025, 0.05); let from = null;
    us.forEach((u, i) => {
      const ok = shopFree(S, S.rect(g, u - 0.024, u + 0.024, 0.015, deep)) && S.clear(S.rect(g, u - 0.024, u + 0.024, deep, deep + front));
      if (ok && from == null) from = u - 0.025;
      if (from != null && (!ok || i === us.length - 1)) { out.push([from, ok ? u + 0.025 : u - 0.025]); from = null; }
    });
    return out;
  };
  // something hung over what stands low against a wall
  const over1 = (S, area, g, u, w, z0, what) => {
    const top = S.H - 0.2, k = what || deal(S, 'hung', ['prints', 'mirrors', 'prints', 'platerail', 'prints', 'clocks']), lo = Math.max(z0 + 0.12, 1.12);
    for (const q of [k, 'prints', 'mirror']) {
      const n = nth(S), sp = q === 'prints' ? stocked(S.make('framed prints', null, S.printLook ? { look: [S.printLook] } : null, { w: Math.max(0.8, Math.min(2.4, w)), h: Math.max(0.8, Math.min(1.25, top - lo)) }, 'p' + (n % 4)), n) : q === 'mirror' ? S.L.roll('wallkit', 'colonial', { kind: ['mirror'] }) : stocked(S.make('clocks and mirrors', null, { kind: [q] }, { w: Math.max(0.9, w) }), n);
      const f = S.L.fp(sp), h = f.mx[2] - f.mn[2]; if (S.wide(sp) > w + 0.12 || h > top - lo + 0.01) continue;
      const p = S.onWall(area, g, u, sp, { role: q === 'prints' ? 'framed prints' : q === 'mirror' ? 'decor' : 'clocks and mirrors', z: Math.min(top - h, Math.max(lo, 1.7 - h / 2)) - f.mn[2], off: 0, hung: true, free: true });
      if (p) return p;
    }
    return null;
  };
  // two or three old prints in what is left of a wall
  const oldPrint = (S, i) => stocked(S.make('framed prints', null, null, { w: 0.8 + 0.1 * ((i * 5) % 4), h: 0.8 }, 'd' + (i % 3)), nth(S));
  // things shoulder to shoulder from a to b along a wall (or a line taken as one): next(i, room left) gives
  // [spec, role]; what is left over is shared out between them. o.hang: what goes over the low ones
  const lineUp = (S, area, g, a, b, next, o = {}) => {
    const l = []; let left = b - a - 0.03, miss = 0;
    for (let i = 0; i < 40 && left > 0.42 && miss < 6; i++) { const q = next(i, left); if (!q) break; const w = S.wide(q[0]) + 0.05; if (w > left || (o.deep && S.deep(q[0]) > o.deep)) { miss++; continue; } l.push([q[0], q[1], w]); left -= w; }
    const pad = Math.min(0.35, left / Math.max(1, l.length)), all = (each) => { let u = a + 0.015 + (left - pad * l.length) / 2, n = 0; for (const q of l) { const c = u + (q[2] + pad) / 2; u += q[2] + pad; if (each ? S.attempt(() => set(q, c) && passable(S)) : set(q, c)) n++; } return n; };
    const set = ([sp, role, w], c) => {
      const p = S.onWall(area, g, c, sp, Object.assign({ role, off: o.off != null ? o.off : 0.03 }, o.put));
      if (!p) return null;
      p.wallAt = g; p.u = c; if (!o.quiet) S.aim(o.what || 'the furniture', ...S.at(g, c, S.deep(sp) + 0.42), p, 0.4);
      if (o.hang !== false && p.z1 < 1.62) over1(S, area, g, c, w + pad - 0.06, p.z1, o.hang);
      return p;
    };
    // (all of it at once where everything is still got to; else one by one, what shuts something off left out)
    let n = 0; if (l.length && !S.attempt(() => { n = all(false); return n && passable(S); })) n = all(true);
    return n;
  };
  // what comes next in a run of furniture: tall and low by turns, a chair or a clock in what is left
  const mixed = (S, tall = 0.5) => (i, room) => {
    if (room < 0.72) return room > 0.6 && S.rnd() < 0.35 ? [S.make('tall clock', null, null, null, 't' + (nth(S) % 2)), 'tall clock'] : [oldChair(S), 'antique chair'];
    const k = S.rnd() < tall ? deal(S, 'tall', TALL) : deal(S, 'low', LOW); return [antique(S, k), 'antique case piece'];
  };
  const furnitureWalls = (S, area, walls, o = {}) => { let n = 0; for (const g of walls) for (const [a, b] of stretches(S, g, o.deep || 0.62, o.front || 0.72)) if (b - a > 0.55) n += lineUp(S, area, g, a, b, o.next || mixed(S, o.tall), Object.assign({ deep: (o.deep || 0.62) - 0.03 }, o)); return n; };
  // rows down a floor, two pieces back to back all along, an aisle round each
  const backToBack = (S, area, layout, next, w0, o = {}) => {
    let n = 0; const runs = floorRuns(S, area, layout, w0); if (!runs) return 0;
    const along = layout !== 'cases across';
    for (const [c, p, L] of runs) for (const s of [-1, 1]) {
      // (each side a line with its back to the other's)
      const g = along ? line(s > 0 ? 'w' : 'e', false, [s, 0], p, p + L, c) : line(s > 0 ? 'n' : 's', true, [0, s], p, p + L, c);
      n += lineUp(S, area, g, p + 0.02, p + L - 0.02, next, Object.assign({ deep: w0 / 2 - 0.02, off: 0.008, hang: false }, o));
    }
    return n;
  };
  const small = (S, area, on, kinds, x = 0, y = 0) => { const k = deal(S, 'small', kinds || ['candletray', 'bowl', 'flowers', 'jewelry', 'books']), sp = S.L.roll(['jewelry', 'books', 'clock'].includes(k) ? 'bedgoods' : 'livinggoods', 'colonial', { kind: [k] }), c = Math.cos(on.a), s = Math.sin(on.a); return S.put(area, sp, on.x + c * x - s * y, on.y + s * x + c * y, on.a, on.spec.topH != null ? on.spec.topH + 0.002 : on.z1 + 0.002, { role: 'small antique', on, sure: true, group: on.group }); };
  const setNo = (S) => (S.sets.n = (S.sets.n || 0) + 1);
  // the little groups a floor is laid with: [{w, d, seats, put(x, y, turn)}], the largest first
  const antiqueSets = (S, area) => {
    const out = [], ch = [0, 1, 2].map((i) => S.make('antique chair', null, null, null, 'c' + i)), cw = Math.max(...ch.map(S.wide)), cd = Math.max(...ch.map(S.deep));
    const at = (x, y, turn, lx, ly) => [x + Math.cos(turn) * lx - Math.sin(turn) * ly, y + Math.sin(turn) * lx + Math.cos(turn) * ly];
    // a table with its chairs drawn up, something on it
    const dining = (W, sides) => { const tb = S.make('dining table', area, null, { W, D: 0.8 }), tw = S.wide(tb), td = S.deep(tb), f = S.L.fp(ch[0]), t = 0.12, ex = Math.max(tw / 2, sides.some((q) => q[0]) ? tw / 2 + cd - t : 0), ey = td / 2 + (sides.some((q) => q[1]) ? cd - t : 0); return { name: 'dining', w: 2 * ex + 0.03, d: 2 * ey + 0.03, seats: 2 + W, put: (x, y, turn) => S.attempt(() => { const group = `antiques ${area.id} ${setNo(S)}`, c = S.pick(ch), p = S.put(area, tb, x, y, turn, 0, { role: 'dining table', group, atWindow: true }); if (!p) return null; const cf = S.L.fp(c); for (const [sx, sy, off] of sides) { const lx = sx ? sx * (tw / 2 + cf.mx[1] - t) : off, ly = sy ? sy * (td / 2 + cf.mx[1] - t) : 0, a = sx ? (sx < 0 ? PI / 2 : -PI / 2) : sy < 0 ? PI : 0; if (!S.put(area, c, ...at(x, y, turn, lx, ly), a + turn, 0, { role: 'antique chair', group, atWindow: true })) return null; } small(S, area, p); p.set = true; S.tablesOut = (S.tablesOut || 0) + 1; return p; }), f }; };
    out.push(dining(1.5, [[0, -1, -0.36], [0, -1, 0.36], [0, 1, -0.36], [0, 1, 0.36]]), dining(1.2, [[-1, 0, 0], [1, 0, 0]]));
    // two pieces back to back
    const two = (kinds, W, D) => ({ name: 'back to back', w: W, d: D, seats: 2, put: (x, y, turn) => S.attempt(() => { const group = `antiques ${area.id} ${setNo(S)}`; let first = null; for (const s of [-1, 1]) { let sp = null; for (let i = 0; i < 8 && !sp; i++) { const q = antique(S, deal(S, 'two' + kinds.length, kinds)); if (S.wide(q) <= W && S.deep(q) <= D / 2 - 0.01) sp = q; } if (!sp) return null; const f = S.L.fp(sp), p = S.put(area, sp, ...at(x, y, turn, 0, s * (f.mx[1] + 0.006)), turn + (s > 0 ? PI : 0), 0, { role: 'antique case piece', group }); if (!p) return null; first = first || p; } first.set = true; return first; }) });
    out.push(two(['washstand', 'trunk', 'dresser', 'quiltrack', 'chest'], 1.24, 1.2));
    // a trunk or a washstand between two chairs
    out.push({ name: 'by twos', w: 0.96 + 2 * cw + 0.16, d: 0.64, seats: 2, put: (x, y, turn) => S.attempt(() => { const group = `antiques ${area.id} ${setNo(S)}`, c = S.pick(ch); let sp = null; for (let i = 0; i < 8 && !sp; i++) { const q = antique(S, deal(S, 'low', LOW)); if (S.wide(q) <= 0.96 && S.deep(q) < 0.62) sp = q; } if (!sp) return null; const p = S.put(area, sp, x, y, turn, 0, { role: 'antique case piece', group }); if (!p) return null; for (const s of [-1, 1]) if (!S.put(area, c, ...at(x, y, turn, s * (0.48 + 0.06 + S.wide(c) / 2), 0), turn, 0, { role: 'antique chair', group })) return null; p.set = true; return p; }) });
    // an armchair and a rocker, a little table between them
    { const a = antique(S, 'wing'), b = antique(S, 'rocker'), t = antique(S, 'stand'), wa = S.wide(a), wb = S.wide(b), wt = S.wide(t), W = wa + wb + wt + 0.16; out.push({ name: 'by twos', w: W, d: Math.max(S.deep(a), S.deep(b)) + 0.02, seats: 2, put: (x, y, turn) => S.attempt(() => { const group = `antiques ${area.id} ${setNo(S)}`, C = antique(S, 'wing'), R1 = antique(S, 'rocker'), T1 = antique(S, 'stand'); const p = S.put(area, C, ...at(x, y, turn, -W / 2 + wa / 2, 0), turn, 0, { role: 'antique chair', group }); if (!p) return null; const q = S.put(area, T1, ...at(x, y, turn, -W / 2 + wa + 0.08 + wt / 2, 0.1), turn, 0, { role: 'antique case piece', group }); if (!q || !S.put(area, R1, ...at(x, y, turn, W / 2 - wb / 2, 0), turn, 0, { role: 'antique chair', group })) return null; small(S, area, q); p.set = true; return p; }) }); }
    // one piece alone
    out.push({ name: 'one', w: 1.02, d: 0.66, seats: 0.6, put: (x, y, turn) => S.attempt(() => { const q = S.rnd() < 0.15 ? relic(S) : antique(S, deal(S, 'one', ['trunk', 'washstand', 'quiltrack', 'chest', 'cheval', 'rocker'])); if (S.wide(q) > 1.02 || S.deep(q) > 0.66) return null; const p = S.put(area, q, x, y, turn, 0, { role: q.family === 'relic' ? 'nautical piece' : 'antique case piece', group: `antiques ${area.id} ${setNo(S)}` }); if (p) p.set = true; return p; }) });
    return out;
  };
  const within = (area, m = 0.05) => area.rect.map((v, i) => v + (i < 2 ? m : -m));
  const littleGroups = (S, area, gap = 0.95, names) => { let n = 0; const all = antiqueSets(S, area).filter((s) => !names || names.includes(s.name)); for (const s of all) for (const [x, y, t] of s.name === 'dining' ? pairs(S, within(area), s, gap, []).slice(0, (S.tablesOut = S.tablesOut || 0) < 1 + Math.floor((S.W * S.D) / 80) ? 1 : 0) : pairs(S, within(area), s, gap, [])) if (S.attempt(() => s.put(x, y, t) && passable(S))) n++; return n; };
  // the piece the shop is known by, out on the floor and facing the door
  const signature = (S, area) => {
    const X = S.def.extras || {}; if (S.signed != null || !X['signature piece']) return; S.signed = S.rnd() < X['signature piece']; if (!S.signed) return;
    const sp = S.make('signature piece', null), w = S.wide(sp), d = S.deep(sp), dr = S.plan.doors[0], b = within(area, 0.1), f = S.L.fp(sp);
    const at = range(b[0] + w / 2, b[2] - w / 2, 0.15).flatMap((x) => range(b[1] + d / 2, b[3] - d / 2, 0.15).map((y) => [x, y])).sort((p, q) => Math.hypot(p[0] - dr.x, p[1] - 3) - Math.hypot(q[0] - dr.x, q[1] - 3)).find(([x, y]) => shopFree(S, [x - w / 2, y - d / 2, x + w / 2, y + d / 2], 0.85));
    if (!at) return; const p = S.put(area, sp, at[0] - (f.mn[0] + f.mx[0]) / 2, at[1] - (f.mn[1] + f.mx[1]) / 2, 0, 0, { role: 'signature piece', group: 'signature' }); if (p) p.set = true;
  };
  // the windows: chairs, trunks and brass set out facing the street
  const antiqueWindow = (S) => {
    S.windowed = true; const small1 = S.W * S.D < 34;
    for (const w of S.plan.windows.filter((q) => q.wall === 'front')) {
      const a = S.plan.areas.filter((q) => !q.inset && !q.room && q.kind !== 'checkout' && q.rect[1] < 0.05 && Math.min(q.rect[2], w.b) - Math.max(q.rect[0], w.a) > 0.9).sort((p, q) => Math.min(q.rect[2], w.b) - Math.max(q.rect[0], w.a) - Math.min(p.rect[2], w.b) + Math.max(p.rect[0], w.a))[0]; if (!a) continue;
      const lo = Math.max(a.rect[0], w.a) + 0.05, hi = Math.min(a.rect[2], w.b) - 0.05; let x = lo, miss = 0;
      while (hi - x > 0.45 && miss < 8) {
        const k = deal(S, 'window', ['chair', 'trunk', 'relic', 'rocker', 'washstand', 'globe', 'chair', 'chest']), sp = k === 'chair' ? oldChair(S) : k === 'relic' ? relic(S) : k === 'globe' ? S.make('signature piece', null, { kind: ['globe'] }, null, 'globe') : antique(S, k), f = S.L.fp(sp), wd = S.wide(sp), dp = S.deep(sp);
        if (x + wd > hi || dp > (small1 ? 0.56 : 0.88) || f.mx[2] > 1.85) { miss++; continue; }
        const p = S.put(a, sp, x - f.mn[0], 0.12 - f.mn[1], 0, 0, { role: k === 'chair' ? 'antique chair' : k === 'relic' ? 'nautical piece' : k === 'globe' ? 'signature piece' : 'antique case piece', atWindow: true }); if (p) { x += wd + 0.12; p.shown = true; } else { x += 0.15; miss++; }
      }
    }
  };
  const antiqueFloor = (fn) => (S, area) => { S.ways = []; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); if (!S.windowed) (sells(S) ? sellWindow : antiqueWindow)(S); area.layout = V.layoutsOf(S, area)[0]; return fn(S, area, area.layout); };
  const longer = (S, area) => S.walls(area).sort((a, b) => b.len - a.len);
  const furnitureFloor = antiqueFloor((S, area, layout) => {
    signature(S, area);
    const next = mixed(S, 0.25), big = area.rect[2] - area.rect[0] > area.rect[3] - area.rect[1] ? 'cases across' : 'cases running back';
    let n = furnitureWalls(S, area, longer(S, area), { tall: 0.6 });
    if (/rows/.test(layout)) n += backToBack(S, area, S.rnd() < 0.7 ? big : big === 'cases across' ? 'cases running back' : 'cases across', next, 1.16);
    else if (/little/.test(layout)) n += littleGroups(S, area, 0.85);
    else n += littleGroups(S, area, 0.9, ['dining', 'by twos', 'one']);
    return n;
  });
  // a rug under a set, kept to its area
  const under = (S, area, x, y, turn, w, d, group) => { const b = within(area), sp = S.make('rug', area, { kind: ['large'] }, { w: Math.min(2.8, w), d: Math.min(2, d) }), hx = (turn ? S.deep(sp) : S.wide(sp)) / 2, hy = (turn ? S.wide(sp) : S.deep(sp)) / 2, cx = Math.max(b[0] + hx, Math.min(b[2] - hx, x)), cy = Math.max(b[1] + hy, Math.min(b[3] - hy, y)); if (b[2] - b[0] < 2 * hx || b[3] - b[1] < 2 * hy) return null; return S.put(area, sp, cx, cy, turn, 0.002, { role: 'rug', group, sure: true }); };
  // the middle of an area first: the spot nearest it that a set stands at
  const central = (S, area, s, gap = 0.75) => { const b = within(area), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], l = []; for (const turn of b[2] - b[0] >= b[3] - b[1] ? [0, PI / 2] : [PI / 2, 0]) { const w = turn ? s.d : s.w, d = turn ? s.w : s.d; for (const x of range(b[0] + w / 2, b[2] - w / 2, 0.1)) for (const y of range(b[1] + d / 2, b[3] - d / 2, 0.1)) l.push([x, y, turn, Math.hypot(x - c[0], y - c[1]) + (turn !== (b[2] - b[0] >= b[3] - b[1] ? 0 : PI / 2) ? 0.3 : 0)]); } for (const [x, y, t] of l.sort((p, q) => p[3] - q[3])) { const w = (t ? s.d : s.w) / 2, d = (t ? s.w : s.d) / 2; if (!shopFree(S, [x - w, y - d, x + w, y + d], gap)) continue; let p = null; if (S.attempt(() => (p = s.put(x, y, t)) && passable(S))) return { p, x, y, t }; } return null; };
  // a sofa and two chairs across a low table
  const parlorSet = (S, area) => {
    const so = S.make('sofa', area, { kind: ['loveseat', 'sofa'] }), cl = S.make('club chair', area), tb = S.make('low table', area, { shape: ['rectangle'], top: ['wood'], base: ['legs'], frame: ['wood'] }), sf = S.L.fp(so), cf = S.L.fp(cl), tf = S.L.fp(tb), sw = S.wide(so), sd = S.deep(so), cw = S.wide(cl), cd = S.deep(cl), td = S.deep(tb), W = Math.max(sw, 2 * cw + 0.15, S.wide(tb)), D = sd + 0.38 + td + 0.38 + cd;
    const c = Object.assign({}, cl, { cover: so.cover, colors: Object.assign({}, cl.colors, { cover: so.colors.cover }) });
    return { name: 'parlor', w: W + 0.02, d: D + 0.02, seats: 4, put: (x, y, turn) => S.attempt(() => { const group = `antiques ${area.id} ${setNo(S)}`, C = Math.cos(turn), Q = Math.sin(turn), at = (lx, ly) => [x + C * lx - Q * ly, y + Q * lx + C * ly], o = { group, atWindow: true }; const s = S.put(area, so, ...at(0, D / 2 - sf.mx[1]), turn, 0, Object.assign({ role: 'sofa' }, o)); if (!s) return null; const t = S.put(area, tb, ...at(0, D / 2 - sd - 0.38 - td / 2 - (tf.mn[1] + tf.mx[1]) / 2), turn, 0, Object.assign({ role: 'low table' }, o)); if (!t) return null; for (const e of [-1, 1]) if (!S.put(area, c, ...at(e * (cw / 2 + 0.07), -D / 2 + cf.mx[1]), turn + PI, 0, Object.assign({ role: 'club chair' }, o))) return null; small(S, area, t); s.set = true; return s; }) };
  };
  // a bed out from a wall, a small table each side with room for it
  const bedSet = (S, area) => {
    for (const size of S.shuffle(['full', 'twin']).concat('twin')) {
      const bd = S.L.roll('homebed', 'colonial', { kind: ['post', 'spindle', 'panel', 'sleigh'], size: [size], bedding: ['quilt', 'spread'] }), w = S.wide(bd), d = S.deep(bd), tb = S.L.roll('homegoods', 'home', { kind: ['endtable'], wood: ['walnut', 'oak'] }), tw = S.wide(tb);
      for (const g of S.walls(area, false).sort((a, b) => a.len - b.len)) for (const sides of [[-1, 1], [1], [-1]]) for (const u of range(g.a + w / 2 + (sides.includes(-1) ? tw + 0.08 : 0.05), g.b - w / 2 - (sides.includes(1) ? tw + 0.08 : 0.05), 0.2)) {
        if (!shopFree(S, S.rect(g, u - w / 2 - 0.02, u + w / 2 + 0.02, 0.02, d + 0.05)) || !sides.some((s) => S.clear(S.rect(g, u + (s * w) / 2 + (s < 0 ? -0.75 : 0.02), u + (s * w) / 2 + (s < 0 ? -0.02 : 0.75), 0.6, d))) || !S.clear(S.rect(g, u - w / 2, u + w / 2, d + 0.05, d + 0.7))) continue;
        const group = `antiques ${area.id} ${setNo(S)}`, ok = S.attempt(() => { const p = S.onWall(area, g, u, bd, { role: 'bed', group, off: 0.03, atWindow: true }); if (!p) return false; for (const s of sides) { const t = S.onWall(area, g, u + s * (w / 2 + tw / 2 + 0.05), tb, { role: 'low table', group, off: 0.03, atWindow: true }); if (!t) return false; } p.set = true; S.aim('the bed', ...S.at(g, u, d + 0.4), p, 0.4); return true; });
        if (ok) { const c = S.at(g, u, Math.min(d * 0.62, d)); under(S, area, c[0], c[1], g.ax ? 0 : PI / 2, Math.min(2.8, w + 1.2), 1.7, group); return true; }
      }
    }
    return false;
  };
  // a room laid out as one: the set on its rug first, then the walls round it
  const asRoom = (S, area, what) => {
    let got = null;
    if (/bedroom/.test(what)) got = bedSet(S, area);
    if (/library/.test(what)) { hearth(S, area); got = seat(S, area, 2); }
    if (/parlor/.test(what)) { hearth(S, area); const s = parlorSet(S, area); got = central(S, area, s, 0.6); if (got) under(S, area, got.x, got.y, got.t, s.w + 0.4, s.d, got.p.group); else got = seat(S, area, 2); }
    if (!got) { for (const s of antiqueSets(S, area).filter((q) => q.name === 'dining')) if (!got) { got = central(S, area, s, 0.6); if (got) under(S, area, got.x, got.y, got.t, s.w + 0.4, s.d + 0.2, got.p.group); } }
    // (a small one: a rug, and what stands round it)
    if (!S.L.pieces.some((p) => p.area === area.id && p.role === 'rug')) { const b = within(area, 0.25), w = b[2] - b[0], d = b[3] - b[1], t = w >= d ? 0 : PI / 2; const m = S.make('rug', area, { kind: ['medium'] }, { w: Math.max(1.5, Math.min(2, Math.max(w, d))), d: Math.max(1, Math.min(1.3, Math.min(w, d))) }); S.put(area, m, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, t, 0.002, { role: 'rug', sure: true }); }
    return got;
  };
  const roomSetting = antiqueFloor((S, area, layout) => { asRoom(S, area, layout); furnitureWalls(S, area, longer(S, area), { front: 0.66 }); return true; });
  const furnishedRoom = antiqueFloor((S, area, layout) => {
    asRoom(S, area, layout);
    if (/library/.test(layout)) { const g = longer(S, area)[0]; if (g) shopWalls(S, area, [g], { front: 0.7 }); }
    return furnitureWalls(S, area, longer(S, area), { front: 0.66, tall: 0.55 });
  });
  const CASED = (S) => (i, room) => (room > 1.95 && i % 2 ? [glass(S, 'wall', { w: Math.min(1.8, room - 0.1) }), 'glass case'] : room > 1.3 && S.rnd() < 0.4 ? [glass(S, 'jewelry', { w: 1.2 }), 'jewelry case'] : [glass(S, 'tower', { w: Math.min(0.8, Math.max(0.6, room - 0.1)) }), 'glass case']);
  const glassCases = antiqueFloor((S, area, layout) => {
    const o = { what: 'the glass cases', front: 0.72, deep: 0.56, next: CASED(S) };
    let n = furnitureWalls(S, area, longer(S, area), o);
    if (/horseshoe/.test(layout)) for (const g of edgesOf(area, S.walls(area, false)).sort((a, b) => b.len - a.len).slice(0, 2)) { for (const [a, b] of stretches(S, g, 0.58, 0.75)) if (b - a > 1.3 && shopFree(S, S.rect(g, a, b, -0.85, 0))) n += lineUp(S, area, g, a, b, (i, room) => (room > 1.25 ? [glass(S, 'jewelry', { w: Math.min(1.7, room - 0.06) }), 'jewelry case'] : null), { what: 'the glass cases', hang: false, off: 0.03 }); }
    if (!n || /island/.test(layout)) n += backToBack(S, area, area.rect[2] - area.rect[0] > area.rect[3] - area.rect[1] ? 'cases across' : 'cases running back', (i, room) => (room > 0.62 ? [glass(S, 'tower', { w: Math.min(0.8, room - 0.08) }), 'glass case'] : null), 1.0, { what: 'the glass cases' });
    if (!S.L.pieces.some((p) => p.area === area.id && p.role === 'glass case')) { const s = { w: 0.86, d: 0.52, seats: 1, put: (x, y, t) => { const p = S.put(area, glass(S, 'tower', { w: 0.7 }), x, y, t, 0, { role: 'glass case', group: `antiques ${area.id} ${setNo(S)}` }); if (p) p.set = true; return p; } }; if (central(S, area, s, 0.7)) n++; }
    return n;
  });
  const PRINTS = (S) => (i, room) => { const l = room > 1.6 ? deal(S, 'rack', ['trough', 'chest', 'tiers']) : room > 1.0 ? deal(S, 'rack1', ['trough', 'tiers']) : null; if (!l) return room > 0.62 ? [rack(S, 'spinner'), 'print bin'] : null; const sp = rack(S, l); return [S.size(sp, { w: Math.min(S.wide(sp), room - 0.08) }), 'print bin']; };
  const mapsAndPrints = antiqueFloor((S, area, layout) => {
    const mc = stocked(S.make('map cabinet', area), nth(S)); let map = null;
    if (/map table/.test(layout)) map = central(S, area, { w: S.wide(mc), d: S.deep(mc), seats: 1, put: (x, y, t) => { const p = S.put(area, mc, x, y, t, 0, { role: 'map cabinet', group: 'maps ' + area.id }); if (p) p.set = true; return p; } }, 0.8);
    let n = furnitureWalls(S, area, longer(S, area), { what: 'the prints', next: PRINTS(S), hang: 'prints', deep: 0.74 });
    if (!map) kit(S, area, longer(S, area), 'map cabinet', mc, { front: 0.75 });
    if (!S.L.pieces.some((p) => p.area === area.id && p.role === 'print bin')) for (const l of ['chest', 'trough', 'tiers', 'spinner']) { const sp = rack(S, l); if (central(S, area, { w: S.wide(sp), d: S.deep(sp), seats: 1, put: (x, y, t) => { const p = S.put(area, sp, x, y, t, 0, { role: 'print bin', group: `antiques ${area.id} ${setNo(S)}` }); if (p) p.set = true; return p; } }, 0.7)) { n++; break; } }
    return n;
  });
  const shipsCorner = antiqueFloor((S, area, layout) => {
    let n = 0; const was = S.printLook; S.printLook = 'ships';
    const next = (i, room) => (i % 2 && room > 1.05 ? [antique(S, 'trunk'), 'antique case piece'] : [relic(S), 'nautical piece']);
    if (/one big/.test(layout)) { const sp = S.rnd() < 0.35 ? S.L.roll('curio', 'nautical', { kind: ['anchor'] }) : S.make('signature piece', area, { kind: ['shipmodel', 'weathervane', 'shipmodel'] }, null, 'sea'); if (central(S, area, { w: S.wide(sp), d: S.deep(sp), seats: 1, put: (x, y, t) => { const p = S.put(area, sp, x, y, t, 0, { role: 'signature piece', group: 'sea ' + area.id }); if (p) p.set = true; return p; } }, 0.75)) n++; }
    n += furnitureWalls(S, area, longer(S, area), { what: "the ship's things", next, deep: 0.66, hang: 'prints' });
    for (let i = 0; i < 4; i++) { const sp = relic(S), had = S.L.pieces.some((p) => p.area === area.id && p.role === 'nautical piece'); if (had && i > 1) break; if (central(S, area, { w: S.wide(sp), d: S.deep(sp), seats: 1, put: (x, y, t) => { const p = S.put(area, sp, x, y, t, 0, { role: 'nautical piece', group: `antiques ${area.id} ${setNo(S)}` }); if (p) p.set = true; return p; } }, had ? 0.85 : 0.6)) n++; }
    S.printLook = was; return n;
  });
  // clocks or mirrors all along a wall, tall clocks and low pieces under them
  const clockWall = antiqueFloor((S, area, layout) => {
    const walls = longer(S, area), kinds = /each/.test(layout) ? ['clocks', 'mirrors'] : /mirror/.test(layout) ? ['mirrors'] : ['clocks']; let n = 0;
    const next = (i, room) => (/clocks|each/.test(layout) && i % 2 === 0 ? [S.make('tall clock', null, null, null, 't' + (nth(S) % 3)), 'tall clock'] : room > 0.95 ? [antique(S, deal(S, 'low', LOW)), 'antique case piece'] : [oldChair(S), 'antique chair']);
    for (const g of walls) for (const [a, b] of stretches(S, g, 0.62, 0.7)) if (b - a > 0.6) lineUp(S, area, g, a, b, next, { what: 'the clocks', deep: 0.6, hang: false });
    for (const g of walls) { const step = 1.5; for (let u = g.a + 0.1; g.b - u > 1.0; ) { const n1 = nth(S), sp = stocked(S.make('clocks and mirrors', null, { kind: [kinds[n % kinds.length]] }, null, 'w' + (n % 3)), n1), w = S.wide(sp), f = S.L.fp(sp), h = f.mx[2] - f.mn[2]; let p = null; if (u + w <= g.b - 0.06) for (const z of [1.25, 1.45, S.H - 0.2 - h]) if (!p && z + h <= S.H - 0.15) p = S.onWall(area, g, u + w / 2, sp, { role: 'clocks and mirrors', z: z - f.mn[2], off: 0, hung: true, free: true }); if (p) { n++; u += w + 0.12; } else u += 0.15; if (u > g.a + 40 * step) break; } }
    return n;
  });
  // booths side by side, a partition between each two, a dealer's own things in each
  const boothRow = (S, area, g, depth) => {
    const L0 = g.b - g.a, N = Math.max(1, Math.round(L0 / 2.75)), w = L0 / N, bw = S.make('booth wall', area), th = 0.07, back = !g.outer && !g.real; if (w < 2) return 0;
    let n = 0; const lin = (u) => (g.ax ? line('w', false, [1, 0], 0, 0, u) : line('n', true, [0, 1], 0, 0, u));
    const ok = S.attempt(() => {
      for (let i = 0; i <= N; i++) { if ((i === 0 || i === N) && S.plan.walls.concat([{ x0: 0, y0: 0, x1: 0, y1: S.D }, { x0: S.W, y0: 0, x1: S.W, y1: S.D }, { x0: 0, y0: 0, x1: S.W, y1: 0 }, { x0: 0, y0: S.D, x1: S.W, y1: S.D }]).some((q) => { const e = g.a + w * i, k = g.ax ? [q.x0, q.x1] : [q.y0, q.y1]; return Math.min(Math.abs(k[0] - e), Math.abs(k[1] - e)) < 0.2; })) continue; const sp = S.size(bw, { length: depth }), f = S.L.fp(sp), u = Math.max(g.a + 0.04, Math.min(g.b - 0.04, g.a + w * i)), c = S.at(g, u, 0.02 + (f.mx[0] - f.mn[0]) / 2), p = S.put(area, sp, c[0], c[1], g.ax ? PI / 2 : 0, 0, { role: 'booth wall', group: 'booths ' + area.id }); if (!p) return false; p.must = true; }
      if (back) for (let i = 0; i < N; i++) { const sp = S.size(bw, { length: w - 0.09 }), p = S.onWall(area, g, g.a + w * (i + 0.5), sp, { role: 'booth wall', group: 'booths ' + area.id, off: -0.035 }); if (!p) return false; p.must = true; }
      return true;
    });
    if (!ok) return 0;
    const themes = S.shuffle(['furniture', 'glass', 'prints', 'sea', 'furniture', 'linen']);
    for (let i = 0; i < N; i++) {
      const a = g.a + w * i + th / 2 + 0.03, b = g.a + w * (i + 1) - th / 2 - 0.03, th0 = themes[i % themes.length], v0 = back ? 0.05 : 0, was = S.printLook; S.printLook = th0 === 'sea' ? 'ships' : S.pick(['maps', 'plants', 'mixed']);
      const next = th0 === 'glass' ? CASED(S) : th0 === 'prints' ? PRINTS(S) : th0 === 'sea' ? (j, room) => (j % 2 ? [antique(S, 'trunk'), 'antique case piece'] : [relic(S), 'nautical piece']) : th0 === 'linen' ? (j, room) => (room > 1 ? [antique(S, deal(S, 'linen', ['quiltrack', 'washstand', 'hutch'])), 'antique case piece'] : [oldChair(S), 'antique chair']) : mixed(S, 0.6);
      const gb = Object.assign({}, g, { base: g.base + (g.ax ? g.n[1] : g.n[0]) * v0 });
      n += lineUp(S, area, gb, a, b, next, { what: 'a booth', deep: 0.66 });
      // (down one side, or both of a wide one, what is narrow; pictures on the partitions over it)
      const sides = w > 2.55 ? [-1, 1] : [S.rnd() < 0.5 ? -1 : 1];
      for (const s of sides) {
        const base = s < 0 ? a - 0.02 : b + 0.02, n2 = g.ax ? [-s, 0] : [0, -s], lo = 0.72 + v0, hi = depth - 0.03, p0 = S.at(g, base, lo), p1 = S.at(g, base, hi), k = g.ax ? 1 : 0, side = line(g.ax ? (s < 0 ? 'w' : 'e') : s < 0 ? 'n' : 's', !g.ax, n2, Math.min(p0[k], p1[k]), Math.max(p0[k], p1[k]), base);
        n += lineUp(S, area, side, side.a, side.b, (j, room) => (room > 0.98 ? [antique(S, deal(S, 'narrow', ['trunk', 'washstand', 'quiltrack'])), 'antique case piece'] : room > 0.68 && S.rnd() < 0.4 ? [glass(S, 'tower', { w: 0.6 }), 'glass case'] : [oldChair(S), 'antique chair']), { what: 'a booth', deep: 0.6, off: 0.02, quiet: true });
      }
      const m = S.at(g, (a + b) / 2, Math.min(depth - 0.55, 1.35)); if (S.rnd() < 0.6) { const rg = S.L.roll('homerug', 'colonial', { kind: ['medium', 'braided'] }, { w: Math.min(1.7, b - a - 0.9), d: 1.05 }), hx = (g.ax ? S.wide(rg) : S.deep(rg)) / 2, hy = (g.ax ? S.deep(rg) : S.wide(rg)) / 2; if (S.clear([m[0] - hx, m[1] - hy, m[0] + hx, m[1] + hy])) S.put(area, rg, m[0], m[1], g.ax ? 0 : PI / 2, 0.002, { role: 'rug', sure: true }); }
      S.printLook = was;
    }
    return n;
  };
  const dealerBooths = antiqueFloor((S, area, layout) => {
    const [X0, Y0, X1, Y1] = area.rect, real = S.walls(area).map((g) => Object.assign({ real: true }, g)), lines = real.concat(edgesOf(area, real).map((g) => Object.assign({}, g, { a: g.a + 0.05, b: g.b - 0.05 }))).filter((g) => g.len > 2.2).sort((a, b) => !!b.real - !!a.real || b.len - a.len);
    let n = 0; const both = /both/.test(layout), used = [];
    for (const g of lines) {
      if (used.length && !(both && used.length < 2 && g.ax === used[0].ax && g.side !== used[0].side)) continue;
      const across = g.ax ? Y1 - Y0 : X1 - X0, room = both ? (across - 1.35) / 2 : across - 0.2, depth = Math.min(2.4, room); if (depth < 1.6) continue;
      for (const d of [depth, Math.max(1.6, depth - 0.4)]) for (const [p, q] of stretches(S, g, d, 0.9)) if (q - p > 2.2 && !used.includes(g)) { const k = boothRow(S, area, Object.assign({}, g, { a: p, b: q, len: q - p }), d); if (k) { n += k; used.push(g); } }
    }
    furnitureWalls(S, area, longer(S, area), {}); littleGroups(S, area, 0.9, ['back to back', 'one']);
    return n;
  });
  // where the finds are mended: a bench and what waits its turn
  const repairShop = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const W = longer(S, area), bn = [1.8, 1.5, 1.3].map((w) => stocked(S.make('repair bench', area, null, { w }), nth(S))); let p = null;
    if (/middle/.test(area.layout) && Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 3) { const q = central(S, area, { w: S.wide(bn[1]), d: S.deep(bn[1]), seats: 1, put: (x, y, t) => { const r = S.put(area, bn[1], x, y, t, 0, { role: 'repair bench', group: 'bench ' + area.id, in: area.rect }); if (r) r.must = true; return r; } }, 0.8); p = q && q.p; }
    if (!p) { p = kit(S, area, W, 'repair bench', bn, { front: 0.8, must: true }); if (p) { S.keep.push(p.front); const tools = S.L.roll('wallkit', 'colonial', { kind: ['shelf', 'hooks'] }), f = S.L.fp(tools); S.onWall(area, p.wallAt, p.u, tools, { role: 'decor', z: 1.5 - f.mn[2], off: 0, hung: true, free: true }); } }
    if (!p) return false;
    kit(S, area, W, 'storage rack', S.make('storage rack', area, null, { w: 1.2 }), { front: 0.65 });
    for (let i = 0; i < 6; i++) { const q = i % 3 === 0 ? S.make('antique case piece', null, { kind: ['wrapped'] }, null, 'wrap' + (i % 2)) : i % 3 === 1 ? oldChair(S) : antique(S, deal(S, 'low', LOW)); kit(S, area, S.shuffle(W), q.family === 'chair' ? 'antique chair' : 'antique case piece', q, { front: 0.55 }); }
    return true;
  };
  // the floor no area took up, then the walls over everything
  const antiqueRest = (S) => {
    const open = S.plan.areas.filter((a) => !a.inset && (!a.room || R.AREAS[a.kind].opening) && a.kind !== 'hall'); S.laid = S.laid || new Set(); S.lost = cutOff(S);
    for (const a of open) if (!S.signed) signature(S, a);
    for (const a of open) furnitureWalls(S, a, longer(S, a), a.kind === 'glass cases' ? { next: CASED(S), what: 'the glass cases', deep: 0.56 } : a.kind === 'maps and prints' ? { next: PRINTS(S), hang: 'prints', deep: 0.74, front: 0.7 } : { front: 0.68 });
    for (const a of open) if (!a.room && a.kind !== 'checkout') { littleGroups(S, a, 0.85, a.kind === 'furniture floor' ? null : ['back to back', 'by twos', 'one']); littleGroups(S, a, 0.78, ['one']); }
    for (const a of open) if (a.kind === 'checkout') littleGroups(S, a, 0.85, ['one']);
    // (old rugs laid out on what floor is open: walked over, looked at)
    let rugs = 0; for (const a of S.shuffle(open.filter((q) => q.kind !== 'checkout'))) for (const [w, d] of [[2.4, 1.6], [1.7, 1.1]]) {
      const b = within(a, 0.1); let on = 0;
      for (const y of range(b[1] + d / 2, b[3] - d / 2, 0.25)) for (const x of range(b[0] + w / 2, b[2] - w / 2, 0.25)) for (const t of [0, PI / 2]) {
        const hx = (t ? d : w) / 2 + 0.06, hy = (t ? w : d) / 2 + 0.06, q = [x - hx, y - hy, x + hx, y + hy]; if (on > 1 || rugs > 1 + (S.W * S.D) / 35 || !inside(q, a.rect) || !S.clear(q) || S.keep.some((k) => over(k, q)) || S.L.pieces.some((p) => p.flat && over(p.rect, q, 0.25))) continue;
        const sp = S.L.roll('homerug', 'colonial', { kind: [w > 2 ? 'large' : 'medium'], pattern: ['medallion', 'border', 'lattice'] }, { w, d }); if (S.put(a, sp, x, y, t, 0.002, { role: 'rug', sure: true })) { on++; rugs++; }
      }
    }
    S.ways = reroute(S) || [];
  };

  // ---- shops that sell off fixtures --------------------------------------------------------------------------
  // Gift shops, galleries, clothing, marine supplies: one model of each fixture all through the place, in its
  // own wood or paint (inHouse), what is on each its own (goods). An area's walls are filled first, bay by
  // bay, then its floor; S.bays and S.sets2 keep what each area took, for whatever floor is left (sellRest).
  const SELLS = { "women's toilets": 'police', "men's toilets": 'police', "family toilet": 'police', "vending hall": 'police', "travel lobby": 'police', "maps and weather": 'police', "visitor hall": 'police', "cleaning room": 'police', "goods stock": 'police', "towel store": 'police', "travel office": 'police', "drivers' seats": 'police', "private shower": 'police', "drivers' laundry": 'police', "truck bays": 'police', "rest hall": 'police', "truckers' goods": 'gas', "customer lounge": 'gas', "drink machines": 'gas', "tires for sale": 'gas', "snack aisles": 'gas', "cooler wall": 'gas', "walk-in cooler": 'gas', "beer cave": 'gas', "coffee and fountain": 'gas', "hot food counter": 'gas', "eat-in seats": 'gas', "car supplies": 'gas', "travelers' goods": 'gas', "engine bays": 'police', "turnout racks room": 'police', "gear washing": 'police', "air bottles": 'police', "watch desk": 'police', "crew washing": 'police', "firehouse lobby": 'police', "training seats": 'police', "pole foot": 'police', "pole head": 'police', "hose racks": 'police', "first aid room": 'police', "medical stores": 'police', "fire tool shop": 'police', "day room seats": 'police', "firehouse kitchen": 'police', "bunk": 'police', "hose drying": 'police', "old engine company": 'police', "hose washing": 'police', "maze floor": 'police', "fire chief's desk": 'police', "officers' desks": 'police', "crew gym": 'police', "crew lockers": 'police', "crew hall": 'police', "plant room": 'police', "firing range": 'police', "old cells": 'police', "cold case shelves": 'police', "found property": 'police', "basement storage": 'police', "exhibit shop": 'police', "founders' vault": 'police', "basement hall": 'police', 'server cabinet rows': 'police', 'maker space': 'police', 'station lobby': 'police', 'community seating': 'police', 'briefing floor': 'police', 'report writing': 'police', 'dispatch floor': 'police', 'records shelves': 'police', 'gun room': 'police', 'gear store': 'police', 'evidence store': 'police', 'evidence intake': 'police', 'holding cells': 'police', 'booking': 'police', 'interview room': 'police', 'vehicle bay': 'police', "detectives' desks": 'police', "chief's office": 'police', "chief's front office": 'police', 'conference table': 'police', 'station break room': 'police', "sergeants' desks": 'police', 'duty gym': 'police', 'crime lab': 'police', 'duty locker bays': 'police', 'station hall': 'police', 'gift displays': 'gifts', 'picture walls': 'art', 'clothes racks': 'clothes', 'gear aisles': 'boats', showcases: 'jewels', 'candy wall': 'candy', 'cut flowers': 'flowers', 'toy aisles': 'toys', 'cheese counter': 'cheese', 'barber chairs': 'barber', 'yarn wall': 'yarn', 'tea counter': 'tea', 'bread counter': 'bakery', 'hardware aisles': 'hardware', 'medicine aisles': 'pharmacy', 'bait tanks': 'bait', 'store aisles': 'chain', 'deli counter': 'deli', 'phones on show': 'phones', 'therapy gym': 'rehab', 'black box': 'theater', 'new comics': 'comics', 'dance room': 'dance', 'mat floor': 'dojo', 'tattoo stations': 'ink', 'game aisles': 'tabletop', 'painting class': 'paintclass', 'pottery shelves': 'pottery', 'card counter': 'cards', 'manicure tables': 'nails', 'massage room': 'spa', 'popcorn counter': 'popcorn', 'yoga room': 'yoga', 'golf club wall': 'golf', 'welcome desk': 'club', 'locker lounge': 'club', 'foyer': 'club', 'bag racks': 'club', 'gallery hall': 'club', 'race desk': 'club', 'launch desk': 'club', 'school check-in': 'club', 'sail drop': 'club', classroom: 'school', 'science lab': 'school', 'art classroom': 'school', 'library desk': 'school', 'lunch tables': 'school', 'school front desk': 'school', 'school lobby': 'school', 'auditorium seating': 'school', 'band floor': 'school', 'team lockers': 'school', 'gym floor': 'school', 'school hall': 'school', "museum admissions": 'museum', "great hall": 'museum', "exhibit entrance": 'museum', "museum hall": 'museum', "picture racks": 'museum', "archive shelves": 'museum', "crating floor": 'museum', "conservation lab": 'museum', 'club clothing': 'yacht', 'paint aisles': 'artstore', washers: 'coin', 'pet food aisles': 'pets', 'bikes on show': 'bikes' };
  const STUDIO = new Set(['dance', 'dojo']);
  const sells = (S) => (S.sold = S.sold !== undefined ? S.sold : S.def.areas.map((a) => SELLS[a.type]).sort((a, b) => (b === 'chain') - (a === 'chain')).find(Boolean) || null);
  const inHouse = (S, q) => {
    const sl = F.families[q.family].slots, c = Object.assign({}, q.colors), o = Object.assign({}, q, { colors: c }), m = S.mood, sp = SPECIES[S.wood] || 'oak', craft = q.family === 'outboards' || q.family === 'boat';
    if (sl.species) o.species = sl.species.includes(sp) ? sp : sp === 'cherry' ? 'walnut' : 'oak';
    if (c.wood != null && !craft) c.wood = F.STAIN[S.wood];
    if (m.finish && (sl.finish || []).includes(m.finish) && sl.finish.includes('painted')) o.finish = m.finish;
    if (m.metal && (sl.metal || []).includes(m.metal)) o.metal = m.metal;
    if (c.body != null && !craft && m.finish === 'painted') c.body = shopPaint(S);
    if (c.cloth != null && m.cover) c.cloth = (S.covers = S.covers || S.shuffle(m.cover))[0];
    return o;
  };
  // the shelves round a place are all one kind, whatever is on them: the look of what it is known by
  const WARES = { gas: ['snack shelves', 'store shelves', 'end display'], pets: ['pet food shelves', 'pet bed rack'], cheese: ['cheese wall', 'pantry shelves', 'bread rack', 'cheese shelves'], barber: ['grooming shelf', 'towel cabinet'], yarn: ['yarn wall', 'fabric shelves'], tea: ['tea wall', 'spice wall', 'teapot shelves'], bakery: ['bread rack', 'bread shelves'], hardware: ['hardware wall', 'hardware shelves', 'pipe shelves', 'houseware shelves', 'paint shelves'], pharmacy: ['remedy shelves', 'medicine aisle', 'medicine shelves', 'beauty shelves'], bait: ['tackle shelves'], chain: ['store shelves', 'remedy shelves', 'medicine aisle', 'medicine shelves', 'beauty shelves', 'candy rack', 'seasonal shelves', 'end display'] };
  const oneLook = (S, obj, q) => {
    const l = WARES[sells(S)]; if (!l || !l.includes(obj)) return q;
    const may = (o) => R.OBJECTS[o].from[S.region].fix.look, m = S.mood, first = l[0];
    if (!S.wallLook) { const own = ((m.fix || {})[first] || {}).look, st = F.families.shopwall.styles[((m.objects || {})[first] || ['shop'])[0]].look; S.wallLook = S.pick((own || st).filter((k) => may(first).includes(k))); }
    return Object.assign({}, q, { look: [S.wallLook, 'plank'].find((k) => may(obj).includes(k)) });
  };
  // one of the place's own: obj's model (key: another of them), over: what this one differs in, dims its size
  const fixture = (S, obj, over, dims, key = '') => { const M = (S.house = S.house || {}), k = obj + '|' + key; M[k] = M[k] || inHouse(S, oneLook(S, obj, S.make(obj, null, null, null, key))); return stocked(S.size(Object.assign({}, M[k], over), dims || {}), nth(S)); };
  const tallH = (S) => (S.tallH = S.tallH || Math.min(S.H - 0.45, 1.95 + 0.1 * Math.floor(S.rnd() * 4)));
  // a run along a wall in bays of one width, each made by mk(w): lo to hi wide
  const bays = (mk, lo, hi) => (i, room) => { if (room < lo + 0.07) return null; const n = Math.max(1, Math.min(Math.floor(room / (lo + 0.07)), Math.ceil(room / hi))); return mk(Math.min(hi, room / n - 0.06), i); };
  const GOODS = { gifts: ['gifts', 'local', 'gifts', 'candles', 'gifts', 'toys', 'local', 'wrap'], boats: ['gear', 'tackle', 'gear', 'gear', 'tackle', 'paint'] };
  const shelf = (S, obj, goods, o = {}) => bays((w) => [fixture(S, obj, { goods: deal(S, 'on ' + (o.key || obj), goods) }, { w, h: o.h || tallH(S), d: o.d || 0.4 }), obj], 0.72, o.max || 1.7);
  const cardBays = (S) => bays((w) => [fixture(S, 'card rack', null, { w }), 'card rack'], 0.82, 1.6);
  const WEARS = (S) => (S.mood.sells ? S.mood.sells.concat(S.mood.sells[0]) : ['rain']);
  const clothesBays = (S, goods) => bays((w) => [fixture(S, 'wall of clothes', { goods: deal(S, 'hung on walls', goods || WEARS(S)) }, { w, h: Math.min(S.H - 0.4, 2.2) }), 'wall of clothes'], 0.92, 1.9);
  // what stands at a spot of the floor, its middle there
  const stood = (S, area, sp, role, x, y, turn, o) => { const f = S.L.fp(sp), a = (f.mn[0] + f.mx[0]) / 2, b = (f.mn[1] + f.mx[1]) / 2, c = Math.cos(turn), s = Math.sin(turn), p = S.put(area, sp, x - (c * a - s * b), y - (s * a + c * b), turn, 0, Object.assign({ role, group: `floor ${area.id} ${setNo(S)}` }, o)); if (p && !(o && o.group)) p.set = true; return p; };
  // a set of one thing for the floor: mk() gives [spec, role]; the size of the first is every one's
  const single = (S, area, mk) => { const [sp] = mk(), w = S.wide(sp), d = S.deep(sp); return { w: w + 0.02, d: d + 0.02, seats: w, put: (x, y, turn) => { const [q, role] = mk(); return S.wide(q) <= w + 0.03 && S.deep(q) <= d + 0.03 ? stood(S, area, q, role, x, y, turn) : null; } }; };
  // low shelves back to back, each side its own goods
  const twin = (S, area, obj, goods, w, h) => { const mk = () => fixture(S, obj, { goods: deal(S, 'on ' + obj, goods) }, { w, h, d: 0.36 }), sp = mk(), wd = S.wide(sp), d = S.deep(sp); return { w: wd + 0.02, d: 2 * d + 0.03, seats: 2 * wd, put: (x, y, turn) => { const group = `floor ${area.id} ${setNo(S)}`; let first = null; for (const s of [1, -1]) { const p = stood(S, area, mk(), obj, x - Math.sin(turn) * s * -(d / 2 + 0.004), y + Math.cos(turn) * s * -(d / 2 + 0.004), turn + (s > 0 ? 0 : PI), { group }); if (!p) return null; first = first || p; } first.set = true; return first; } }; };
  // a set at every spot of a grid through an area, then wherever one more goes; o.max, o.stag, o.turns
  const spread = (S, area, set, gap, o = {}) => {
    let n = 0; const b = within(area), lay = (x, y, t) => { if (n < (o.max || 99) && S.attempt(() => set.put(x, y, t) && passable(S))) n++; };
    if (!o.loose) { const g = gridOf(S, b, set, gap, o.stag, set, o.turns); if (g) for (const [x, y] of g.spots) lay(x, y, g.turn); }
    if (n < (o.max || 99)) for (const [x, y, t] of pairs(S, b, set, gap, [])) lay(x, y, t);
    return n;
  };
  const midst = (S, area, set, gap = 0.8) => { const r = central(S, area, set, gap); return r ? r.p : null; };
  const hasIn = (S, area, role) => S.L.pieces.some((p) => p.area === area.id && p.role === role);
  // an area's walls in its own fixtures; what is left over later is filled the same way
  const wallsOf = (S, area, next, o = {}) => { (S.bays = S.bays || {})[area.id] = [next, o]; return furnitureWalls(S, area, longer(S, area), Object.assign({ next, deep: 0.5, front: 0.75, hang: false, what: 'the shelves' }, o)); };
  const floorOf2 = (S, area, sets) => { (S.sets2 = S.sets2 || {})[area.id] = sets; return sets; };
  // (an area with no wall to stand it on has it out on its floor, both sides of it)
  const orTwin = (S, area, obj, goods) => { if (!hasIn(S, area, obj)) for (const w of [1.4, 1.1, 0.8]) for (const gap of [0.85, 0.65]) if (midst(S, area, twin(S, area, obj, goods, w, 1.4), gap)) return; };
  const atFloor = (S, area, mk, gaps = [0.85, 0.65]) => { for (const g of gaps) { const p = midst(S, area, single(S, area, mk), g); if (p) return p; } return null; };
  const longways = (area) => (area.rect[2] - area.rect[0] > area.rect[3] - area.rect[1] ? [0] : [1]);
  const onWallKit = (S, area, obj, spec, o) => tryKit(S, area, longer(S, area), obj, spec, o);
  const matOf = (S, area, w, d, x, y, turn = 0) => under(S, area, x != null ? x : (area.rect[0] + area.rect[2]) / 2, y != null ? y : (area.rect[1] + area.rect[3]) / 2, turn, w, d);

  // gifts
  const giftTable = (S, goods, w = 1.35, role = 'gift table') => () => [fixture(S, 'gift table', { goods: deal(S, 'tables', goods || TABLED[sells(S)] || GOODS.gifts) }, { w, d: 0.76 }), role];
  const stepped = (S, goods) => () => [fixture(S, 'stepped display', { goods: goods ? S.pick(goods) : deal(S, 'steps', ['gifts', 'candles', 'local', 'toys']) }, { w: 1.1, d: 0.74 }), 'stepped display'];
  const spinner = (S) => () => [fixture(S, 'spinner rack'), 'spinner rack'];
  const giftSets = (S, area) => floorOf2(S, area, [single(S, area, giftTable(S)), single(S, area, stepped(S)), single(S, area, spinner(S))]);
  const giftDisplays = antiqueFloor((S, area, layout) => {
    const n = wallsOf(S, area, shelf(S, 'gift shelves', GOODS.gifts)), sets = giftSets(S, area), big = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]) > 46;
    // (a big floor has low shelves down it as well)
    if (big) spread(S, area, twin(S, area, 'gift shelves', GOODS.gifts, 1.5, 1.35), 1.05, { max: Math.floor((S.W * S.D) / 45), turns: longways(area) });
    if (/little/.test(layout)) { spread(S, area, sets[1], 1.0, { stag: true, max: 2 + Math.floor((S.W * S.D) / 60) }); spread(S, area, sets[0], 1.0, { stag: true }); }
    else spread(S, area, sets[0], 1.0, { turns: /across/.test(layout) ? [1 - longways(area)[0]] : longways(area) });
    if (!hasIn(S, area, 'gift table')) atFloor(S, area, giftTable(S, null, 0.95), [0.75, 0.62]);
    if (!n) orTwin(S, area, 'gift shelves', GOODS.gifts);
    return true;
  });
  const cards = antiqueFloor((S, area, layout) => {
    wallsOf(S, area, cardBays(S), { deep: 0.66, what: 'the cards' });
    if (!hasIn(S, area, 'card rack')) atFloor(S, area, () => [fixture(S, 'card rack', null, { w: 1.1 }), 'card rack']);
    if (/spinner/.test(layout)) atFloor(S, area, spinner(S), [0.75, 0.62]);
    floorOf2(S, area, [single(S, area, spinner(S))]);
    return true;
  });
  const tees = (S, goods = ['tees'], w = 1.15) => () => [fixture(S, 'clothes rack', { goods: deal(S, 'racks', goods) }, { w }), 'clothes rack'];
  const localGoods = antiqueFloor((S, area, layout) => {
    if (/shirts/.test(layout)) { const g = longer(S, area)[0]; if (g) for (const [a, b] of stretches(S, g, 0.64, 0.75).slice(0, 1)) if (b - a > 1.9) lineUp(S, area, g, a, Math.min(b, a + 1.35), clothesBays(S, ['tees']), { deep: 0.64, hang: false, what: 'the shirts' }); }
    wallsOf(S, area, shelf(S, 'souvenir shelves', ['local'])); orTwin(S, area, 'souvenir shelves', ['local']);
    const t = single(S, area, giftTable(S, ['local'], 1.1)); floorOf2(S, area, [t, single(S, area, spinner(S))]);
    if (/table/.test(layout)) spread(S, area, t, 0.85, { max: 2 }); else spread(S, area, single(S, area, tees(S)), 0.85, { max: 1 });
    return true;
  });
  const candles = antiqueFloor((S, area, layout) => {
    const mk = (w) => () => [fixture(S, 'candle table', { goods: 'candles' }, { w, d: 0.72 }), 'candle table'], one = () => { for (const w of [1.35, 1.1, 0.95]) for (const g of [0.85, 0.62]) if (midst(S, area, single(S, area, mk(w)), g)) return true; return false; }, walls = () => wallsOf(S, area, shelf(S, 'gift shelves', ['candles', 'candles', 'wrap'], { key: 'candles' }));
    if (/to try/.test(layout)) { one(); walls(); } else if (!S.attempt(() => { walls(); return one(); })) { one(); walls(); }
    // (too tight for one out on the floor: on a wall)
    if (!hasIn(S, area, 'candle table')) onWallKit(S, area, 'candle table', mk(0.95)()[0], { front: 0.7 });
    floorOf2(S, area, [single(S, area, stepped(S, ['candles']))]);
    return true;
  });
  const toys = antiqueFloor((S, area, layout) => {
    let t = null; if (/table/.test(layout)) t = kidTable(S, area);
    wallsOf(S, area, shelf(S, 'toy shelves', ['toys'], { h: Math.min(tallH(S), 1.75) })); orTwin(S, area, 'toy shelves', ['toys']);
    if (Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.2) kidRug(S, area, t);
    floorOf2(S, area, [single(S, area, giftTable(S, ['toys'], 1.0))]);
    return true;
  });
  const tree = (S) => () => [fixture(S, 'ornament tree', { theme: S.treeTheme = S.treeTheme || S.pick(S.mood.theme || ['red', 'gold']) }), 'ornament tree'];
  const christmas = antiqueFloor((S, area, layout) => {
    const b = within(area, 0.08), sp = tree(S)()[0], w = S.wide(sp) / 2; let n = 0;
    if (/corners/.test(layout)) for (const [x, y] of S.shuffle([[b[0] + w, b[1] + w], [b[2] - w, b[1] + w], [b[0] + w, b[3] - w], [b[2] - w, b[3] - w]])) if (n < 3 && shopFree(S, [x - w, y - w, x + w, y + w]) && S.attempt(() => stood(S, area, tree(S)()[0], 'ornament tree', x, y, 0) && passable(S))) n++;
    hearth(S, area);
    if (!n && atFloor(S, area, tree(S), [0.8, 0.65])) n++;
    wallsOf(S, area, shelf(S, 'gift shelves', ['holiday', 'holiday', 'candles'], { key: 'holiday' })); orTwin(S, area, 'gift shelves', ['holiday']);
    const t = single(S, area, giftTable(S, ['holiday'], 1.2)); floorOf2(S, area, [t]);
    if (/middle/.test(layout)) spread(S, area, single(S, area, tree(S)), 0.9, { max: 1 + Math.floor(((b[2] - b[0]) * (b[3] - b[1])) / 12) });
    spread(S, area, t, 0.85, { max: 2 });
    return n > 0;
  });
  // a table someone works at, on the wall, or out from it and facing the shop
  const workAt = (S, area, obj, over, ws, facing) => {
    const role = obj;
    if (facing) for (const w of ws) for (const g of longer(S, area)) for (const u of range(g.a + w / 2 + 0.7, g.b - w / 2 - 0.05, 0.15).concat(range(g.a + w / 2 + 0.05, g.b - w / 2 - 0.7, 0.15))) {
      const sp = fixture(S, obj, over, { w }), v = 0.8, d = S.deep(sp); if (!shopFree(S, S.rect(g, u - w / 2, u + w / 2, 0.03, v + d)) || !S.clear(S.rect(g, u - w / 2, u + w / 2, v + d, v + d + 0.75))) continue;
      const p = S.attempt(() => { const q = S.onWall(area, g, u, sp, { role, off: v }); if (!q) return false; q.must = true; q.back = v; S.aim('the ' + obj, ...S.at(g, u, v + d + 0.4), q, 0.35); S.aim('behind the ' + obj, ...S.at(g, u, v / 2), q, 0.3); return passable(S) && q; }); if (p) { S.plan.staff.push(S.rect(g, u - w / 2, u + w / 2, 0, v)); p.wallAt = g; p.u = u; return p; }
    }
    for (const front of [0.75, 0.6]) { const p = onWallKit(S, area, obj, ws.map((w) => fixture(S, obj, over, { w })), { front, must: true }); if (p) return p; }
    return null;
  };
  const giftWrap = antiqueFloor((S, area, layout) => { const p = workAt(S, area, 'wrap table', null, [1.7, 1.5, 1.2], /facing/.test(layout)); if (!p) return !!atFloor(S, area, () => [fixture(S, 'wrap table', null, { w: 1.2 }), 'wrap table']); wallsOf(S, area, shelf(S, 'gift shelves', ['wrap'], { key: 'wrap' })); return true; });

  // galleries
  const frameOf = (S) => (S.artFrame = S.artFrame || S.pick(((S.mood.fix || {}).artwork || {}).frame || ['natural']));
  const artwork = (S, w) => { const n = nth(S), q = S.make('artwork', null, { frame: [frameOf(S)], hang: ['one'], kind: [deal(S, 'pictures', ((S.mood.fix || {}).artwork || {}).kind || ['landscape', 'sea'])] }, null, 'a' + n), a = S.size(q, { w, tall: w * 0.72 }); return S.size(a, { h: 1.55 + (a.tall || 0.6) / 2 }); };
  // pictures along these walls, their middles at the eye's height, wall to rest the eye on between
  const hangArt = (S, area, walls, o = {}) => {
    let n = 0;
    for (const g of walls) {
      const l = []; let left = g.len - 0.3; const sizes = o.one ? [1.9, 1.6, 1.3, 1] : null, gap = o.small ? 0.25 : 0.38;
      if (sizes) { const w = sizes.find((v) => v < left); if (w) l.push(w); } else while (left > 0.55 && l.length < 30) { const w = Math.min(left, deal(S, o.small ? 'little ones' : 'widths', o.small ? [0.5, 0.65, 0.55, 0.8] : [1.3, 0.9, 1.6, 0.8, 1.1, 1.85])); l.push(w); left -= w + gap; }
      const made = l.map((w) => artwork(S, w)), wide = made.map(S.wide), sum = wide.reduce((a, b) => a + b, 0), sp = (g.len - sum) / (made.length + 1); let u = g.a + sp;
      made.forEach((q, i) => { const c = u + wide[i] / 2; u += wide[i] + sp; for (const dx of [0, 0.2, -0.2]) if (S.clear(S.rect(g, c + dx - wide[i] / 2, c + dx + wide[i] / 2, 0.03, 0.55))) { const p = S.onWall(area, g, c + dx, q, { role: 'artwork', z: 0, off: 0, hung: true, free: true }); if (p) { n++; S.aim('a picture', ...S.at(g, c + dx, 0.85), p, 0.35); break; } } });
    }
    return n;
  };
  const DISPLAYS = ['heron', 'ring', 'vessel', 'stones', 'sail', 'twist', 'knot', 'fluke'];
  const plinth = (S) => () => { const st = R.OBJECTS.plinth.from[S.region], q = S.make('plinth', null, null, null, 'p' + (nth(S) % 8)); S.plinthOf = S.plinthOf || q.plinth; return [inHouse(S, Object.assign({}, q, { plinth: S.plinthOf, look: deal(S, 'pieces', DISPLAYS), h: q.h })), st && 'plinth']; };
  const sized = (S, mk) => () => { const [q, r] = mk(); return [S.size(q, { w: 0.46, d: 0.46, h: q.h }), r]; };
  const plinths = (S, area) => single(S, area, sized(S, plinth(S)));
  const bench2 = (S) => () => [S.make('gallery bench', null, null, { w: 1.5 }), 'gallery bench'];
  const panelOf = (S, w) => () => [(() => { const q = fixture(S, 'gallery panel', { art: deal(S, 'panels', S.mood.art || ['coast', 'modern']) }, { w, h: Math.min(S.H - 0.5, 2.4) }); return Object.assign({}, q, { colors: Object.assign({}, q.colors, { wall: 0xf4f2ec }) }); })(), 'gallery panel'];
  const artFloor = (S, area) => floorOf2(S, area, [plinths(S, area), single(S, area, bench2(S))]);
  const pictureWalls = antiqueFloor((S, area, layout) => {
    const n = hangArt(S, area, longer(S, area)), f = artFloor(S, area), m = Math.floor(((area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1])) / 22);
    if (/bench/.test(layout)) spread(S, area, f[1], 1.3, { max: 1 + m, turns: longways(area) }) || spread(S, area, f[1], 0.95, { max: 1 });
    else if (/plinths/.test(layout)) spread(S, area, f[0], 1.6, { max: 2 + 2 * m });
    return n;
  });
  const standingWalls = antiqueFloor((S, area, layout) => {
    let n = 0; const st = /staggered/.test(layout);
    if (/cross/.test(layout)) {
      const group = 'panels ' + area.id, mk = (w) => panelOf(S, w)()[0], a = mk(2.7), W = S.wide(a), D = S.deep(a), b = mk(1.6), L = S.wide(b), T2 = S.deep(b), set = { w: W + 0.02, d: D + 2 * L + 0.04, seats: 1, put: (x, y, t) => S.attempt(() => { const c = Math.cos(t), s = Math.sin(t), at = (lx, ly) => [x + c * lx - s * ly, y + s * lx + c * ly], p = stood(S, area, a, 'gallery panel', x, y, t, { group }); if (!p) return null; for (const e of [-1, 1]) { const q = stood(S, area, mk(1.6), 'gallery panel', ...at(0, e * (D / 2 + L / 2 + 0.01)), t + PI / 2, { group }); if (!q) return null; } p.set = true; for (const [lx, ly] of [[T2 / 2 + 0.55, D / 2 + 0.55], [-T2 / 2 - 0.55, -D / 2 - 0.55]]) S.aim('the standing walls', ...at(lx, ly), p, 0.4); return p; }) };
      if (central(S, area, set, 1.1)) n++;
    }
    for (const w of [2.6, 2.1, 1.7]) if (!n) n += spread(S, area, single(S, area, panelOf(S, w)), 1.45, { stag: st });
    if (!n) n += spread(S, area, single(S, area, panelOf(S, 1.6)), 1.0, { max: 1 });
    hangArt(S, area, longer(S, area)); artFloor(S, area);
    return n;
  });
  const sculptures = antiqueFloor((S, area, layout) => {
    const f = artFloor(S, area); let n = 0;
    if (/one large/.test(layout)) { const big = () => { const [q, r] = plinth(S)(); return [S.size(q, { w: 0.5, d: 0.5, h: 9 }), r]; }; if (midst(S, area, single(S, area, big), 0.9)) n++; }
    if (/scattered/.test(layout)) n += spread(S, area, f[0], 1.0, { stag: true });
    n += spread(S, area, f[0], n ? 1.3 : 1.05);
    if (!n && atFloor(S, area, sized(S, plinth(S)), [0.6, 0.45])) n++;
    hangArt(S, area, longer(S, area));
    return n;
  });
  const easelOf = (S, look) => () => { const q = fixture(S, 'easel', Object.assign({ art: deal(S, 'easels', S.mood.art || ['coast']), frame: frameOf(S) === 'none' ? 'bare' : frameOf(S) === 'wood' ? 'natural' : frameOf(S) }, look ? { look } : {}), { w: 0.72, d: 0.66 }, look || ''); return [q, 'easel']; };
  const galleryRoom = antiqueFloor((S, area, layout) => {
    const w = longer(S, area), f = artFloor(S, area); let n = 0;
    if (/large/.test(layout)) { n += hangArt(S, area, w.slice(0, 1), { one: true }); n += hangArt(S, area, w.slice(1)); } else n += hangArt(S, area, w, { small: /small/.test(layout) });
    if (/small/.test(layout)) spread(S, area, f[0], 1.1, { max: 2 }); else spread(S, area, f[1], 0.95, { max: 1, turns: longways(area) });
    return n;
  });
  const samples = (S, area, at) => { for (const w of [1.8, 1.5, 1.2, 1.0]) { const sp = fixture(S, 'frame samples', null, { w }), l = at ? [[at.wallAt, [at.u, at.u + 0.2, at.u - 0.2]]] : longer(S, area).map((g) => [g, range(g.a + w / 2 + 0.05, g.b - w / 2 - 0.05, 0.2)]); for (const [g, us] of l) for (const u of us) if (u - w / 2 > g.a && u + w / 2 < g.b && (at || S.clear(S.rect(g, u - w / 2, u + w / 2, 0.15, 0.8)))) { const p = S.onWall(area, g, u, sp, { role: 'frame samples', z: 0, off: 0, hung: true, free: true }); if (p) return p; } } return null; };
  const framing = antiqueFloor((S, area, layout) => {
    const p = workAt(S, area, 'framing table', null, [1.8, 1.5, 1.2], true) || workAt(S, area, 'framing table', null, [1.2], false); if (!p) return false;
    return !!(samples(S, area, p) || samples(S, area)) && (wallsOf(S, area, PRINTS(S), { hang: 'prints', deep: 0.74, what: 'the prints' }), true);
  });
  const studio = antiqueFloor((S, area, layout) => {
    let n = 0; if (/table/.test(layout)) { const t = single(S, area, () => [fixture(S, 'framing table', null, { w: 1.5 }, 'studio'), 'framing table']); midst(S, area, t, 0.85); }
    const looks = S.shuffle(['tripod', 'studio', 'aframe']); looks.forEach((l, i) => { const e = single(S, area, easelOf(S, l)); if (i < 2 || S.rnd() < 0.5) n += spread(S, area, e, n ? 0.85 : 0.7, { max: 1, loose: true }); });
    if (!n && atFloor(S, area, easelOf(S), [0.6, 0.45])) n++;
    if (!/table/.test(layout)) onWallKit(S, area, 'framing table', [1.5, 1.2].map((w) => fixture(S, 'framing table', null, { w }, 'studio')), { front: 0.7 });
    onWallKit(S, area, 'club chair', S.make('club chair', area), { front: 0.5 });
    hangArt(S, area, longer(S, area)); floorOf2(S, area, [single(S, area, easelOf(S, looks[0]))]);
    return n;
  });
  const viewing = antiqueFloor((S, area, layout) => {
    const e = easelOf(S, 'display')()[0], so = S.make('sofa', area, { kind: ['loveseat', 'sofa'] });
    const W = longer(S, area), d = S.plan.doors.find((q) => q.wall === 'inner' && roomBeyond(S, q) === area.room), far = d ? (g) => Math.hypot(...S.at(g, (g.a + g.b) / 2, 0).map((v, i) => v - d.at[i])) : () => 0;
    let p = null; for (const g of W.slice().sort((a, b) => far(b) - far(a))) { p = tryKit(S, area, [g], 'sofa', [so, S.make('sofa', area, { kind: ['loveseat'] })], { front: 0.6, must: true }); if (p) break; } if (!p) return false;
    const m = S.at(p.wallAt, p.u, 3); let q = null; for (const front of [0.6, 0.4]) q = q || tryKit(S, area, W.filter((g) => g !== p.wallAt).sort((a, b) => (b.side !== p.wallAt.side && b.ax === p.wallAt.ax) - (a.side !== p.wallAt.side && a.ax === p.wallAt.ax)), 'easel', e, { front, must: true, from: (c) => Math.hypot(c[0] - m[0], c[1] - m[1]) }); if (!q) return false;
    if (/table/.test(layout)) { const t = S.make('low table', area); const c = S.at(p.wallAt, p.u, S.deep(p.spec) + 0.45 + S.deep(t) / 2); S.attempt(() => stood(S, area, t, 'low table', c[0], c[1], p.a) && passable(S)); }
    onWallKit(S, area, 'club chair', S.make('club chair', area), { front: 0.45 });
    hangArt(S, area, longer(S, area)); return true;
  });

  // clothing
  const RAILS = ['pipe', 'brass', 'aframe', 'double'], ROUNDS = ['round', 'cross'];
  const rackOf = (S, square, goods) => {
    const l = ((S.mood.fix || {})['clothes rack'] || {}).look || (((F.families.hangrack.styles || {})[(S.mood.objects['clothes rack'] || ['shop'])[0]] || {}).look || RAILS), of = l.filter((k) => (square ? ROUNDS : RAILS).includes(k)), k = square ? 'roundLook' : 'railLook', look = (S[k] = S[k] || S.pick(of.length ? of : square ? ROUNDS : ['pipe']));
    return () => { const q = fixture(S, 'clothes rack', { look, goods: deal(S, 'racks', goods || WEARS(S)) }, null, square ? 'round' : ''); return [S.size(q, square ? { w: 1.14, d: 1.14, h: 1.45 } : { w: 1.35, d: 0.57, h: look === 'double' ? 1.82 : 1.48 }), 'clothes rack']; };
  };
  const foldTable = (S, w = 1.35, role = 'folding table') => () => [fixture(S, 'folding table', { goods: 'folded' }, { w, d: 0.78 }), role];
  const figure = (S) => () => [S.make('mannequin', null, null, null, 'm' + (nth(S) % 6)), 'mannequin'];
  const clothesRacks = antiqueFloor((S, area, layout) => {
    wallsOf(S, area, clothesBays(S), { deep: 0.66, what: 'the clothes' });
    const rail = single(S, area, rackOf(S)), rnd = single(S, area, rackOf(S, true)), tb = single(S, area, foldTable(S)), m2 = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]);
    floorOf2(S, area, [rail, single(S, area, figure(S))]);
    if (/angle/.test(layout)) { const A = PI / 6, w = rail.w * Math.cos(A) + rail.d * Math.sin(A), d = rail.w * Math.sin(A) + rail.d * Math.cos(A), mk = rackOf(S); spread(S, area, { w, d, seats: 1, put: (x, y, t) => { const [q, r] = mk(); return stood(S, area, q, r, x, y, t + A); } }, 0.85, { max: 3 + Math.floor(m2 / 9) }); }
    if (/table/.test(layout)) { midst(S, area, tb, 0.95); if (m2 > 40) spread(S, area, tb, 2.6, { max: Math.floor(m2 / 28) }); }
    if (m2 > 24) spread(S, area, rnd, 1.6, { max: Math.floor(m2 / 26) });
    spread(S, area, rail, 1.0, { turns: S.rnd() < 0.7 ? longways(area) : undefined });
    if (!hasIn(S, area, 'clothes rack')) for (const g of [0.7, 0.55]) if (!hasIn(S, area, 'clothes rack')) spread(S, area, rail, g, { max: 1 });
    // (no wall for one: rails back to back stand in for it)
    if (!hasIn(S, area, 'wall of clothes')) for (const w of [1.6, 1.2, 0.92]) if (onWallKit(S, area, 'wall of clothes', clothesBays(S)(0, w + 0.06) [0], { front: 0.6 })) break;
    return true;
  });
  const mirror = (S) => S.make('tall mirror', null);
  const fittingRooms = antiqueFloor((S, area, layout) => {
    const want = Math.max(1, Math.min(6, Math.round((S.W * S.D) / 42))), W = longer(S, area); let n = 0;
    const stall = (w) => fixture(S, 'fitting room', null, { w, h: Math.min(S.H - 0.3, 2.2) }), run = (g, left) => { let k = 0; for (const [a, b] of stretches(S, g, 1.26, 0.8)) { const room = b - a; if (room < 1.08 || k >= left) continue; const m = Math.min(left - k, Math.floor((room - 0.04) / 1.06)), w = Math.min(1.2, room / m - 0.06), L = m * (w + 0.06) + 0.05, a0 = S.rnd() < 0.5 ? a : b - L; k += lineUp(S, area, g, Math.max(a, a0), Math.min(b, Math.max(a, a0) + L), (i) => (i < m ? [stall(w), 'fitting room'] : null), { deep: 1.4, hang: false, what: 'a fitting room', off: 0.02 }); } return k; };
    const order = /row on/.test(layout) ? W : /facing/.test(layout) ? W.slice().sort((a, b) => (a.ax === W[0].ax ? 0 : 1) - (b.ax === W[0].ax ? 0 : 1)) : W.slice().sort((a, b) => a.len - b.len);
    const half = /row on/.test(layout) ? want : Math.ceil(want / 2);
    for (const g of order) if (n < want) n += run(g, Math.min(half, want - n));
    for (const g of W) if (n < 1) n += run(g, 1);
    if (!n) return false;
    for (const front of [0.75, 0.6, 0.45]) if (!hasIn(S, area, 'tall mirror')) tryKit(S, area, W, 'tall mirror', mirror(S), { front });
    if (/golf|yacht/.test(sells(S)) && !hasIn(S, area, 'tall mirror')) placed(S, area, single(S, area, () => [mirror(S), 'tall mirror']), [0.35, 0.2, 0.1], byWall(area), 10);
    const seats = 1 + (n > 2); for (let i = 0; i < seats; i++) onWallKit(S, area, 'club chair', S.make('club chair', area), { front: 0.5 });
    wallsOf(S, area, clothesBays(S), { deep: 0.66, what: 'the clothes' });
    return hasIn(S, area, 'tall mirror');
  });
  const shoes = antiqueFloor((S, area, layout) => {
    const bn = (w) => () => [S.make('fitting bench', null, null, { w }), 'fitting bench']; let p = null;
    const b1 = () => { for (const w of [1.5, 1.2, 1.0]) for (const g of [0.8, 0.62]) if (!p) p = midst(S, area, single(S, area, bn(w)), g); return p; };
    if (!S.attempt(() => { wallsOf(S, area, shelf(S, 'shoe shelves', ['shoes'])); return hasIn(S, area, 'shoe shelves') && b1(); })) { p = null; b1(); wallsOf(S, area, shelf(S, 'shoe shelves', ['shoes'])); orTwin(S, area, 'shoe shelves', ['shoes']); }
    if (!p) p = onWallKit(S, area, 'fitting bench', bn(1.0)()[0], { front: 0.5 });
    onWallKit(S, area, 'tall mirror', mirror(S), { front: 0.6 });
    if (p && S.rnd() < 0.6) under(S, area, p.x, p.y, Math.abs(Math.sin(p.a)) > 0.5 ? PI / 2 : 0, 2, 1.3);
    return !!p;
  });
  const stand2 = (S) => () => { const look = deal(S, 'stands', ['bags', 'scarves', 'hats', 'jewelry']); return [S.size(fixture(S, 'accessory stand', { look }, null, look), { w: 0.82, d: look === 'scarves' ? 0.45 : 0.82 }), 'accessory stand']; };
  const accessories = antiqueFloor((S, area, layout) => {
    const st = { w: 0.86, d: 0.86, seats: 1, put: (x, y, t) => { const [q, r] = stand2(S)(); return stood(S, area, q, r, x, y, t); } }; let n = 0;
    if (/case/.test(layout)) { for (const w of [1.5, 1.2]) if (onWallKit(S, area, 'jewelry case', glass(S, 'jewelry', { w }), { front: 0.75 })) break; onWallKit(S, area, 'tall mirror', mirror(S), { front: 0.6 }); }
    for (const g of [0.85, 0.65, 0.5]) if (!n) n += spread(S, area, st, g, { max: 1 + Math.floor(((area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1])) / 4) });
    if (!n) for (let i = 0; i < 4 && !n; i++) if (onWallKit(S, area, 'accessory stand', stand2(S)()[0], { front: 0.5 })) n++;
    wallsOf(S, area, clothesBays(S), { deep: 0.66, what: 'the clothes' });
    return n;
  });
  const dressRoom = antiqueFloor((S, area, layout) => {
    if (/sofa/.test(layout)) { const so = S.make('sofa', area, { kind: ['loveseat'] }), p = midst(S, area, { w: S.wide(so), d: S.deep(so), seats: 1, put: (x, y, t) => stood(S, area, so, 'sofa', x, y, t) }, 0.85); if (p) under(S, area, p.x, p.y, Math.abs(Math.sin(p.a)) > 0.5 ? PI / 2 : 0, 2.6, 1.9); }
    onWallKit(S, area, 'tall mirror', mirror(S), { front: 0.8 });
    const n = wallsOf(S, area, clothesBays(S), { deep: 0.66, what: 'the clothes' }); floorOf2(S, area, [single(S, area, figure(S))]);
    if (!/sofa/.test(layout)) spread(S, area, single(S, area, rackOf(S)), 0.95, { max: 2 });
    spread(S, area, single(S, area, figure(S)), 0.8, { max: 2, loose: true });
    return n;
  });
  // a staff room's bench or table, on a wall or in the middle, racks and shelves round it
  // (first: what it can't do without besides)
  const shopRoom = (obj, more, first) => (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const ws = [1.9, 1.6, 1.3]; let p = null;
    if (/middle/.test(area.layout) && Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.9) { const sp = fixture(S, obj, null, { w: 1.6 }); p = central(S, area, { w: S.wide(sp), d: S.deep(sp), seats: 1, put: (x, y, t) => { const r = S.put(area, sp, x, y, t, 0, { role: obj, group: 'bench ' + area.id, in: area.rect }); if (r) r.must = true; return r; } }, 0.8); }
    if (!p) { p = kit(S, area, longer(S, area), obj, ws.map((w) => fixture(S, obj, null, { w })), { front: 0.8, must: true }); if (p) S.keep.push(p.front); }
    if (!p || (first && !first(S, area))) return false;
    kit(S, area, longer(S, area), 'storage rack', S.make('storage rack', area, null, { w: 1.2 }), { front: 0.65 });
    more(S, area); return true;
  };
  const alterations = shopRoom('sewing table', (S, area) => { for (let i = 0; i < 2; i++) kit(S, area, longer(S, area), 'clothes rack', S.size(rackOf(S)()[0], { w: 1.1 }), { front: 0.55 }); kit(S, area, longer(S, area), 'mannequin', figure(S)()[0], { front: 0.4 }); });
  const riggingShop = shopRoom('rigging bench', (S, area) => { kit(S, area, longer(S, area), 'rope spools', [1.6, 1.1].map((w) => fixture(S, 'rope spools', null, { w })), { front: 0.65 }); kit(S, area, longer(S, area), 'storage rack', S.make('storage rack', area, null, { w: 0.9 }), { front: 0.65 }); });

  // marine supplies
  const gearAisles = antiqueFloor((S, area, layout) => {
    const big = longways(area)[0] ? 'cases running back' : 'cases across', other = big === 'cases across' ? 'cases running back' : 'cases across', h = (S.islandH = S.islandH || 1.3 + 0.05 * Math.floor(S.rnd() * 5));
    wallsOf(S, area, shelf(S, 'gear wall', GOODS.boats)); let n = 0;
    const low = shelf(S, 'gear shelves', GOODS.boats, { h, d: 0.38, max: 1.35 }), tw = twin(S, area, 'gear shelves', GOODS.boats, 1.3, h); floorOf2(S, area, [tw, twin(S, area, 'gear shelves', GOODS.boats, 0.9, h)]);
    if (/groups/.test(layout)) n += spread(S, area, tw, 1.05, { stag: true }); else n += backToBack(S, area, /across/.test(layout) ? other : big, low, 0.86, { what: 'an aisle' });
    if (!n) n += spread(S, area, tw, 0.95) || spread(S, area, S.sets2[area.id][1], 0.8);
    if (!hasIn(S, area, 'gear shelves')) orTwin(S, area, 'gear shelves', GOODS.boats);
    if (!hasIn(S, area, 'gear wall')) for (const w of [1.4, 1.0, 0.75]) if (onWallKit(S, area, 'gear wall', fixture(S, 'gear wall', null, { w, h: tallH(S) }), { front: 0.6 })) break;
    // (a small one with no floor for an island: what stands on its wall)
    if (!hasIn(S, area, 'gear shelves')) for (const w of [1.2, 0.9, 0.75]) if (onWallKit(S, area, 'gear shelves', fixture(S, 'gear shelves', null, { w, h }), { front: 0.6 })) break;
    return true;
  });
  const anchor = (S) => () => [S.L.roll('curio', 'nautical', { kind: ['anchor'] }), 'nautical piece'];
  const ropeWall = antiqueFloor((S, area, layout) => {
    const next = bays((w) => [fixture(S, 'rope spools', null, { w, h: Math.min(S.H - 0.3, 2.15) }), 'rope spools'], 1.02, 1.8);
    wallsOf(S, area, next, { deep: 0.58, what: 'the rope' });
    if (!hasIn(S, area, 'rope spools')) for (const front of [0.6, 0.5]) if (onWallKit(S, area, 'rope spools', fixture(S, 'rope spools', null, { w: 1.02 }), { front })) break;
    if (!hasIn(S, area, 'rope spools')) atFloor(S, area, () => [fixture(S, 'rope spools', null, { w: 1.2 }), 'rope spools']);
    if (/anchors/.test(layout)) atFloor(S, area, anchor(S), [0.7]);
    return true;
  });
  // the parts counter: drawers up the wall, whoever fetches from them, the counter and its register
  const partsDesk = antiqueFloor((S, area, layout) => {
    const corner = /corner/.test(layout);
    for (const [aisle, front] of [[0.9, 0.85], [0.75, 0.75], [0.68, 0.65]]) for (const len of [2.6, 2.2, 1.8, 1.5, 1.25]) for (const g of longer(S, area)) {
      const all = range(g.a + len / 2 + 0.03, g.b - len / 2 - 0.03, 0.15), mid = (g.a + g.b) / 2, us = all.sort((p, q) => (corner ? -1 : 1) * (Math.abs(p - mid) - Math.abs(q - mid)));
      for (const u of us) if (S.attempt(() => {
        const k = len > 1.85 ? 2 : 1, dw = len / k - 0.02; let dd = 0;
        if (!shopFree(S, S.rect(g, u - len / 2, u + len / 2, 0.03, 0.4 + aisle + 0.62))) return false;
        for (let i = 0; i < k; i++) { const p = S.onWall(area, g, u - len / 2 + (len * (i + 0.5)) / k, fixture(S, 'parts drawers', null, { w: dw, d: 0.38, h: Math.min(2, S.H - 0.4) }), { role: 'parts drawers', group: 'parts ' + area.id }); if (!p) return false; p.must = true; dd = S.deep(p.spec) + 0.02; }
        const sp = tillOf(S, area, len, 'parts counter'), v0 = dd + aisle, c = S.onWall(area, g, u, sp, { role: 'parts counter', off: v0 }); if (!c) return false; c.must = true;
        const v1 = v0 + S.deep(sp), side = [[u - len / 2 - 0.66, u - len / 2 - 0.02], [u + len / 2 + 0.02, u + len / 2 + 0.66]].map(([p, q]) => S.rect(g, p, q, v0 - 0.65, v1)).find((r) => S.clear(r)); if (!side || !S.clear(S.rect(g, u - len / 2, u + len / 2, v1, v1 + front))) return false;
        const strip = S.rect(g, u - len / 2, u + len / 2, dd, v0 - 0.02); S.aim('behind the parts counter', ...S.at(g, u, dd + aisle / 2), c, Math.min(0.35, aisle / 2 - 0.04)); S.aim('the parts counter', ...S.at(g, u, v1 + 0.45), c, 0.35);
        if (!passable(S)) return false;
        S.keep.push(side, strip, S.rect(g, u - len / 2, u + len / 2, v1, v1 + front)); S.plan.staff.push(S.rect(g, u - len / 2, u + len / 2, 0, v1));
        const rg = S.make('register', area), t = S.rnd() < 0.5 ? -1 : 1, r = S.put(area, rg, c.x + Math.cos(c.a) * len * 0.2 * t, c.y + Math.sin(c.a) * len * 0.2 * t, c.a + PI, sp.topH + 0.002, { role: 'register', on: c, sure: true }); if (r) r.must = true;
        return true;
      })) { wallsOf(S, area, shelf(S, 'gear wall', GOODS.boats)); return true; }
    }
    return false;
  });
  const foulWeather = antiqueFloor((S, area, layout) => {
    const boots = shelf(S, 'boot shelves', ['boots'], { h: Math.min(tallH(S), 1.8), max: 1.3 }), rain = clothesBays(S, ['rain']), jackets = /jackets/.test(layout), rail = single(S, area, rackOf(S, false, ['rain'])), rnd = single(S, area, rackOf(S, true, ['rain'])); let n = 0;
    const racks = () => { for (const g of [0.9, 0.7, 0.55]) if (!n) n += spread(S, area, rail, g, { max: 6 }); };
    if (!jackets) racks();
    let i = 0; wallsOf(S, area, (j, room) => (jackets && room > 1.0 && i++ % 3 !== 2 ? rain(j, room) : boots(j, room)) || boots(j, room), { deep: 0.66, what: 'the jackets' }); onWallKit(S, area, 'tall mirror', mirror(S), { front: 0.6 });
    if ((area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]) > 14) n += spread(S, area, rnd, 1.0, { max: 1 }); racks();
    if (!n) for (const w of [1.2, 1.0]) if (onWallKit(S, area, 'clothes rack', S.size(rackOf(S, false, ['rain'])()[0], { w }), { front: 0.55 })) { n++; break; }
    floorOf2(S, area, [rail]);
    return n;
  });
  const chartsBooks = antiqueFloor((S, area, layout) => {
    const mc = stocked(S.make('map cabinet', area), nth(S)); let p = null; const was = S.printLook; S.printLook = S.printLook || 'maps';
    if (/middle/.test(layout)) p = midst(S, area, { w: S.wide(mc), d: S.deep(mc), seats: 1, put: (x, y, t) => stood(S, area, mc, 'map cabinet', x, y, t) }, 0.8);
    if (!p) { p = onWallKit(S, area, 'map cabinet', mc, { front: 0.75 }) || onWallKit(S, area, 'map cabinet', mc, { front: 0.55 }); if (p && p.wallAt && p.z1 < 1.5) over1(S, area, p.wallAt, p.u, S.wide(mc), p.z1, 'prints'); }
    if (!p) p = atFloor(S, area, () => [mc, 'map cabinet'], [0.65, 0.5]);
    shopWalls(S, area, longer(S, area), { front: 0.7, h: tallH(S) }); for (const g of longer(S, area)) if (g.len > 1.2) over1(S, area, g, (g.a + g.b) / 2, Math.min(1.6, g.len - 0.2), 1.0, 'prints');
    S.printLook = was; floorOf2(S, area, [single(S, area, spinner(S))]); return !!p;
  });
  const motor = (S) => () => { const look = deal(S, 'motors', ['small', 'big', 'old', 'small', 'cart']); return [S.size(fixture(S, 'outboard motor', { look }, null, look + (nth(S) % 2)), { w: 0.68, d: 1.0 }), 'outboard motor']; };
  const boatOf = (S) => { const q = fixture(S, 'small boat', null, null, 'b' + nth(S)); return S.size(q, { w: 2.8 }); };
  const motorsBoats = antiqueFloor((S, area, layout) => {
    const m = { w: 0.74, d: 1.06, seats: 1, put: (x, y, t) => { const [q, r] = motor(S)(); return stood(S, area, q, r, x, y, t); } }, m2 = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]); let n = 0;
    const boat1 = (k) => { for (let i = 0; i < k; i++) { const sp = boatOf(S), b = single(S, area, () => [sp, 'small boat']); if (!spread(S, area, b, 0.95, { max: 1, turns: longways(area) })) break; } };
    if (/boat/.test(layout) && m2 > 11) boat1(1 + Math.floor(m2 / 30));
    for (const g of [0.75, 0.6, 0.45]) if (!n) n += spread(S, area, m, g, { max: 2 + Math.floor(m2 / 6) });
    if (m2 > 16 && !hasIn(S, area, 'small boat')) boat1(1);
    wallsOf(S, area, shelf(S, 'gear wall', GOODS.boats)); floorOf2(S, area, [m]);
    return n;
  });
  const paintWall = antiqueFloor((S, area, layout) => {
    wallsOf(S, area, shelf(S, 'paint shelves', ['paint'], { h: Math.min(tallH(S), 1.9) })); orTwin(S, area, 'paint shelves', ['paint']);
    if (/brushes/.test(layout)) atFloor(S, area, () => [fixture(S, 'gear shelves', { goods: 'tackle' }, { w: 0.8, h: 1.3, d: 0.36 }), 'gear shelves'], [0.8]);
    return true;
  });
  const fishing = antiqueFloor((S, area, layout) => {
    const l = R.OBJECTS['fishing rods'].from[S.region], wall = (S.rodWall = S.rodWall || S.pick(['wall', 'slant'])), free = (S.rodFree = S.rodFree || S.pick(['round', 'barrel'])), rods = bays((w) => [S.size(fixture(S, 'fishing rods', { look: wall }, null, wall), { w, d: wall === 'wall' ? 0.33 : 0.48 }), 'fishing rods'], 1.02, 1.7), tackle = shelf(S, 'gear wall', ['tackle'], { key: 'tackle' }), one = () => [S.size(fixture(S, 'fishing rods', { look: free }, null, free), { w: 0.66, d: 0.66 }), l && 'fishing rods'];
    let i = 0; wallsOf(S, area, (j, room) => (room > 1.1 && (/on the wall/.test(layout) ? i++ % 3 !== 2 : i++ % 2 === 0) ? rods(j, room) : tackle(j, room)), { deep: 0.56, what: 'the rods' });
    for (const g of [0.75, 0.6]) if (!hasIn(S, area, 'fishing rods') || /tackle/.test(layout)) if (atFloor(S, area, one, [g])) break;
    if (!hasIn(S, area, 'fishing rods')) onWallKit(S, area, 'fishing rods', one()[0], { front: 0.5 });
    floorOf2(S, area, [single(S, area, one)]);
    return true;
  });
  // what stands first inside the door
  const sellTables = antiqueFloor((S, area, layout) => {
    const kind = sells(S), role = 'display table', mk = kind === 'clothes' ? (w) => foldTable(S, w, role) : (w) => giftTable(S, null, w, role); let n = 0;
    const set = single(S, area, mk(1.45)), small1 = single(S, area, mk(1.0)), round = /round/.test(layout);
    if (round) { const p = central(S, area, { w: 1.24, d: 1.24, seats: 1, put: (x, y, t) => { const goods = kind === 'clothes' ? 'folded' : TABLED[kind] ? S.pick(TABLED[kind]) : 'gifts', q = fixture(S, 'gift table', kind === 'clothes' ? { goods: 'gifts', look: 'round' } : { goods, look: 'round' }, { w: 1.2 }, 'round'); return stood(S, area, S.size(q, { d: 1.2 }), role, x, y, t); } }, 1.0); if (p) n++; }
    n += spread(S, area, set, 1.05, { stag: /stag/.test(layout) }) || spread(S, area, small1, 0.85);
    if (!n && atFloor(S, area, mk(0.95), [0.7, 0.55])) n++;
    if (kind === 'clothes') { floorOf2(S, area, [single(S, area, figure(S))]); wallsOf(S, area, clothesBays(S), { deep: 0.66, what: 'the clothes' }); } else if (SOLD[kind]) { const [next, o] = SOLD[kind].usual(S); floorOf2(S, area, SOLD[kind].own(S, area)); wallsOf(S, area, next, o); } else { giftSets(S, area); wallsOf(S, area, shelf(S, 'gift shelves', GOODS.gifts)); }
    return n;
  });
  // its windows, dressed for the street
  const sellWindow = (S) => {
    S.windowed = true; if (sells(S) === 'barber' || STUDIO.has(sells(S)) || (SOLD[sells(S)] && !SOLD[sells(S)].show)) return; if (SOLD[sells(S)]) { const d = S.plan.doors[0]; S.keep.push([d.x - d.w / 2 - 0.1, 0, d.x + d.w / 2 + 0.1, 2.2]); } // (nothing right inside the door)
    const kind = sells(S), little = S.W * S.D < 34, show = { gifts: () => deal(S, 'window', [giftTable(S, null, 1.1), spinner(S), stepped(S), giftTable(S, null, 0.95)])(), art: () => deal(S, 'window', [easelOf(S), sized(S, plinth(S)), easelOf(S), sized(S, plinth(S))])(), clothes: () => ((S.figures = (S.figures || 0) + 1) % 4 ? figure(S)() : stand2(S)()), boats: () => deal(S, 'window', [() => [relic(S), 'nautical piece'], anchor(S), () => [antique(S, 'trunk'), 'antique case piece'], () => [relic(S), 'nautical piece']])() }[kind] || (() => deal(S, 'window', SOLD[kind].show(S))()), gap = { art: 0.45, clothes: 0.2, gifts: 0.3, boats: 0.3 }[kind] || SOLD[kind].gap;
    for (const w of S.plan.windows.filter((q) => q.wall === 'front')) {
      const a = S.plan.areas.filter((q) => !q.inset && !q.room && q.kind !== 'checkout' && q.rect[1] < 0.05 && Math.min(q.rect[2], w.b) - Math.max(q.rect[0], w.a) > 0.9).sort((p, q) => Math.min(q.rect[2], w.b) - Math.max(q.rect[0], w.a) - Math.min(p.rect[2], w.b) + Math.max(p.rect[0], w.a))[0]; if (!a) continue;
      const lo = Math.max(a.rect[0], w.a) + 0.05, hi = Math.min(a.rect[2], w.b) - 0.05, l = []; let left = hi - lo, miss = 0;
      while (left > 0.4 && miss < 8) { const [sp, role] = show(), wd = S.wide(sp); if (wd > left || S.deep(sp) > (little ? 0.72 : 0.9) || S.L.fp(sp).mx[2] > 2) { miss++; continue; } l.push([sp, role, wd]); left -= wd + gap; }
      const pad = l.length ? (left + gap) / l.length : 0; let x = lo + pad / 2;
      for (const [sp, role, wd] of l) { const f = S.L.fp(sp), p = S.attempt(() => { const q = S.put(a, sp, x - f.mn[0], 0.12 - f.mn[1], 0, 0, { role, atWindow: true }); return q && passable(S) && q; }); if (p) S.L.pieces.forEach((q) => { if (q.role === role && Math.abs(q.x - (x - f.mn[0])) < 0.001 && q.atWindow) q.shown = true; }); x += wd + gap + pad; }
    }
  };
  // the walls and floor no area took up, a rug or two, then the ways through all of it
  const sellRest = (S) => {
    const kind = sells(S), X = S.def.extras || {}, open = S.plan.areas.filter((a) => !a.inset && (!a.room || R.AREAS[a.kind].opening) && a.kind !== 'hall'); S.laid = S.laid || new Set(); S.lost = cutOff(S);
    const usual = { gifts: () => [shelf(S, 'gift shelves', GOODS.gifts), {}], clothes: () => [clothesBays(S), { deep: 0.66, what: 'the clothes' }], boats: () => [shelf(S, 'gear wall', GOODS.boats), {}] }[kind] || (() => SOLD[kind].usual(S));
    if (X['signature piece']) for (const a of open) if (a.kind !== 'checkout') signature(S, a);
    for (const a of open) if (kind === 'art') hangArt(S, a, longer(S, a).filter((g) => !S.L.pieces.some((p) => p.role === 'artwork' && p.area === a.id && over(p.rect, S.rect(g, g.a, g.b, 0, 0.1))))); else { const [next, o] = (S.bays || {})[a.id] || usual(); furnitureWalls(S, a, longer(S, a), Object.assign({ next, deep: 0.5, front: 0.7, hang: false, what: 'the shelves' }, o)); }
    if (kind === 'art') for (const a of S.plan.areas.filter((q) => q.kind === 'hall')) hangArt(S, a, S.walls(a).filter((g) => g.len > 1), { small: true });
    const gaps = kind === 'art' ? [1.7, 1.35] : [0.95, 0.85];
    for (const gap of gaps) for (const a of open) { if (a.room && kind !== 'art') continue; if (a.kind === 'checkout') { if ((kind === 'gifts' || (SOLD[kind] && kind !== 'jewels' && kind !== 'barber' && kind !== 'ink' && kind !== 'coin' && !STUDIO.has(kind) && (S.spins = S.spins != null ? S.spins : S.rnd() < 0.5))) && gap < 0.9) spread(S, a, single(S, a, spinner(S)), gap, { loose: true, max: 1 }); continue; } if (SOLD[kind] && /^children/.test(a.kind)) continue; const own = (S.sets2 || {})[a.id] || ({ gifts: () => giftSets(S, a), art: () => artFloor(S, a), clothes: () => floorOf2(S, a, [single(S, a, rackOf(S)), single(S, a, figure(S))]), boats: () => floorOf2(S, a, [twin(S, a, 'gear shelves', GOODS.boats, 0.9, 1.35)]) }[kind] || (() => floorOf2(S, a, SOLD[kind].own(S, a))))(); for (const s of own) spread(S, a, s, gap, { loose: true, max: a.room ? 1 : s.max || 12 }); }
    if (X.rug) for (const a of S.shuffle(open.filter((q) => q.kind !== 'checkout')).slice(0, 2)) { if (S.rnd() >= X.rug) continue; const b = within(a, 0.1); let on = false; for (const [w, d] of [[2.2, 1.5], [1.7, 1.1]]) for (const y of range(b[1] + d / 2, b[3] - d / 2, 0.3)) for (const x of range(b[0] + w / 2, b[2] - w / 2, 0.3)) if (!on) { const q = [x - w / 2 - 0.05, y - d / 2 - 0.05, x + w / 2 + 0.05, y + d / 2 + 0.05]; if (!S.clear(q) || S.L.pieces.some((p) => p.flat && over(p.rect, q, 0.2)) || (['cheese', 'barber', 'yarn', 'tea'].includes(kind) && over(q, [S.plan.doors[0].x - 1, 0, S.plan.doors[0].x + 1, 1.35]))) continue; on = !!S.put(a, S.make('rug', a, { kind: [w > 2 ? 'large' : 'medium'] }, { w, d }), x, y, 0, 0.002, { role: 'rug', sure: true }); } }
    if (X.screen && S.rnd() < X.screen) for (const a of open) if (oneGame.screen(S, a)) break;
    // (a print or two where a wall is left)
    if (SOLD[kind] && X['framed prints'] && S.rnd() < X['framed prints']) { let k = 0; for (const a of S.shuffle(open)) for (const g of longer(S, a)) for (const u of range(g.a + 0.7, g.b - 0.7, 0.4)) if (k < 2 && S.clear(S.rect(g, u - 0.6, u + 0.6, 0.03, 0.4)) && over1(S, a, g, u, 1.1, 1.0, 'prints')) k++; }
    S.ways = reroute(S) || [];
  };

  // ---- jewelers, candy and ice cream, flowers, toys ------------------------------------------------------------
  // the spot of an area a set stands at best, by score (the least first): o: gaps to try
  const placed = (S, area, set, gaps, score, most = Infinity) => { // (most: tries in earnest before it gives up)
    const b = within(area), l = [];
    for (const t of [0, PI / 2]) { const w = (t ? set.d : set.w) / 2, d = (t ? set.w : set.d) / 2; for (const x of range(b[0] + w, b[2] - w, 0.12)) for (const y of range(b[1] + d, b[3] - d, 0.12)) l.push([x, y, t, w, d, score(x, y, t, w, d)]); }
    l.sort((p, q) => p[5] - q[5]);
    for (const gap of gaps) for (const [x, y, t, w, d] of l) { if (!shopFree(S, [x - w, y - d, x + w, y + d], gap)) continue; if (--most < 0) return null; let p = null; if (S.attempt(() => (p = set.put(x, y, t)) && passable(S))) return { p, x, y, t }; }
    return null;
  };
  const byWall = (area) => (x, y, t, w, d) => Math.min(x - w - area.rect[0], y - d - area.rect[1], area.rect[2] - x - w, area.rect[3] - y - d), byStreet = (S, area) => { const W = S.plan.windows.filter((q) => q.wall === 'front'), D = S.plan.doors[0]; return (x, y, t, w, d) => y - d + Math.min(3, ...W.map((q) => Math.max(0, q.a - x, x - q.b))) + (Math.abs(x - D.x) < w + D.w / 2 + 0.35 && y - d < 3.2 ? 8 - 2 * (y - d) : 0) + Math.abs(x - (area.rect[0] + area.rect[2]) / 2) * 0.1; };
  // lengths to try, the longest its walls take first
  const lensOf = (S, area, lo, most) => { const l = Math.min(most, Math.max(lo, ...longer(S, area).map((g) => g.len - 0.06))); return range(0, l - lo, 0.35).map((v) => l - v); };
  // glass or a counter with whoever serves behind it: units side by side out from a wall, what is on that wall
  // behind them (o.behind, o.deep), a way in at one end; o.turn 1: its shut end brought round to the wall, 2: both
  const served = (S, area, o) => {
    const group = 'served ' + area.id, D = S.deep(o.mk(o.lo, 0)), half = Math.max(0.35, D / 2);
    for (const turn of o.turn ? [o.turn, 0] : [0]) for (const B of o.behind ? [o.deep, 0] : [0]) for (const [aisle, front] of o.aisles || [[0.95, 0.9], [0.8, 0.8], [0.7, 0.65]]) for (const len of o.lens) for (const g of o.walls || longer(S, area)) {
      if (g.len < len + 0.06 || (turn && len < turn * D + 0.8)) continue;
      const need = turn ? Math.max(aisle, o.lo + 0.05 + (turn > 1 ? 0.7 : -B)) : aisle, v0 = B + need, v1 = v0 + D, mid = (g.a + g.b) / 2, us = range(g.a + len / 2 + 0.03, g.b - len / 2 - 0.03, 0.15).sort((p, q) => o.by ? o.by(g, p) - o.by(g, q) : (o.end ? -1 : 1) * (Math.abs(p - mid) - Math.abs(q - mid)));
      for (const u of us) for (const gate of [1, -1]) {
        const u0 = u - len / 2, u1 = u + len / 2, way = S.rect(g, gate > 0 ? u1 + 0.02 : u0 - 0.7, gate > 0 ? u1 + 0.7 : u0 - 0.02, turn > 1 ? 0.05 : Math.max(0.05, v0 - 0.65), v1), fr = S.rect(g, u0, u1, v1, v1 + front);
        if (!shopFree(S, S.rect(g, u0, u1, 0.03, v1)) || !S.clear(way) || !S.clear(fr)) continue;
        if (turn && !S.clear(S.rect(g, gate > 0 ? u0 - 0.75 : u1 + 0.02, gate > 0 ? u0 - 0.02 : u1 + 0.75, 0.05, v1))) continue;
        let first = null;
        const ok = S.attempt(() => {
          if (B && !o.behind(g, u0 + (turn && gate > 0 ? D + 0.03 : 0), u1 - (turn && gate < 0 ? D + 0.03 : 0), group)) return false;
          const k = Math.ceil(len / (o.hi + 0.01)), w = len / k - 0.012; if (w < o.lo - 0.02) return false;
          for (let i = 0; i < k; i++) { const p = S.onWall(area, g, u0 + (len * (i + 0.5)) / k, o.mk(w, i), { role: o.obj, off: v0, group }); if (!p) return false; p.must = true; first = first || p; }
          for (const s of turn > 1 ? [-gate, gate] : turn ? [-gate] : []) {
            const from = s === gate ? B + 0.7 : 0.02, rw = Math.min(o.hi, v0 - 0.015 - from), face = g.ax ? [s, 0] : [0, s], p = stood(S, area, o.mk(rw, k + (s > 0)), o.obj, ...S.at(g, s > 0 ? u1 - D / 2 : u0 + D / 2, v0 - 0.012 - rw / 2), Math.atan2(face[0], -face[1]), { group }); if (!p) return false; p.must = true;
          }
          S.aim('behind the ' + o.obj, ...S.at(g, u, B + need / 2), first, Math.min(0.35, need / 2 - 0.05)); S.aim('the ' + o.obj, ...S.at(g, u, v1 + (o.out || 0) + 0.42), first, 0.35);
          if (o.more && !o.more({ g, u, u0, u1, v0, v1, group })) return false;
          if (!passable(S)) return false;
          S.keep.push(way, S.rect(g, u0, u1, B, v0 - 0.02)); if (!o.more) S.keep.push(fr); S.plan.staff.push(S.rect(g, u0, u1, 0, v1));
          return true;
        });
        if (ok) return { p: first, g, u, u0, u1, v0, v1, half };
      }
    }
    return null;
  };
  // things of one width along a wall from a to b, behind a counter: mk(w) each, all of them or none
  const alongWall = (S, area, mk, role, lo, hi) => (g, a, b, group) => { const L = b - a, k = Math.max(1, Math.ceil(L / hi)), w = L / k - 0.03; if (w < lo) return false; for (let i = 0; i < k; i++) { const p = S.onWall(area, g, a + (L * (i + 0.5)) / k, mk(w, i), { role, group }); if (!p) return false; p.must = true; } return true; };
  // a table or a desk, chairs drawn up along its front and its back: o.k of it end to end
  const satAt = (S, area, mk, role, ch, chairRole, front, back, o = {}) => {
    const k = o.k || 1, sp = mk(), w1 = S.wide(sp), w = w1 * k, d = S.deep(sp), c = S.L.fp(ch), cw = S.wide(ch), gap = o.gap != null ? o.gap : 0.07, out = gap + c.mx[1] - c.mn[1], lo = -d / 2 - (front ? out : 0), hi = d / 2 + (back ? out : 0), my = (lo + hi) / 2, W = Math.max(w, Math.max(front, back) * (cw + 0.06));
    return { w: W + 0.02, d: hi - lo + 0.02, seats: front + back, put: (x, y, t) => S.attempt(() => {
      const C = Math.cos(t), Q = Math.sin(t), at = (u, v) => [x + C * u - Q * (v - my), y + Q * u + C * (v - my)], group = `${role} ${area.id} ${setNo(S)}`, g = { group, atWindow: true, in: area.room ? area.rect : null }; let first = null;
      for (let i = 0; i < k; i++) { const p = stood(S, area, i ? mk() : sp, role, ...at((i - (k - 1) / 2) * (w1 + 0.004), 0), t, g); if (!p) return null; first = first || p; }
      for (const [n, s] of [[front, -1], [back, 1]]) for (let i = 0; i < n; i++) if (!S.put(area, ch, ...at((i - (n - 1) / 2) * Math.max(cw + 0.06, (W - 0.1) / n), s * (d / 2 + gap - c.mn[1])), s > 0 ? t : t + PI, 0, Object.assign({ role: chairRole }, g))) return null;
      first.set = true; return first;
    }) };
  };
  // (no more than n of it on floor that is left)
  const upTo = (n, set) => { let left = n; return Object.assign({}, set, { max: n, put: (...q) => { if (left <= 0) return null; const p = set.put(...q); if (p) left--; return p; } }); };
  const mixBays = (...l) => (i, room) => { for (let k = 0; k < l.length; k++) { const q = l[(i + k) % l.length](i, room); if (q) return q; } return null; };
  const m2Of = (area) => (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]);
  // (what an area is for, on a wall of it if its floor and its run of walls had no room)
  // (what belongs on a wall stands out on the floor by twos, back to back)
  const backs = (S, area, mk, role) => { const sp = mk(), wd = S.wide(sp), D = S.deep(sp); return { w: wd + 0.02, d: 2 * D + 0.03, seats: 2 * wd, put: (x, y, t) => { const group = `floor ${area.id} ${setNo(S)}`; let first = null; for (const s of [1, -1]) { const p = stood(S, area, mk(), role, x - Math.sin(t) * s * -(D / 2 + 0.004), y + Math.cos(t) * s * -(D / 2 + 0.004), t + (s > 0 ? 0 : PI), { group }); if (!p) return null; first = first || p; } first.set = true; return first; } }; };
  // (low ones, to be seen over)
  const NEWER = new Set(['cheese wall', 'pantry shelves', 'bread rack', 'grooming shelf', 'yarn wall', 'notions wall', 'tea wall', 'spice wall', 'teapot shelves', 'bread shelves', 'hardware wall', 'pipe shelves', 'houseware shelves', 'medicine shelves', 'remedy shelves', 'beauty shelves']);
  const surely = (S, area, obj, mk, ws, o = {}) => { for (const front of o.fronts || [0.75, 0.6, 0.5]) for (const w of ws) { if (hasIn(S, area, obj)) return true; const q = mk(w); if (q) onWallKit(S, area, obj, q, { front }); } if (!hasIn(S, area, obj) && R.OBJECTS[obj].anchor === 'wall') for (const g of [0.75, 0.6, 0.5]) for (const w of ws) if (!hasIn(S, area, obj)) midst(S, area, backs(S, area, () => { const q = mk(w); return NEWER.has(obj) ? S.size(q, { h: 1.35 }) : q; }, obj), g); if (!hasIn(S, area, obj)) for (const w of ws) if (!hasIn(S, area, obj)) atFloor(S, area, () => [mk(w), obj], [0.75, 0.6, 0.5]); return hasIn(S, area, obj); };

  // jewelers
  const JEWELS = ['jewelry', 'rings', 'jewelry', 'watches', 'rings'];
  const showcase = (S) => (w) => fixture(S, 'showcase', { goods: deal(S, 'under glass', JEWELS) }, { w, d: 0.56 });
  const caseH2 = (S) => Math.min(S.H - 0.35, 2.15);
  const wallCases = (S, goods = ['jewelry', 'silver', 'jewelry'], obj = 'wall showcase') => bays((w) => [fixture(S, obj, { goods: deal(S, 'in ' + obj, goods) }, { w, h: caseH2(S), d: 0.4 }), obj], 0.82, 1.6);
  // two cases back to back, looked into from both sides
  const caseTwin = (S, area, w = 1.7) => { const mk = showcase(S); return backs(S, area, () => mk(w), 'showcase'); };
  const silverTable = (S, area, w = 1.1) => single(S, area, giftTable(S, ['silver'], w));
  // cases all round whoever sells, open at one end
  const caseIsland = (S, area, L) => {
    const mk = showcase(S), D = S.deep(mk(1.2)), A = 1.03, W = 2 * D + A, k = Math.ceil(L / 2.0), w = L / k - 0.012;
    return { w: L + 0.02, d: W + 0.02, seats: L, put: (x, y, t) => S.attempt(() => {
      const c = Math.cos(t), s = Math.sin(t), at = (u, v) => [x + c * u - s * v, y + s * u + c * v], group = `island ${area.id} ${setNo(S)}`, e = S.rnd() < 0.5 ? -1 : 1; let first = null;
      for (const f of [-1, 1]) for (let i = 0; i < k; i++) { const p = stood(S, area, mk(w), 'showcase', ...at(-L / 2 + (L * (i + 0.5)) / k, f * (A / 2 + D / 2)), t + (f > 0 ? PI : 0), { group }); if (!p) return null; p.must = true; first = first || p; }
      const p = stood(S, area, mk(A - 0.02), 'showcase', ...at(e * (L / 2 - D / 2), 0), t + (e * PI) / 2, { group }); if (!p) return null; p.must = true;
      const in1 = at(-e * 0.3, 0); S.aim('behind the showcase', ...in1, first, 0.3); for (const f of [-1, 1]) S.aim('the showcase', ...at(0, f * (W / 2 + 0.4)), first, 0.35);
      const q = [at(-e * (L / 2 + 0.6), -A / 2), at(e * (L / 2 - D - 0.02), A / 2)], r = [Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])]; if (!S.clear(r, group)) return null; S.keep.push(r); S.plan.staff.push(r);
      return first;
    }) };
  };
  const showcases = antiqueFloor((S, area, layout) => {
    const mk = showcase(S), most = 2 + (S.W * S.D) / 28; let got = null;
    if (/island/.test(layout)) for (const L of [3.6, 3.0, 2.5, 2.1]) if (!got && L < most + 1) got = central(S, area, caseIsland(S, area, L), 0.85);
    const behind = alongWall(S, area, (w) => fixture(S, 'wall showcase', { goods: deal(S, 'in wall showcase', ['jewelry', 'silver', 'jewelry']) }, { w, h: caseH2(S), d: 0.36 }), 'wall showcase', 0.8, 1.6), run = (turn, len) => served(S, area, { obj: 'showcase', mk, lo: 1.0, hi: 2.0, lens: lensOf(S, area, 1.0, len), turn, behind, deep: 0.42 });
    if (!got) got = run(/horseshoe/.test(layout) ? 2 : 0, Math.min(most, 6));
    if (got && m2Of(area) > 26) run(0, 3);
    wallsOf(S, area, wallCases(S), { what: 'the cases' });
    const two = caseTwin(S, area), one = single(S, area, () => [mk(1.3), 'showcase']); floorOf2(S, area, [upTo(1 + Math.floor(m2Of(area) / 20), silverTable(S, area, 1.2)), upTo(1, one)]);
    if (got && m2Of(area) > 14) spread(S, area, two, 1.1, { max: 1 + Math.floor(m2Of(area) / 16), turns: longways(area) });
    return got || surely(S, area, 'showcase', mk, [1.5, 1.2, 1.0]);
  });
  const ringSet = (S, area, clients) => { const cl = S.make('client chair', null); let sp = fixture(S, 'ring desk', null, null); if (clients < 2) sp = S.size(sp, { w: 1.1 }); return satAt(S, area, () => sp, 'ring desk', cl, 'client chair', clients, 1); };
  const ringDesk = (S, area, score, gaps = [0.8, 0.6, 0.45]) => { for (const n of [2, 1]) { const r = score ? placed(S, area, ringSet(S, area, n), gaps, score) : midst(S, area, ringSet(S, area, n), gaps[0]) || midst(S, area, ringSet(S, area, n), gaps[1]); if (r) return r.p || r; } return null; };
  const ringCorner = antiqueFloor((S, area, layout) => {
    const p = ringDesk(S, area, /window/.test(layout) ? byStreet(S, area) : byWall(area)); if (!p) return false;
    if (Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.4 && S.rnd() < 0.7) under(S, area, p.x, p.y, Math.abs(Math.sin(p.a)) > 0.5 ? PI / 2 : 0, 2.4, 1.8);
    wallsOf(S, area, wallCases(S, ['jewelry']), { what: 'the cases', front: 0.65 }); floorOf2(S, area, []); return true;
  });
  const watches = antiqueFloor((S, area, layout) => {
    const mk = showcase(S), table = () => { for (const w of [1.4, 1.1]) for (const g of [0.85, 0.65]) if (!hasIn(S, area, 'showcase')) midst(S, area, single(S, area, () => [Object.assign({}, mk(w), { goods: 'watches' }), 'showcase']), g); };
    const walls = () => wallsOf(S, area, wallCases(S, ['watches'], 'watch case'), { what: 'the watches' });
    walls(); if (/before/.test(layout)) table();
    floorOf2(S, area, [silverTable(S, area, 0.95)]);
    return surely(S, area, 'watch case', (w) => fixture(S, 'watch case', null, { w, h: caseH2(S), d: 0.38 }), [1.2, 0.85]);
  });
  const silverGifts = antiqueFloor((S, area, layout) => {
    const t = silverTable(S, area, 1.2); wallsOf(S, area, shelf(S, 'silver shelves', ['silver'])); floorOf2(S, area, [t, silverTable(S, area, 0.95)]);
    if (/table/.test(layout)) spread(S, area, t, 0.9, { max: 2 });
    orTwin(S, area, 'silver shelves', ['silver']); return surely(S, area, 'silver shelves', (w) => fixture(S, 'silver shelves', null, { w, h: tallH(S), d: 0.38 }), [1.2, 0.8]);
  });
  const kits = (S, area, obj, mk, ws, front, must) => { for (const f of [].concat(front)) { const p = kit(S, area, longer(S, area), obj, ws.map(mk), { front: f, must }); if (p) return p; } return null; };
  const safe1 = (S, area, must) => kits(S, area, 'jewelry safe', (w) => fixture(S, 'jewelry safe', null, { w }), [0.9, 0.75, 0.66], [0.8, 0.6, 0.5], must);
  const goldsmith = shopRoom("goldsmith's bench", (S, area) => { if (/two/.test(area.layout) && m2Of(area) > 6) kits(S, area, "goldsmith's bench", (w) => fixture(S, "goldsmith's bench", null, { w }), [1.5, 1.25], 0.8); if (!S.plan.areas.some((a) => a.kind === 'vault')) safe1(S, area); kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [0.9, 0.7], 0.6); });
  const vault = (S, area) => { area.layout = V.layoutsOf(S, area)[0]; const p = safe1(S, area, true); if (!p) return false; S.keep.push(p.front); if (/facing/.test(area.layout) || m2Of(area) > 4) safe1(S, area); kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.2, 0.9, 0.7], [0.65, 0.5]); return true; };
  const consulting = antiqueFloor((S, area, layout) => {
    const p = ringDesk(S, area, /wall/.test(layout) ? byWall(area) : null) || ringDesk(S, area, byWall(area), [0.5, 0.35, 0.2]); if (!p) return false;
    under(S, area, p.x, p.y, Math.abs(Math.sin(p.a)) > 0.5 ? PI / 2 : 0, 2.6, 1.9);
    wallsOf(S, area, wallCases(S, ['jewelry', 'silver']), { what: 'the cases', front: 0.6 });
    if (S.rnd() < 0.5) onWallKit(S, area, 'club chair', S.make('club chair', area), { front: 0.45 }); return true;
  });

  // candy and ice cream
  const jars = (S, o) => shelf(S, 'candy jars', ['jars', 'sweets', 'jars'], o);
  const binsOf = (S) => (w) => fixture(S, 'candy bins', null, { w, h: Math.min(S.H - 0.4, 2.0), d: 0.45 });
  const candyBays = (S) => bays((w) => [binsOf(S)(w), 'candy bins'], 0.85, 1.8);
  const candyTable = (S, area, w = 1.3) => single(S, area, () => [fixture(S, 'candy table', { goods: deal(S, 'candy tables', ['sweets', 'jars', 'sweets']) }, { w, d: 0.76 }), 'candy table']);
  const barrel = (S, area) => single(S, area, () => [S.size(fixture(S, 'candy barrel', { goods: 'candy' }), { w: 0.6 }), 'candy barrel']);
  // the flavors over whoever serves, on the wall behind
  const flavors = (S, area, g, u0, u1, role = 'flavor board') => {
    const one = S.make('flavor board', area, { mount: ['wall'] }, { size: 43 }), row = S.make('flavor board', area, { mount: ['row'] }); let n = 0;
    for (const sp of [row, one]) { const f = S.L.fp(sp), h = f.mx[2] - f.mn[2], w = S.wide(sp), z = Math.min(S.H - 0.1 - h, 2.12) - f.mn[2], k = Math.min(4, Math.floor((u1 - u0 + 0.1) / (w + 0.14))); if (n || w > u1 - u0) continue; for (let i = 0; i < k; i++) if (S.onWall(area, g, (u0 + u1) / 2 + (i - (k - 1) / 2) * (w + 0.14), sp, { role, z, off: 0, hung: true, free: true })) n++; }
    return n;
  };
  const iceCream = antiqueFloor((S, area, layout) => {
    const X = S.def.extras || {}, mk = (w) => fixture(S, 'dipping cabinet', null, { w, d: 0.86 }), back = longer(S, area).sort((a, b) => (b.side === 's') - (a.side === 's') || b.len - a.len), soft = S.rnd() < (X['soft serve'] || 0);
    // (on the wall behind: the sink for the scoops, the soft serve where it has one, a worktop)
    const behind = (g, a, b, group) => { let u = a + 0.02; const l = []; if (b - a > 2.6) l.push([S.make('hand sink', area), 'hand sink']); if (soft && b - a > 1.9) l.push([S.make('soft serve', area), 'soft serve']); const left = b - u - l.reduce((s, q) => s + S.wide(q[0]) + 0.05, 0), w = [2.4, 1.8, 1.5, 1.2, 0.9, 0.76].find((v) => v <= left); if (w) l.push([S.make('worktable', area, { splash: ['splash'] }, { w, d: 0.61 }), 'worktable']); for (const [sp, role] of l) { const wd = S.wide(sp); if (S.deep(sp) > 0.8 || !S.onWall(area, g, u + wd / 2, sp, { role, group })) return false; u += wd + 0.05; } return l.length > 0; };
    const r = served(S, area, { obj: 'dipping cabinet', mk, lo: 1.3, hi: 2.6, lens: lensOf(S, area, 1.3, Math.min(5.4, 1.9 + (S.W * S.D) / 45)), turn: /corner/.test(layout) ? 1 : 0, walls: /back/.test(layout) ? back : null, behind, deep: soft ? 0.82 : 0.66 });
    if (r) flavors(S, area, r.g, r.u0, r.u1);
    wallsOf(S, area, jars(S)); floorOf2(S, area, [upTo(3, candyTable(S, area)), upTo(2, barrel(S, area))]);
    return !!r;
  });
  const candyWall = antiqueFloor((S, area, layout) => {
    const mk = binsOf(S); wallsOf(S, area, /jars/.test(layout) ? mixBays(candyBays(S), jars(S)) : candyBays(S), { deep: 0.56, what: 'the candy' });
    surely(S, area, 'candy bins', mk, [1.4, 1.0, 0.8]);
    const t = candyTable(S, area), b = barrel(S, area); floorOf2(S, area, [t, upTo(1, b)]); if (m2Of(area) > 14) spread(S, area, t, 1.0, { turns: longways(area) });
    spread(S, area, b, 0.85, { max: 2, loose: true }); return hasIn(S, area, 'candy bins');
  });
  const candyTables = antiqueFloor((S, area, layout) => {
    const t = candyTable(S, area), small1 = candyTable(S, area, 1.0), b = barrel(S, area); let n = 0;
    if (/barrels/.test(layout) && midst(S, area, t, 1.0)) { n++; spread(S, area, b, 0.8, { max: 4 + Math.floor(m2Of(area) / 10) }); }
    n += spread(S, area, t, 1.0, { stag: /little/.test(layout), turns: longways(area), max: /barrels/.test(layout) ? 2 : 99 }) || spread(S, area, small1, 0.8, { max: 3 });
    wallsOf(S, area, jars(S)); floorOf2(S, area, [small1, upTo(2, b)]);
    return n || surely(S, area, 'candy table', (w) => fixture(S, 'candy table', null, { w, d: 0.72 }), [1.1, 0.92]);
  });
  const chocolates = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'chocolate case', { goods: deal(S, 'chocolates', ['chocolate', 'chocolate', 'fudge']) }, { w, d: 0.58 }), walls = /facing/.test(layout) ? longer(S, area).sort((a, b) => (b.side === 's') - (a.side === 's') || b.len - a.len) : null;
    const r = served(S, area, { obj: 'chocolate case', mk, lo: 1.0, hi: 2.0, lens: lensOf(S, area, 1.0, Math.min(4, 1.5 + (S.W * S.D) / 60)), walls, behind: alongWall(S, area, (w) => fixture(S, 'candy jars', { goods: deal(S, 'by the chocolate', ['jars', 'sweets']) }, { w, h: tallH(S), d: 0.36 }), 'candy jars', 0.75, 1.6), deep: 0.42 });
    wallsOf(S, area, jars(S)); floorOf2(S, area, [upTo(2, candyTable(S, area, 1.1)), upTo(2, barrel(S, area))]); return r || surely(S, area, 'chocolate case', mk, [1.5, 1.2, 1.0]);
  });
  const fudge = shopRoom('fudge table', (S, area) => { if (S.rnd() < 0.6 && !S.plan.areas.some((a) => a.kind === 'taffy window')) kits(S, area, 'taffy puller', (w) => fixture(S, 'taffy puller', null, { w }), [0.9, 0.75], 0.7); kits(S, area, 'worktable', (w) => S.make('worktable', area, null, { w }), [1.5, 1.2, 0.9], 0.65); kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [0.9, 0.7], 0.6); }, (S, area) => kits(S, area, 'candy kettle', (w) => fixture(S, 'candy kettle', null, { w }), [1.0, 0.85, 0.76], [0.85, 0.7, 0.55], true) && (kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], 0.5), true));
  const taffy = antiqueFloor((S, area, layout) => {
    const pull = single(S, area, () => [S.size(fixture(S, 'taffy puller'), { w: 0.95 }), 'taffy puller']), r = placed(S, area, pull, [0.7, 0.55, 0.4], byStreet(S, area));
    if (/table/.test(layout)) spread(S, area, candyTable(S, area, 1.0), 0.85, { max: 1 });
    wallsOf(S, area, jars(S)); floorOf2(S, area, [upTo(2, candyTable(S, area, 1.1)), upTo(2, barrel(S, area))]); return r || surely(S, area, 'taffy puller', (w) => fixture(S, 'taffy puller', null, { w }), [0.9, 0.75]);
  });
  const iceTables = antiqueFloor((S, area, layout) => {
    const sets = setsFor(S, area, false), by = (k) => sets.find((s) => s.name === k), two = by('two') || sets[0], round = S.rnd() < 0.6 ? by('round four') : by('four'), of = (s) => ({ w: s.w, d: s.d, seats: s.seats, put: (x, y, t) => s.put(x, y, t) }); let n = 0;
    if (/along/.test(layout)) for (const s of [round, two]) for (let i = 0; i < 12; i++) { if (!placed(S, area, of(s), [0.75], byWall(area))) break; n++; }
    n += spread(S, area, of(S.rnd() < 0.7 ? round : two), 0.75, { stag: S.rnd() < 0.3 }); n += spread(S, area, of(two), 0.7, { loose: true });
    if (!n) for (const g of [0.5, 0.35]) if (!n && placed(S, area, of(two), [g], byWall(area))) n++;
    floorOf2(S, area, []); (S.bays = S.bays || {})[area.id] = [jars(S), {}]; return n > 0;
  });
  const sodaFountain = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'soda fountain', null, { w, d: 0.66 }), st = S.make('bar stool', area), sw = S.wide(st), f = S.L.fp(st);
    const stools = ({ g, u0, u1, v1, group }) => { const L = u1 - u0, n = Math.max(1, Math.floor(L / Math.max(0.62, sw + 0.16))); for (let i = 0; i < n; i++) { const p = S.put(area, st, ...S.at(g, u0 + (L * (i + 0.5)) / n, v1 + 0.06 - f.mn[1]), g.ang + 0, 0, { role: 'bar stool', group }); if (!p) return false; } const r = S.rect(g, u0, u1, v1 + 0.06 + S.deep(st), v1 + 0.06 + S.deep(st) + 0.6); if (!S.clear(r)) return false; S.keep.push(r); return true; };
    const r = served(S, area, { obj: 'soda fountain', mk, lo: 1.6, hi: 3.1, lens: lensOf(S, area, 1.6, 5), turn: /L$/.test(layout) ? 1 : 0, more: stools, out: 0.06 + S.deep(st), behind: alongWall(S, area, (w) => fixture(S, 'candy jars', { goods: 'jars' }, { w, h: tallH(S), d: 0.36 }), 'candy jars', 0.75, 1.6), deep: 0.42 });
    wallsOf(S, area, jars(S)); floorOf2(S, area, [upTo(2, candyTable(S, area, 1.1)), upTo(2, barrel(S, area))]); return !!r;
  });

  // florists
  const flowerStand = (S, area, w = 1.3) => single(S, area, () => [fixture(S, 'flower stand', null, { w, d: 0.8 }), 'flower stand']);
  const buckets = (S) => (w) => fixture(S, 'flower buckets', null, { w, d: 0.52 });
  const bucketBays = (S) => bays((w) => [buckets(S)(w), 'flower buckets'], 0.85, 1.9);
  const bouquets = (S, area, w = 1.2) => single(S, area, () => [fixture(S, 'bouquet table', { goods: 'bouquets' }, { w, d: 0.74 }), 'bouquet table']);
  const plants = (S, area, w = 1.15) => single(S, area, () => [fixture(S, 'plant stand', null, { w, d: 0.68 }), 'plant stand']);
  const cutFlowers = antiqueFloor((S, area, layout) => {
    const a = flowerStand(S, area), b = flowerStand(S, area, 1.0), t = bouquets(S, area), walls = () => wallsOf(S, area, bucketBays(S), { deep: 0.62, what: 'the flowers' }), big = Math.floor(m2Of(area) / 9); let n = 0;
    if (/round/.test(layout)) walls();
    if (/table/.test(layout)) { midst(S, area, t, 1.0); if (big > 3) spread(S, area, t, 2.4, { max: Math.floor(big / 2) }); }
    n += spread(S, area, a, 1.0, { stag: S.rnd() < 0.4, max: 3 + Math.floor(m2Of(area) / 11) }) || spread(S, area, b, 0.8);
    walls(); floorOf2(S, area, [upTo(2, t), upTo(2, plants(S, area)), upTo(2, b)]);
    return n || surely(S, area, 'flower stand', (w) => fixture(S, 'flower stand', null, { w, d: 0.73 }), [1.2, 1.0]);
  });
  const coolers = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'flower cooler', null, { w, d: 0.76, h: Math.min(2.15, S.H - 0.2) }), W = longer(S, area), back = /back/.test(layout) ? W.slice().sort((a, b) => (b.side === 's') - (a.side === 's') || b.len - a.len) : W, most = Math.max(1.2, Math.min(8, 1.2 + (S.W * S.D) / 26)); let n = 0;
    for (const front of [0.8, 0.65]) for (const g of back) for (const [a, b] of n ? [] : stretches(S, g, 0.82, front)) { if (n || b - a < 1.2) continue; const L = Math.min(most, b - a), s = /corner/.test(layout) ? (a - g.a < g.b - b ? a : b - L) : (a + b - L) / 2; n = lineUp(S, area, g, s, s + L, bays((w) => [mk(w), 'flower cooler'], 1.13, 2.4), { deep: 0.86, hang: false, what: 'the cooler' }); }
    for (const p of S.L.pieces) if (p.area === area.id && p.role === 'flower cooler') p.must = true;
    wallsOf(S, area, bucketBays(S), { deep: 0.62, what: 'the flowers' }); floorOf2(S, area, [flowerStand(S, area, 1.0)]);
    return n || surely(S, area, 'flower cooler', mk, [1.6, 1.3, 1.12]);
  });
  const potted = antiqueFloor((S, area, layout) => {
    const p = plants(S, area), small1 = plants(S, area, 0.92), bench = bays((w) => [fixture(S, 'potting bench', null, { w, h: Math.min(S.H - 0.5, 1.95) }), 'potting bench'], 0.95, 1.8), walls = () => wallsOf(S, area, bench, { deep: 0.62, what: 'the plants' }); let n = 0;
    if (/benches/.test(layout)) walls();
    if (/window/.test(layout)) for (let i = 0; i < 2; i++) if (placed(S, area, p, [0.8], byStreet(S, area))) n++;
    n += spread(S, area, p, /jungle/.test(layout) ? 0.78 : 0.95, { stag: /jungle/.test(layout) }); walls(); if (!n) n += spread(S, area, small1, 0.7, { max: 2 });
    floorOf2(S, area, [small1]); return n || surely(S, area, 'plant stand', (w) => fixture(S, 'plant stand', null, { w, d: 0.62 }), [1.0, 0.92]);
  });
  const vases = antiqueFloor((S, area, layout) => {
    const t = single(S, area, giftTable(S, ['vases'], 1.15)), sh = () => wallsOf(S, area, shelf(S, 'vase shelves', ['vases']));
    if (/table/.test(layout)) { if (!S.attempt(() => { sh(); return hasIn(S, area, 'vase shelves') && midst(S, area, t, 0.8); })) sh(); } else sh();
    floorOf2(S, area, [t]); orTwin(S, area, 'vase shelves', ['vases']); return surely(S, area, 'vase shelves', (w) => fixture(S, 'vase shelves', null, { w, h: tallH(S), d: 0.38 }), [1.2, 0.8]);
  });
  const dried = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'dried flower rack', null, { w, h: Math.min(2.1, S.H - 0.4), d: 0.4 }); wallsOf(S, area, bays((w) => [mk(w), 'dried flower rack'], 0.82, 1.6), { what: 'the dried flowers' });
    const t = bouquets(S, area, 1.1); if (/table/.test(layout)) spread(S, area, t, 0.8, { max: 1 }); floorOf2(S, area, [t]); return surely(S, area, 'dried flower rack', mk, [1.2, 0.8]);
  });
  const ribbons = (S) => (w) => fixture(S, 'ribbon rack', { goods: 'wrap' }, { w, h: Math.min(2, S.H - 0.4), d: 0.36 });
  const designBar = antiqueFloor((S, area, layout) => {
    let r = null; if (/facing/.test(layout)) r = served(S, area, { obj: 'design bench', mk: (w) => fixture(S, 'design bench', null, { w }), lo: 1.25, hi: 2.0, lens: lensOf(S, area, 1.25, 2.6), behind: alongWall(S, area, ribbons(S), 'ribbon rack', 0.75, 1.5), deep: 0.42 });
    if (!r) r = workAt(S, area, 'design bench', null, [1.8, 1.5, 1.25], false) || atFloor(S, area, () => [fixture(S, 'design bench', null, { w: 1.25 }), 'design bench']);
    wallsOf(S, area, bucketBays(S), { deep: 0.62, what: 'the flowers' }); floorOf2(S, area, [flowerStand(S, area, 1.0)]); return !!r;
  });
  const flowerWork = shopRoom('design bench', (S, area) => { if (/benches/.test(area.layout) && m2Of(area) > 9) kits(S, area, 'design bench', (w) => fixture(S, 'design bench', null, { w }), [1.7, 1.3], 0.8); kits(S, area, 'worktable', (w) => S.make('worktable', area, null, { w }), [1.5, 1.2, 0.9], 0.65); for (let i = 0; i < 1 + m2Of(area) / 12; i++) kits(S, area, 'flower buckets', buckets(S), [1.6, 1.2, 0.9], 0.6); }, (S, area) => kits(S, area, 'ribbon rack', ribbons(S), [1.3, 1.0, 0.75], [0.7, 0.55, 0.45], true) && (kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], 0.5), true));
  const wedding = antiqueFloor((S, area, layout) => {
    const set = parlorSet(S, area), cl = clubs(S, area), two = /sofa/.test(layout) ? [set, cl] : [cl, set]; let r = null;
    for (const s of two) for (const g of [0.75, 0.55, 0.4]) if (!r) r = central(S, area, s, g);
    if (r) under(S, area, r.x, r.y, r.t ? PI / 2 : 0, 2.7, 1.9);
    wallsOf(S, area, mixBays(bucketBays(S), shelf(S, 'vase shelves', ['vases'])), { deep: 0.62, what: 'the flowers' }); floorOf2(S, area, [bouquets(S, area, 1.0)]);
    if (!r) { const tb = S.make('low table', area); atFloor(S, area, () => [tb, 'low table'], [0.6, 0.4]); } return hasIn(S, area, 'low table');
  });

  // toys
  const PLAY = ['playthings', 'toys', 'games', 'playthings', 'crafts', 'playthings'];
  const toyShelf = (S, goods = PLAY, o = {}) => shelf(S, 'toy shelves', goods, Object.assign({ h: Math.min(tallH(S), 2.05) }, o));
  const toyBin = (S, area) => single(S, area, () => { const g = deal(S, 'bins', ['balls', 'bears']); return [S.size(fixture(S, 'toy bin', { goods: g }), { w: 0.62 }), 'toy bin']; });
  const lowTwin = (S, area, w, h) => twin(S, area, 'toy gondola', ['playthings', 'games', 'toys', 'playthings', 'crafts', 'plush'], w, h);
  const bigToy = (S, area, obj, look) => single(S, area, () => { const k = look || deal(S, obj, R.OBJECTS[obj].from[S.region].fix.look); return [S.make(obj, null, { look: [k] }, null, k), obj]; });
  const toyAisles = antiqueFloor((S, area, layout) => {
    const big = longways(area)[0] ? 'cases running back' : 'cases across', other = big === 'cases across' ? 'cases running back' : 'cases across', h = (S.islandH = S.islandH || 1.25 + 0.05 * Math.floor(S.rnd() * 4));
    wallsOf(S, area, toyShelf(S)); let n = 0; const low = shelf(S, 'toy gondola', ['playthings', 'games', 'toys', 'playthings', 'crafts', 'plush'], { h, d: 0.38, max: 1.35 }), tw = lowTwin(S, area, 1.3, h), sm = lowTwin(S, area, 0.9, h); floorOf2(S, area, [tw, sm]);
    if (/groups/.test(layout)) n += spread(S, area, tw, 1.05, { stag: true }); else n += backToBack(S, area, /across/.test(layout) ? other : big, low, 0.86, { what: 'an aisle' });
    if (!n) n += spread(S, area, tw, 0.95) || spread(S, area, sm, 0.8);
    orTwin(S, area, 'toy gondola', PLAY); surely(S, area, 'toy shelves', (w) => fixture(S, 'toy shelves', { goods: 'playthings' }, { w, h: tallH(S), d: 0.38 }), [1.3, 1.0, 0.75]); surely(S, area, 'toy gondola', (w) => fixture(S, 'toy gondola', null, { w, h }), [1.2, 0.9, 0.75]);
    spread(S, area, toyBin(S, area), 0.85, { max: 1 + Math.floor(m2Of(area) / 30), loose: true }); return true;
  });
  const trains = (S, area, ws = [1.8, 1.5, 1.25]) => { for (const g of [0.85, 0.65, 0.5]) for (const w of ws) { const p = midst(S, area, single(S, area, () => [fixture(S, 'train table', null, { w, d: Math.min(1.1, w * 0.7) }), 'train table']), g); if (p) return p; } return null; };
  const playCorner = antiqueFloor((S, area, layout) => {
    let p = null; const castle = /castle/.test(layout), wide = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.3;
    if (castle) { const c = placed(S, area, bigToy(S, area, 'toy castle'), [0.7], (x, y, t, w, d) => byWall(area)(x, y, t, w, d)); p = placed(S, area, single(S, area, () => [fixture(S, 'train table', null, { w: 1.25, d: 0.88 }), 'train table']), [0.75, 0.6, 0.45], byWall(area)); if (!p && c) { const i = S.L.pieces.indexOf(c.p); if (i >= 0) S.L.pieces.splice(i, 1); S.plan.targets = S.plan.targets.filter((q) => q.of !== c.p); } }
    p = p || trains(S, area); if (wide) kidRug(S, area, castle || !p ? null : p);
    spread(S, area, bigToy(S, area, 'rocking horse'), 0.7, { max: 1 + Math.floor(m2Of(area) / 10), loose: true }); if (m2Of(area) > 12) spread(S, area, blocks(S, area, 1.0), 0.75, { max: 1 });
    wallsOf(S, area, toyShelf(S, PLAY, { h: 1.35 }), { front: 0.65 }); floorOf2(S, area, [upTo(1, toyBin(S, area)), upTo(1, bigToy(S, area, 'rocking horse'))]); return p || surely(S, area, 'train table', (w) => fixture(S, 'train table', null, { w, d: 0.86 }), [1.5, 1.25]);
  });
  const blocks = (S, area, w = 1.2, obj = 'block table') => single(S, area, () => [S.size(fixture(S, obj), { w, d: 0.8 }), obj]);
  const gamesPuzzles = antiqueFloor((S, area, layout) => {
    const t = single(S, area, giftTable(S, ['games'], 1.1)); wallsOf(S, area, shelf(S, 'game shelves', ['games'])); if (/try/.test(layout)) spread(S, area, t, 0.85, { max: 1 + Math.floor(m2Of(area) / 14) }); floorOf2(S, area, [t]);
    orTwin(S, area, 'game shelves', ['games']); return surely(S, area, 'game shelves', (w) => fixture(S, 'game shelves', null, { w, h: tallH(S), d: 0.38 }), [1.2, 0.8]);
  });
  const dollHouse = (S, area) => single(S, area, () => [fixture(S, 'doll house'), 'doll house']);
  const dollsBears = antiqueFloor((S, area, layout) => {
    const d = upTo(1, dollHouse(S, area)), h = bigToy(S, area, 'rocking horse', 'horse'), sh = () => wallsOf(S, area, shelf(S, 'plush shelves', ['plush']));
    if (/doll/.test(layout)) { if (!S.attempt(() => { sh(); return hasIn(S, area, 'plush shelves') && midst(S, area, d, 0.75); })) { sh(); midst(S, area, d, 0.6); } } else sh();
    orTwin(S, area, 'plush shelves', ['plush']); floorOf2(S, area, [d, upTo(1, h), upTo(1, toyBin(S, area)), lowTwin(S, area, 1.2, 1.3)]); return surely(S, area, 'plush shelves', (w) => fixture(S, 'plush shelves', null, { w, h: tallH(S), d: 0.4 }), [1.2, 0.8]);
  });
  const tableOf2 = (obj, goods) => antiqueFloor((S, area, layout) => {
    const mk = (w) => S.size(fixture(S, obj), { w, d: 0.8 }), sh = () => wallsOf(S, area, toyShelf(S, goods)); let p = null; if (/shelves/.test(layout)) sh();
    for (const g of [0.85, 0.65, 0.5]) for (const w of [1.4, 1.1, 0.9]) if (!p) { const s = single(S, area, () => [mk(w), obj]); p = /by the wall/.test(layout) ? placed(S, area, s, [g], byWall(area)) : midst(S, area, s, g); }
    if (p && m2Of(area) > 13) spread(S, area, blocks(S, area, 1.1, obj), 0.9, { max: 1 + Math.floor(m2Of(area) / 18) }); sh(); floorOf2(S, area, [lowTwin(S, area, 1.2, 1.3), upTo(1, toyBin(S, area))]); return p || surely(S, area, obj, mk, [1.2, 0.9]);
  });
  const blockFloor = tableOf2('block table', ['playthings', 'toys', 'playthings']), craftFloor = tableOf2('craft table', ['crafts', 'crafts', 'games']);
  const models = (S) => (w) => fixture(S, 'model case', null, { w, h: caseH2(S), d: 0.42 });
  const modelTrains = antiqueFloor((S, area, layout) => {
    const walls = () => wallsOf(S, area, bays((w) => [models(S)(w), 'model case'], 0.82, 1.6), { what: 'the models' }); if (/running/.test(layout)) { if (!S.attempt(() => { walls(); return hasIn(S, area, 'model case') && trains(S, area); })) walls(); } else walls();
    floorOf2(S, area, [single(S, area, giftTable(S, ['models'], 1.0))]); return surely(S, area, 'model case', models(S), [1.2, 0.85]);
  });
  // a room of one kind of toy
  const toyRoom = antiqueFloor((S, area, layout) => {
    const doll = /doll/.test(layout), k = doll ? ['plush', 'playthings', 'plush'] : deal(S, 'toy rooms', [['games', 'crafts'], ['playthings', 'models'], ['plush', 'toys'], ['toys', 'playthings']]); let p = null;
    if (doll) p = atFloor(S, area, () => [fixture(S, 'doll house'), 'doll house'], [0.85, 0.65]);
    if (/rug/.test(layout)) { p = S.rnd() < 0.5 ? trains(S, area, [1.5, 1.25]) : (central(S, area, bigToy(S, area, 'toy castle'), 0.75) || {}).p; }
    if (!/all round/.test(layout)) kidRug(S, area, p);
    wallsOf(S, area, toyShelf(S, k, { key: 'room ' + k[0] })); if (/all round/.test(layout)) spread(S, area, lowTwin(S, area, 1.2, 1.3), 0.95, { max: 1 + Math.floor(m2Of(area) / 14) });
    floorOf2(S, area, [toyBin(S, area), blocks(S, area, 1.0)]); return surely(S, area, 'toy shelves', (w) => fixture(S, 'toy shelves', { goods: k[0] }, { w, h: tallH(S), d: 0.38 }), [1.2, 0.8]);
  });
  const partyRoom = antiqueFloor((S, area, layout) => {
    const ch = S.make('chair', area), mk = (w) => () => S.size(fixture(S, 'craft table'), { w, d: 0.78 }), set = (k, w, n) => satAt(S, area, mk(w), 'craft table', ch, 'chair', n, n, { k, gap: -0.08 }); let n = 0;
    if (/long/.test(layout)) for (const [k, w, c] of [[3, 1.4, 6], [2, 1.5, 5], [2, 1.2, 4], [1, 1.5, 2]]) for (const g of [0.8, 0.6]) if (!n && central(S, area, set(k, w, c), g)) n++;
    if (!n || m2Of(area) > 26) n += spread(S, area, set(1, 1.2, 2), 0.8, { max: 4 }); if (!n) n += spread(S, area, set(1, 1.1, 1), 0.5, { max: 1 });
    wallsOf(S, area, toyShelf(S, PLAY, { h: 1.35 }), { front: 0.65 }); if (S.rnd() < 0.5) onWallKit(S, area, 'sofa', S.make('sofa', area, { kind: ['loveseat'] }), { front: 0.5 }); return n;
  });
  // ---- cheese and wine, barbers, yarn and quilts, tea and spices -------------------------------------------------
  // (one kind of shelf along a wall, what is on it its own)
  const stock = (S, obj, dims, lo = 0.75, hi = 1.7) => bays((w) => [fixture(S, obj, null, Object.assign({ w }, dims)), obj], lo, hi);
  const tallOf = (S, d = 0.4) => ({ h: tallH(S), d });
  const ware = (S, area, obj, w = 1.2, d = 0.76) => single(S, area, () => [fixture(S, obj, null, { w, d }), obj]);
  const some = (n, area, per) => n + Math.floor(m2Of(area) / per);
  // how far a spot of a wall is from the front window
  const toStreet = (S) => (g, u) => S.at(g, u, 0.8)[1];
  const sideways = (S, area) => longer(S, area).filter((g) => g.side === 'w' || g.side === 'e');
  const streetSide = (S, area) => longer(S, area).map((g) => [g, S.at(g, (g.a + g.b) / 2, 0.5)[1]]).sort((p, q) => p[1] - q[1]).map((q) => q[0]);
  // a set stood end to end k times, one of a kind
  // (round ones never stand end to end)
  const endOn = (S, area, k, mk, role) => { const sp = mk(), w = S.wide(sp), d = S.deep(sp); if (k > 1 && /round|tier/.test(sp.look || '')) return { w: 99, d: 99, seats: 1, put: () => null }; return { w: k * w + 0.004 * k + 0.02, d: d + 0.02, seats: k * w, put: (x, y, t) => { const group = `floor ${area.id} ${setNo(S)}`; let first = null; for (let i = 0; i < k; i++) { const e = (i - (k - 1) / 2) * (w + 0.004), p = stood(S, area, mk(), role, x + Math.cos(t) * e, y + Math.sin(t) * e, t, { group }); if (!p) return null; first = first || p; } first.set = true; return first; } }; };
  // rows of them down an area, as long as it takes
  const rowsOfIt = (S, area, mk, role, gap, o = {}) => { let n = 0; for (const k of [4, 3, 2, 1]) { const s = endOn(S, area, k, mk, role); n += spread(S, area, s, gap, Object.assign({ loose: k < 2 && n > 0, max: n && k > 1 ? 0 : 99 }, o)); } return n; };
  // stools along a counter's front; a counter to sit at, what is poured on the wall behind it
  const stoolsAt = (S, area) => { const st = S.make('bar stool', area), sw = S.wide(st), f = S.L.fp(st); return { out: 0.06 + S.deep(st), more: ({ g, u0, u1, v1, group }) => { const L = u1 - u0, n = Math.max(1, Math.floor(L / Math.max(0.62, sw + 0.16))); for (let i = 0; i < n; i++) if (!S.put(area, st, ...S.at(g, u0 + (L * (i + 0.5)) / n, v1 + 0.06 - f.mn[1]), g.ang, 0, { role: 'bar stool', group })) return false; const r = S.rect(g, u0, u1, v1 + 0.06 + S.deep(st), v1 + 0.06 + S.deep(st) + 0.6); if (!S.clear(r)) return false; S.keep.push(r); return true; } }; };
  const sitBar = (S, area, layout, goods, behind, role) => {
    const st = stoolsAt(S, area), mk = (w) => fixture(S, 'tasting counter', { goods }, { w, d: 0.64 }), street = /window/.test(layout);
    const run = (o) => served(S, area, Object.assign({ obj: 'tasting counter', mk, lo: 1.25, hi: 3.0, lens: lensOf(S, area, 1.25, 4.6), more: st.more, out: st.out, behind: alongWall(S, area, behind, role, 0.82, 1.7), deep: 0.44 }, o));
    return (street && run({ walls: sideways(S, area), by: toStreet(S) })) || run({ turn: /L$/.test(layout) ? 1 : 0 });
  };
  // a counter with its goods on the wall behind whoever serves
  const wareCounter = (S, area, layout, obj, mk, lo, hi, most, wall, wallRole) => {
    const back = longer(S, area).sort((a, b) => (b.side === 's') - (a.side === 's') || b.len - a.len), o = { obj, mk, lo, hi, lens: lensOf(S, area, lo, most), behind: alongWall(S, area, wall, wallRole, 0.75, 1.7), deep: 0.44 };
    const r = served(S, area, Object.assign({ turn: /corner/.test(layout) ? 1 : 0, walls: /back/.test(layout) ? back : null }, o)); if (!r) return null;
    if (!hasIn(S, area, wallRole)) surely(S, area, wallRole, wall, [1.4, 1.0, 0.8]);
    return r;
  };
  const tillOn = (S, area, obj) => { const c = S.L.pieces.find((p) => p.role === obj && p.area === area.id), rg = S.make('register', area); if (!c) return; const len = S.wide(c.spec), s = len * 0.2, v = [Math.sin(c.a), -Math.cos(c.a)], u = [Math.cos(c.a), Math.sin(c.a)], p = S.put(area, rg, c.x + u[0] * s - v[0] * 0.02, c.y + u[1] * s - v[1] * 0.02, c.a + PI, (c.spec.topH || c.spec.h) + 0.002, { role: 'register', on: c, sure: true }); if (p) p.must = true; };
  // tables to sit at, small ones, in rows or along the walls
  const sitTables = (S, area, layout, bay) => {
    const sets = setsFor(S, area, false), by = (k) => sets.find((s) => s.name === k), two = by('two') || sets[0], four = (S.rnd() < 0.6 && by('round four')) || by('four') || two, of = (s) => ({ w: s.w, d: s.d, seats: s.seats, put: (x, y, t) => s.put(x, y, t) }); let n = 0;
    if (/along/.test(layout)) for (const s of [four, two]) for (let i = 0; i < 12; i++) { if (!placed(S, area, of(s), [0.75], byWall(area))) break; n++; }
    n += spread(S, area, of(S.rnd() < 0.5 ? four : two), 0.75, { stag: S.rnd() < 0.3 }); n += spread(S, area, of(two), 0.7, { loose: true });
    if (!n) for (const g of [0.5, 0.35]) if (!n && placed(S, area, of(two), [g], byWall(area))) n++;
    floorOf2(S, area, []); (S.bays = S.bays || {})[area.id] = bay; return n > 0;
  };

  // cheese and wine
  const cheeseCase = (S) => (w) => fixture(S, 'cheese case', null, { w, d: 0.58 });
  const cheeseWall = (S) => (w) => fixture(S, 'cheese wall', null, { w, h: tallH(S), d: 0.38 });
  const wineBays = (S) => stock(S, 'wine wall', tallOf(S, 0.38), 0.85, 1.9), wineRack = (S, w = 1.4) => () => fixture(S, 'wine rack', null, { w, d: 0.72, h: 1.3 });
  const pantryBays = (S) => stock(S, 'pantry shelves', tallOf(S)), wineCask = (S, area) => single(S, area, () => { const q = fixture(S, 'wine barrel'); return [q, 'wine barrel']; });
  const pantryTable = (S, area, w = 1.25) => single(S, area, giftTable(S, ['pantry'], w));
  const cheeseCounter = antiqueFloor((S, area, layout) => {
    const r = wareCounter(S, area, layout, 'cheese case', cheeseCase(S), 1.0, 2.0, Math.min(5.6, 1.9 + (S.W * S.D) / 45), cheeseWall(S), 'cheese wall');
    wallsOf(S, area, mixBays(pantryBays(S), wineBays(S))); floorOf2(S, area, [upTo(2, pantryTable(S, area, 1.1)), upTo(1, wineCask(S, area))]);
    return r || surely(S, area, 'cheese case', cheeseCase(S), [1.5, 1.2, 1.0]);
  });
  const wineWall = antiqueFloor((S, area, layout) => {
    wallsOf(S, area, wineBays(S), { what: 'the wine' }); const b = wineCask(S, area);
    if (/barrels/.test(layout)) spread(S, area, b, 1.0, { max: some(1, area, 14) });
    floorOf2(S, area, [single(S, area, () => [wineRack(S, 1.3)(), 'wine rack']), upTo(1, b)]);
    return surely(S, area, 'wine wall', (w) => fixture(S, 'wine wall', null, { w, h: tallH(S), d: 0.38 }), [1.5, 1.1, 0.85]);
  });
  const wineRacks = antiqueFloor((S, area, layout) => {
    const mk = wineRack(S, 1.4), long = longways(area), one = single(S, area, () => [mk(), 'wine rack']);
    let n = /groups/.test(layout) ? spread(S, area, one, 1.05, { stag: true }) : rowsOfIt(S, area, mk, 'wine rack', 1.0, { turns: /across/.test(layout) ? [1 - long[0]] : long });
    if (!n) n = atFloor(S, area, () => [wineRack(S, 1.0)(), 'wine rack'], [0.8, 0.65]);
    wallsOf(S, area, wineBays(S), { what: 'the wine' }); floorOf2(S, area, [upTo(1, single(S, area, () => [wineRack(S, 1.0)(), 'wine rack'])), upTo(1, wineCask(S, area))]);
    return n || surely(S, area, 'wine rack', (w) => wineRack(S, w)(), [1.2, 0.95]);
  });
  const pantry = antiqueFloor((S, area, layout) => {
    const t = pantryTable(S, area), sh = () => wallsOf(S, area, pantryBays(S)); if (/table/.test(layout)) { if (!S.attempt(() => { sh(); return hasIn(S, area, 'pantry shelves') && midst(S, area, t, 0.8); })) sh(); } else sh();
    floorOf2(S, area, [t]); return surely(S, area, 'pantry shelves', (w) => fixture(S, 'pantry shelves', null, { w, h: tallH(S), d: 0.38 }), [1.3, 1.0, 0.75]);
  });
  const breads = antiqueFloor((S, area, layout) => {
    const b = stock(S, 'bread rack', tallOf(S, 0.42)); wallsOf(S, area, /hams/.test(layout) ? mixBays(b, pantryBays(S)) : b, { what: 'the bread' });
    floorOf2(S, area, [upTo(1, pantryTable(S, area, 1.0))]); return surely(S, area, 'bread rack', (w) => fixture(S, 'bread rack', null, { w, h: tallH(S), d: 0.4 }), [1.3, 1.0, 0.75]);
  });
  const tastingBar = antiqueFloor((S, area, layout) => { const r = sitBar(S, area, layout, 'wine', (w) => fixture(S, 'wine wall', null, { w, h: tallH(S), d: 0.38 }), 'wine wall'); wallsOf(S, area, wineBays(S), { what: 'the wine' }); floorOf2(S, area, [upTo(2, wineCask(S, area))]); return !!r; });
  const tastingTables = antiqueFloor((S, area, layout) => sitTables(S, area, layout, [mixBays(wineBays(S), pantryBays(S)), {}]));
  const cheeseCave = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const mk = (w) => fixture(S, 'cheese shelves', null, { w, h: tallH(S), d: 0.42 }); let n = 0;
    for (const front of [0.8, 0.65]) for (let i = 0; i < 6; i++) { if (!kits(S, area, 'cheese shelves', mk, [1.7, 1.3, 1.0, 0.75], front, !n)) break; n++; }
    if (m2Of(area) > 7) kits(S, area, 'worktable', (w) => S.make('worktable', area, null, { w }), [1.2, 0.9], 0.65); return n;
  };
  const wineCellar = antiqueFloor((S, area, layout) => {
    if (/table/.test(layout)) { const c = clubs(S, area), r = central(S, area, c, 0.95) || central(S, area, c, 0.75); if (r) under(S, area, r.x, r.y, r.t ? PI / 2 : 0, 2.6, 1.8); else central(S, area, wineCask(S, area), 0.8); }
    wallsOf(S, area, wineBays(S), { what: 'the wine' }); const w = single(S, area, () => [wineRack(S, 1.3)(), 'wine rack']); floorOf2(S, area, [w]); if (!/table/.test(layout)) spread(S, area, w, 1.0, { max: some(1, area, 16) });
    return surely(S, area, 'wine wall', (v) => fixture(S, 'wine wall', null, { w: v, h: tallH(S), d: 0.38 }), [1.5, 1.1, 0.85]);
  });

  // barbers
  // a chair before its own mirror, room for the barber all round it: along a wall, so many side by side
  const chairRows = (S, area, walls, most, o = {}) => {
    const mk = (w) => fixture(S, 'barber station', null, { w, d: 0.45, h: 2.0 }), out = S.barberOut = S.barberOut != null ? S.barberOut : S.rnd() < 0.4, ch0 = fixture(S, 'barber chair'), f = S.L.fp(ch0), cd = S.deep(ch0); let n = 0;
    for (const [pitch, gap, behind] of [[1.75, 0.5, 0.75], [1.55, 0.45, 0.65], [1.42, 0.4, 0.55]]) for (const g of walls) {
      if (n >= most) break; const v0 = 0.02 + 0.45 + gap, v1 = v0 + cd, fits = Math.min(most - n, Math.floor((g.len - 0.04) / pitch)); if (fits < 1) continue;
      for (let k = fits, was = n; k >= 1 && n === was; k--) { const wide = Math.min(2.0, (g.len - 0.04) / k), p = Math.max(pitch, k === fits ? wide : pitch), spare = g.len - p * k, us = [0.5, 0.25, 0.75, 0, 1].map((e) => g.a + spare * e); if (o.by) us.sort((a, b) => o.by(g, a + (p * k) / 2) - o.by(g, b + (p * k) / 2));
        for (const u0 of us) { if (n > was) break; let got = 0;
          if (S.attempt(() => { for (let i = 0; i < k; i++) { const u = u0 + p * (i + 0.5); if (!shopFree(S, S.rect(g, u - p / 2 + 0.02, u + p / 2 - 0.02, 0.03, v1 + 0.04)) || !S.clear(S.rect(g, u - p / 2 + 0.02, u + p / 2 - 0.02, v1, v1 + behind))) return false;
            const group = `barber ${area.id} ${setNo(S)}`, a = S.onWall(area, g, u, mk(Math.min(1.35, p - 0.22)), { role: 'barber station', group }); if (!a) return false; a.must = true;
            const c = stood(S, area, fixture(S, 'barber chair'), 'barber chair', ...S.at(g, u, v0 + cd / 2), g.ang + (out ? 0 : PI), { group }); if (!c) return false; c.must = true;
            S.aim('the barber chair', ...S.at(g, u, v1 + Math.min(0.4, behind - 0.15)), c, 0.4); got++; } S.keep.push(S.rect(g, u0, u0 + p * k, v1, v1 + behind)); return passable(S); })) n += got; } }
    }
    void f; return n;
  };
  const mirrorIsland = (S, area, k) => {
    const p0 = 1.5, mk = () => fixture(S, 'barber station', null, { w: 1.2, d: 0.45, h: 2.0 }), d = S.deep(mk()), cd = S.deep(fixture(S, 'barber chair')), gap = 0.45;
    return { w: k * p0, d: 2 * (d + gap + cd) + 0.03, seats: 2 * k, put: (x, y, t) => S.attempt(() => {
      const c = Math.cos(t), s = Math.sin(t), at = (u, v) => [x + c * u - s * v, y + s * u + c * v], group = `barber ${area.id} ${setNo(S)}`, dr = S.plan.doors[0], hx = (Math.abs(c) * k * p0) / 2 + Math.abs(s) * (d + gap + cd), hy = (Math.abs(s) * k * p0) / 2 + Math.abs(c) * (d + gap + cd); let first = null;
      if (over([x - hx, y - hy, x + hx, y + hy], [dr.x - 1.1, 0, dr.x + 1.1, 2.3])) return null; // (nobody walks in on a haircut)
      for (const e of [-1, 1]) for (let i = 0; i < k; i++) { const u = (i - (k - 1) / 2) * p0, a = t + (e < 0 ? 0 : PI), q = stood(S, area, mk(), 'barber station', ...at(u, e * (d / 2 + 0.006)), a, { group }); if (!q) return null; first = first || q; const h = stood(S, area, fixture(S, 'barber chair'), 'barber chair', ...at(u, e * (d + gap + cd / 2)), a + (S.barberOut ? 0 : PI), { group }); if (!h) return null; S.aim('the barber chair', ...at(u, e * (d + gap + cd + 0.4)), h, 0.4); }
      return first;
    }) };
  };
  const wallSink = (S, area) => { for (const front of [0.6, 0.5, 0.4]) { const p = tryKit(S, area, longer(S, area).reverse(), 'hand sink', S.make('hand sink', area), { front }); if (p) { p.must = true; return p; } } return null; };
  const towels = (S) => (w) => fixture(S, 'towel cabinet', null, { w, h: 1.9, d: 0.38 }), groom = (S) => (w) => fixture(S, 'grooming shelf', null, { w, h: 1.95, d: 0.38 });
  const barberChairs = antiqueFloor((S, area, layout) => {
    const L = longer(S, area), side = sideways(S, area), W = (/window/.test(layout) ? streetSide(S, area).filter((g) => g.len > 1.45) : L).filter((g) => g.side !== 'n').concat(L.filter((g) => g.side === 'n')), most = Math.max(2, Math.round((S.W * S.D) / 16)); let n = 0;
    // (a tight place: the sink has its wall before the chairs take them all)
    const tryAll = (first) => { if (first && !wallSink(S, area)) return false; n = /two/.test(layout) ? chairRows(S, area, side.slice(0, 2).concat(L.filter((g) => !side.includes(g))), most) : chairRows(S, area, W.slice(0, 1), most, /window/.test(layout) ? { by: toStreet(S) } : {}); if (n < Math.min(2, most)) n += chairRows(S, area, W, most - n); return n > 0 && (first || !!wallSink(S, area)); };
    if (!S.attempt(() => tryAll(false)) && !S.attempt(() => tryAll(true))) return false;
    if (/one row|window/.test(layout) && m2Of(area) > 30) n += chairRows(S, area, L.filter((g) => g.side !== 'n'), most - n);
    // (floor still open: mirrors back to back in the middle of it, a chair to each side)
    if (m2Of(area) > 24) for (const k of [3, 2, 1]) if (central(S, area, mirrorIsland(S, area, k), 0.85)) { n += 2 * k; break; }
    if (S.rnd() < 0.7) tryKit(S, area, longer(S, area).reverse(), 'towel cabinet', towels(S)(0.85), { front: 0.6 });
    floorOf2(S, area, [upTo(1, mirrorIsland(S, area, 2)), upTo(1, mirrorIsland(S, area, 1))]); return n;
  });
  // chairs side by side against a wall, a small table among four or more of them
  const chairRow = (S, area, walls, most, least = 2) => {
    const ch = S.make('chair', area), w = S.wide(ch) + 0.06, d = S.deep(ch), f = S.L.fp(ch), tb = S.L.roll('homegoods', 'home', { kind: ['endtable'] }), tw = S.wide(tb) + 0.08;
    for (let n = most; n >= least; n--) for (const table of n > 3 ? [true, false] : [false]) for (const g of walls) {
      const W = n * w + (table ? tw : 0), half = Math.floor(n / 2); if (W > g.len - 0.06) continue;
      for (const u0 of [g.a + (g.len - W) / 2, ...range(g.a + 0.04, g.b - W - 0.04, 0.2)]) if (S.attempt(() => {
        if (!shopFree(S, S.rect(g, u0, u0 + W, 0.03, 0.08 + d)) || !S.clear(S.rect(g, u0, u0 + W, 0.08 + d, 0.7 + d))) return false;
        const o = { group: `wait ${area.id} ${setNo(S)}`, atWindow: true }; let u = u0, first = null;
        for (let i = 0; i < n; i++) { if (table && i === half) { if (!S.onWall(area, g, u + tw / 2, tb, Object.assign({ role: 'low table', off: 0.05 }, o))) return false; u += tw; } const p = S.put(area, ch, ...S.at(g, u + w / 2 - (g.sgn * (f.mn[0] + f.mx[0])) / 2, 0.07 + f.mx[1]), g.ang, 0, Object.assign({ role: 'chair' }, o)); if (!p) return false; first = first || p; u += w; }
        const r = S.rect(g, u0, u0 + W, 0.08 + d, 0.65 + d); S.aim('the chairs', ...S.at(g, u0 + W / 2, 0.45 + d), first, 0.4); if (!passable(S)) return false; S.keep.push(r); return true;
      })) return n;
    }
    return 0;
  };
  // chairs round a low table
  const ringOf = (S, area, obj, n, tbl) => {
    const ch = S.make(obj, area), tb = S.make('low table', area, { shape: ['round'] }), f = S.L.fp(ch), cw = S.wide(ch), cd = S.deep(ch), r0 = Math.max(S.wide(tb) / 2 + 0.3, n > 2 ? (cw / 2 + 0.05) / Math.tan(PI / n) : 0), R1 = r0 + cd, off = n === 4 ? PI / 4 : 0, ax = n === 2 ? 2 * R1 : 2 * (n === 4 ? (r0 + cd) * Math.SQRT1_2 + (cw / 2) * Math.SQRT1_2 : R1);
    void tbl; return { w: ax + 0.02, d: (n === 2 ? Math.max(cw, S.wide(tb)) : ax) + 0.02, seats: n, put: (x, y, t) => S.attempt(() => {
      const o = { group: `ring ${area.id} ${setNo(S)}`, atWindow: true }, p = S.put(area, tb, x, y, t, 0, Object.assign({ role: 'low table' }, o)); if (!p) return null;
      for (let i = 0; i < n; i++) { const q = t + off + (i * 2 * PI) / n, rr = r0 - f.mn[1], c = Math.cos(q), s = Math.sin(q); if (!S.put(area, ch, x + c * rr, y + s * rr, q - PI / 2, 0, Object.assign({ role: obj }, o))) return null; }
      p.set = true; return p;
    }) };
  };
  const waitingChairs = antiqueFloor((S, area, layout) => {
    const all = S.walls(area, false).sort((a, b) => b.len - a.len), W = /window/.test(layout) ? all.map((g) => [g, S.at(g, (g.a + g.b) / 2, 0.5)[1]]).sort((p, q) => p[1] - q[1]).map((q) => q[0]) : all; let n = 0;
    if (/round/.test(layout)) for (const k of [4, 3, 2]) for (const g of [0.7, 0.55]) if (!n) { const r = central(S, area, ringOf(S, area, 'chair', k), g); if (r) { n = k; if (Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.6) under(S, area, r.x, r.y, 0, 2.4, 1.9); } }
    n += chairRow(S, area, W, Math.min(6, 2 + Math.floor((S.W * S.D) / 25)), n ? 3 : 2) || (n ? 0 : chairRow(S, area, W, 1, 1));
    if (m2Of(area) > 9) n += chairRow(S, area, W, 4, 2);
    floorOf2(S, area, [...(sells(S) === 'barber' ? [upTo(1, mirrorIsland(S, area, 2))] : []), upTo(1, ringOf(S, area, 'chair', 2))]); return n;
  });
  const shampoo = antiqueFloor((S, area, layout) => {
    const mk = () => fixture(S, 'shampoo bowl', null, { w: 0.72, d: 1.38 }), sp = mk(), w = S.wide(sp) + 0.22, d = S.deep(sp), most = Math.min(4, 1 + Math.floor((S.W * S.D) / 45)); let n = 0;
    for (const front of [0.75, 0.55, 0.4]) for (let k = most; k > 0 && !n; k--) for (const g of longer(S, area)) for (const u0 of n || k * w > g.len ? [] : /corner/.test(layout) ? [g.a + 0.04, g.b - k * w - 0.04] : [(g.a + g.b - k * w) / 2, ...range(g.a + 0.04, g.b - k * w - 0.04, 0.2)]) if (!n && S.attempt(() => {
      if (!shopFree(S, S.rect(g, u0, u0 + k * w, 0.03, 0.03 + d)) || !S.clear(S.rect(g, u0, u0 + k * w, 0.03 + d, 0.03 + d + front))) return false;
      const group = 'shampoo ' + area.id; for (let i = 0; i < k; i++) { const p = S.onWall(area, g, u0 + (i + 0.5) * w, mk(), { role: 'shampoo bowl', group }); if (!p) return false; p.must = true; S.aim('the shampoo bowl', ...S.at(g, u0 + (i + 0.5) * w, d + 0.35), p, 0.35); } S.keep.push(S.rect(g, u0, u0 + k * w, d + 0.03, d + front)); return passable(S);
    })) n = k;
    if (n) tryKit(S, area, longer(S, area), 'towel cabinet', towels(S)(0.95), { front: 0.6 }); floorOf2(S, area, []); return n;
  });
  const grooming = antiqueFloor((S, area, layout) => { wallsOf(S, area, bays((w) => [groom(S)(w), 'grooming shelf'], 0.75, 1.5), { what: 'the tins' }); void layout; floorOf2(S, area, []); return surely(S, area, 'grooming shelf', groom(S), [1.2, 0.95, 0.75]); });
  const shoeShine = antiqueFloor((S, area, layout) => {
    const st = fixture(S, 'shoe shine stand'), W = /window/.test(layout) ? streetSide(S, area) : longer(S, area); let p = null;
    for (const front of [0.95, 0.75, 0.6]) p = p || tryKit(S, area, W, 'shoe shine stand', st, { front }); if (!p) p = tryKit(S, area, W, 'shoe shine stand', S.make('shoe shine stand', area, { look: ['stool'] }, { w: 0.8, d: 1.06 }), { front: 0.55 }); if (p) p.must = true;
    floorOf2(S, area, []); return p;
  });
  const shaveRoom = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; S.lost = cutOff(S); const n = S.attempt(() => chairRows(S, area, longer(S, area), 1)) && 1; if (!hasIn(S, area, 'barber chair')) return false; void n;
    if (S.rnd() < 0.8) tryKit(S, area, longer(S, area), 'towel cabinet', towels(S)(0.85), { front: 0.5 });
    for (const g of longer(S, area)) if (S.clear(S.rect(g, (g.a + g.b) / 2 - 0.5, (g.a + g.b) / 2 + 0.5, 0.03, 0.4)) && over1(S, area, g, (g.a + g.b) / 2, 1.0, 1.0, 'prints')) break;
    return true;
  };
  // (what is left of a barber's walls: a shelf or two, a bench under prints)
  const barberBays = (S) => (i, room) => { S.barberN = (S.barberN || 0); const k = ['groom', 'bench', 'towels', 'bench'][S.barberN % 4]; if (room > 0.85 && k !== 'bench' && S.barberN < 7) { S.barberN++; return k === 'groom' ? [groom(S)(Math.min(1.3, room - 0.1)), 'grooming shelf'] : [towels(S)(Math.min(1.1, room - 0.1)), 'towel cabinet']; } S.barberN++; const b = S.make('bench', null), c = S.make('club chair', null); return S.wide(b) < room - 0.1 ? [b, 'bench'] : S.wide(c) < room - 0.1 ? [c, 'club chair'] : null; };

  // yarn and quilts
  const yarnBays = (S) => stock(S, 'yarn wall', tallOf(S)), boltBays = (S, h) => stock(S, 'fabric shelves', { h: h || Math.min(tallH(S), 2.05), d: 0.4 }, 0.8, 1.7), notionBays = (S) => stock(S, 'notions wall', tallOf(S, 0.36));
  const boltTwin = (S, area, w) => backs(S, area, () => fixture(S, 'fabric shelves', null, { w, h: S.boltH = S.boltH || 1.25 + 0.05 * Math.floor(S.rnd() * 4), d: 0.38 }), 'fabric shelves');
  const quilt = (S, over) => fixture(S, 'quilt rack', over, null, over && over.look ? over.look : ''), quiltBays = (S) => (i, room) => { for (const k of [['hung', 1.6], ['ladder', 0.8], ['tiers', 1.1], ['chest', 1.1]].sort((p, q) => ((p[0] === (S.quiltLook = S.quiltLook || quilt(S).look)) < (q[0] === S.quiltLook) ? 1 : -1))) if (k[1] + 0.1 < room && (k[0] === S.quiltLook || i % 2)) { const q = S.make('quilt rack', null, { look: [k[0]] }, null, k[0]); if (S.wide(q) < room - 0.05) return [stocked(inHouse(S, q), nth(S)), 'quilt rack']; } return null; };
  const yarnWall = antiqueFloor((S, area, layout) => {
    const t = ware(S, area, 'yarn table', 1.25), sh = () => wallsOf(S, area, yarnBays(S), { what: 'the yarn' }); if (/table/.test(layout)) { if (!S.attempt(() => { sh(); return hasIn(S, area, 'yarn wall') && midst(S, area, t, 0.85); })) sh(); } else sh();
    floorOf2(S, area, [t, ware(S, area, 'yarn table', 0.95, 0.7)]); if (m2Of(area) > 16) spread(S, area, t, 1.0, { max: some(1, area, 14), turns: longways(area) });
    return surely(S, area, 'yarn wall', (w) => fixture(S, 'yarn wall', null, { w, h: tallH(S), d: 0.38 }), [1.4, 1.0, 0.8]);
  });
  const yarnTables = antiqueFloor((S, area, layout) => {
    const t = ware(S, area, 'yarn table', 1.35), s = ware(S, area, 'yarn table', 0.95, 0.7), wheel = single(S, area, () => [fixture(S, 'spinning wheel'), 'spinning wheel']);
    const n = spread(S, area, t, 1.0, { stag: /groups/.test(layout), turns: longways(area) }) || spread(S, area, s, 0.8);
    if (S.rnd() < 0.6) spread(S, area, wheel, 0.7, { max: 1, loose: true }); wallsOf(S, area, yarnBays(S), { what: 'the yarn' }); floorOf2(S, area, [s]);
    return n || surely(S, area, 'yarn table', (w) => fixture(S, 'yarn table', null, { w, d: 0.7 }), [1.1, 0.92]);
  });
  const fabricBolts = antiqueFloor((S, area, layout) => {
    const big = longways(area)[0] ? 'cases running back' : 'cases across', other = big === 'cases across' ? 'cases running back' : 'cases across', tw = boltTwin(S, area, 1.35), sm = boltTwin(S, area, 0.95);
    wallsOf(S, area, boltBays(S), { what: 'the fabric' }); floorOf2(S, area, [tw, sm]); let n = 0;
    if (/groups/.test(layout)) n += spread(S, area, tw, 1.05, { stag: true }); else n += backToBack(S, area, /across/.test(layout) ? other : big, stock(S, 'fabric shelves', { h: S.boltH, d: 0.38 }, 0.8, 1.4), 0.86, { what: 'an aisle' });
    if (!n) n += spread(S, area, tw, 0.95) || spread(S, area, sm, 0.8);
    return surely(S, area, 'fabric shelves', (w) => fixture(S, 'fabric shelves', null, { w, h: S.boltH, d: 0.38 }), [1.3, 1.0, 0.8]);
  });
  const cuttingCounter = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'cutting table', null, { w, d: 0.8 }); let r = null;
    if (/before/.test(layout)) r = served(S, area, { obj: 'cutting table', mk, lo: 1.25, hi: 2.1, lens: lensOf(S, area, 1.25, 3.2), behind: alongWall(S, area, (w) => fixture(S, 'fabric shelves', null, { w, h: Math.min(tallH(S), 2.05), d: 0.4 }), 'fabric shelves', 0.8, 1.7), deep: 0.44 });
    for (const w of [2.0, 1.7, 1.4, 1.22]) for (const g of [0.95, 0.8]) if (!r) r = midst(S, area, single(S, area, () => [mk(w), 'cutting table']), g);
    wallsOf(S, area, mixBays(notionBays(S), boltBays(S))); floorOf2(S, area, [ware(S, area, 'fat quarter bins', 1.1)]); return r || surely(S, area, 'cutting table', mk, [1.4, 1.22]);
  });
  const quilts = antiqueFloor((S, area, layout) => {
    if (/racks/.test(layout)) { const l = S.make('quilt rack', null, { look: ['tiers'] }, null, 'tiers'); spread(S, area, backs(S, area, () => stocked(inHouse(S, l), nth(S)), 'quilt rack'), 0.9, { max: 1 }); }
    wallsOf(S, area, quiltBays(S), { deep: 0.6, what: 'the quilts' }); floorOf2(S, area, []);
    for (const k of ['ladder', 'tiers']) if (!hasIn(S, area, 'quilt rack')) { const q = S.make('quilt rack', null, { look: [k] }, null, k); surely(S, area, 'quilt rack', () => inHouse(S, q), [1]); } return hasIn(S, area, 'quilt rack');
  });
  const notions = antiqueFloor((S, area, layout) => { void layout; wallsOf(S, area, notionBays(S), { what: 'the notions' }); floorOf2(S, area, [upTo(1, ware(S, area, 'fat quarter bins', 1.0, 0.7))]); return surely(S, area, 'notions wall', (w) => fixture(S, 'notions wall', null, { w, h: tallH(S), d: 0.36 }), [1.3, 1.0, 0.75]); });
  const fatQuarters = antiqueFloor((S, area, layout) => {
    const mk = (w) => () => fixture(S, 'fat quarter bins', null, { w, d: 0.7 }); let n = 0;
    if (/square/.test(layout)) n += spread(S, area, backs(S, area, mk(1.3), 'fat quarter bins'), 0.9, { max: some(1, area, 12) }); else n += spread(S, area, endOn(S, area, 2, mk(1.2), 'fat quarter bins'), 0.9, { max: some(1, area, 12), turns: longways(area) });
    const one = single(S, area, () => [mk(1.1)(), 'fat quarter bins']); if (!n) n += spread(S, area, one, 0.8, { max: 2 }); wallsOf(S, area, mixBays(notionBays(S), boltBays(S))); floorOf2(S, area, [one]);
    return n || surely(S, area, 'fat quarter bins', (w) => mk(w)(), [1.1, 0.92]);
  });
  const knitting = antiqueFloor((S, area, layout) => {
    const sets = [4, 3].map((k) => ringOf(S, area, 'club chair', k)), two = clubs(S, area), l = /sofa/.test(layout) ? [parlorSet(S, area), ...sets, two] : [...sets, two]; let r = null;
    for (const s of l) for (const g of [0.75, 0.55, 0.4]) if (!r) r = central(S, area, s, g);
    if (r) under(S, area, r.x, r.y, r.t ? PI / 2 : 0, 2.7, 1.9);
    if (S.rnd() < 0.7) { const w = fixture(S, 'spinning wheel'); onWallKit(S, area, 'spinning wheel', w, { front: 0.45 }); }
    wallsOf(S, area, yarnBays(S), { what: 'the yarn', front: 0.65 }); floorOf2(S, area, []); return !!r;
  });
  // machines, a chair drawn up to each: k side by side, or as many again behind them, back to back
  const machines = (S, area, w, k, both) => {
    const ch = S.make('chair', area), f = S.L.fp(ch), cd = S.deep(ch), sp = fixture(S, 'sewing machine table', null, { w, d: 0.68 }), d = S.deep(sp), sw = S.wide(sp), in1 = 0.1, out = cd - in1, D = (both ? 2 : 1) * (d + out);
    return { w: k * (sw + 0.01) + 0.02, d: D + 0.02, seats: k * (both ? 2 : 1), put: (x, y, t) => S.attempt(() => {
      const c = Math.cos(t), s = Math.sin(t), at = (u, v) => [x + c * u - s * v, y + s * u + c * v], group = `machines ${area.id} ${setNo(S)}`, o = { group, atWindow: true }; let first = null;
      for (const e of both ? [-1, 1] : [-1]) for (let i = 0; i < k; i++) { const u = (i - (k - 1) / 2) * (sw + 0.01), yt = both ? e * (d / 2 + 0.004) : D / 2 - d / 2, a = t + (e < 0 ? 0 : PI), p = stood(S, area, fixture(S, 'sewing machine table', null, { w, d: 0.68 }), 'sewing machine table', ...at(u, yt), a, o); if (!p) return null; first = first || p;
        const uc = u + e * sw * 0.08; if (!S.put(area, ch, ...at(uc, yt + e * (d / 2 - in1 - f.mn[1])), a + PI, 0, Object.assign({ role: 'chair' }, o))) return null; }
      first.set = true; return first;
    }) };
  };
  const byBack = (S, area, set) => { // (its back to a wall)
    for (const front of [0.7, 0.5]) for (const g of longer(S, area)) for (const u of [(g.a + g.b) / 2, ...range(g.a + set.w / 2 + 0.03, g.b - set.w / 2 - 0.03, 0.2)]) if (u - set.w / 2 >= g.a && u + set.w / 2 <= g.b && shopFree(S, S.rect(g, u - set.w / 2, u + set.w / 2, 0.03, set.d + 0.03)) && S.clear(S.rect(g, u - set.w / 2, u + set.w / 2, set.d, set.d + front))) { const p = S.attempt(() => set.put(...S.at(g, u, set.d / 2 + 0.03), g.ang) && passable(S)); if (p) return p; } return null; };
  const sewing = antiqueFloor((S, area, layout) => {
    let n = 0; if (/row/.test(layout)) for (const k of [3, 2, 1]) if (!n) n += spread(S, area, machines(S, area, 1.25, k, true), 0.8, { max: 1 });
    if (!n) for (const k of [3, 2, 1]) if (!n && byBack(S, area, machines(S, area, 1.3, k))) n++;
    for (const g of [0.6, 0.4]) if (!n) n += placed(S, area, machines(S, area, 1.22, 1), [g], byWall(area)) ? 1 : 0;
    wallsOf(S, area, notionBays(S), { what: 'the notions' }); floorOf2(S, area, []); return n;
  });
  const classroom = antiqueFloor((S, area, layout) => {
    let n = 0; if (/long/.test(layout)) for (const k of [4, 3, 2]) for (const g of [0.85, 0.7]) if (!n && central(S, area, machines(S, area, 1.25, k, true), g)) n++;
    if (!n) for (const [k, b] of [[2, true], [2, false], [1, true], [1, false]]) if (!n) n += spread(S, area, machines(S, area, 1.25, k, b), 0.75, { max: some(1, area, 9) });
    if (n && m2Of(area) > 15) atFloor(S, area, () => [fixture(S, 'cutting table', null, { w: 1.4 }), 'cutting table'], [0.75]);
    wallsOf(S, area, mixBays(quiltBays(S), boltBays(S)), { deep: 0.6, front: 0.65 }); floorOf2(S, area, []); return n;
  });

  // tea and spices
  const teaBays = (S) => stock(S, 'tea wall', tallOf(S)), spiceBays = (S) => stock(S, 'spice wall', tallOf(S, 0.38)), potBays = (S) => stock(S, 'teapot shelves', tallOf(S)), teaWall = (S) => (w) => fixture(S, 'tea wall', null, { w, h: tallH(S), d: 0.38 });
  const aroma = (S, area, w = 1.3) => ware(S, area, 'aroma table', w), pots = (S, area, w = 1.15) => single(S, area, giftTable(S, ['teapots'], w)), cask = (S, area) => single(S, area, () => [S.size(fixture(S, 'spice barrel', null), { w: 0.6 }), 'spice barrel']);
  const teaCounter = antiqueFloor((S, area, layout) => {
    const r = wareCounter(S, area, layout, 'tea counter', (w) => tillOf(S, area, Math.max(1.2, w), 'tea counter'), 1.22, 2.6, Math.min(5, 1.8 + (S.W * S.D) / 45), teaWall(S), 'tea wall');
    if (r) tillOn(S, area, 'tea counter'); wallsOf(S, area, mixBays(teaBays(S), potBays(S))); floorOf2(S, area, [upTo(2, pots(S, area)), upTo(1, aroma(S, area, 1.0))]); return !!r;
  });
  const spiceWall = antiqueFloor((S, area, layout) => {
    const t = aroma(S, area, 1.2), sh = () => wallsOf(S, area, spiceBays(S), { what: 'the spices' }); if (/table/.test(layout)) { if (!S.attempt(() => { sh(); return hasIn(S, area, 'spice wall') && midst(S, area, t, 0.85); })) sh(); } else sh();
    floorOf2(S, area, [t, upTo(2, cask(S, area))]); if (m2Of(area) > 16) spread(S, area, t, 1.0, { max: some(1, area, 14), turns: longways(area) });
    return surely(S, area, 'spice wall', (w) => fixture(S, 'spice wall', null, { w, h: tallH(S), d: 0.38 }), [1.4, 1.0, 0.8]);
  });
  const bulk = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'bulk bins', null, { w, h: Math.min(S.H - 0.4, 2.0), d: 0.45 }), b = cask(S, area); wallsOf(S, area, bays((w) => [mk(w), 'bulk bins'], 0.85, 1.8), { deep: 0.56, what: 'the bins' });
    const got = surely(S, area, 'bulk bins', mk, [1.4, 1.0, 0.82]); if (/barrels/.test(layout)) spread(S, area, b, 0.75, { max: some(2, area, 10) }); floorOf2(S, area, [upTo(2, b)]); return got;
  });
  const aromaTables = antiqueFloor((S, area, layout) => {
    const t = aroma(S, area), s = aroma(S, area, 0.95), mk = () => fixture(S, 'aroma table', null, { w: 1.35, d: 0.78 }); let n = 0;
    if (/long/.test(layout)) for (const k of [3, 2]) for (const g of [1.0, 0.85]) if (!n && central(S, area, endOn(S, area, k, mk, 'aroma table'), g)) n++;
    n += spread(S, area, t, 1.0, { stag: /groups/.test(layout), max: n ? some(0, area, 14) : 99 }) || (n ? 0 : spread(S, area, s, 0.8)); wallsOf(S, area, mixBays(spiceBays(S), teaBays(S))); floorOf2(S, area, [s, upTo(1, cask(S, area))]);
    return n || surely(S, area, 'aroma table', (w) => fixture(S, 'aroma table', null, { w, d: 0.7 }), [1.1, 0.92]);
  });
  const teapots = antiqueFloor((S, area, layout) => {
    const t = pots(S, area, 1.2), sh = () => wallsOf(S, area, potBays(S), { what: 'the teapots' }); if (/table/.test(layout)) { if (!S.attempt(() => { sh(); return hasIn(S, area, 'teapot shelves') && midst(S, area, t, 0.8); })) sh(); } else sh();
    floorOf2(S, area, [t]); return surely(S, area, 'teapot shelves', (w) => fixture(S, 'teapot shelves', null, { w, h: tallH(S), d: 0.38 }), [1.3, 1.0, 0.75]);
  });
  const teaBar = antiqueFloor((S, area, layout) => { const r = sitBar(S, area, layout, 'teapots', (w) => fixture(S, 'teapot shelves', null, { w, h: tallH(S), d: 0.38 }), 'teapot shelves'); wallsOf(S, area, potBays(S)); floorOf2(S, area, [upTo(2, pots(S, area, 1.0))]); return !!r; });
  const teaTables = antiqueFloor((S, area, layout) => sitTables(S, area, layout, [mixBays(potBays(S), teaBays(S)), {}]));
  const herbs = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'herb rack', null, { w, h: Math.min(2.1, S.H - 0.4), d: 0.4 }), b = bays((w) => [mk(w), 'herb rack'], 0.82, 1.6); wallsOf(S, area, /jars/.test(layout) ? mixBays(b, spiceBays(S)) : b, { what: 'the herbs' });
    floorOf2(S, area, [upTo(1, cask(S, area))]); return surely(S, area, 'herb rack', mk, [1.2, 0.82]);
  });
  const blending = shopRoom('blending bench', (S, area) => { if (/two/.test(area.layout) && m2Of(area) > 6) kits(S, area, 'blending bench', (w) => fixture(S, 'blending bench', null, { w }), [1.6, 1.25], 0.75); kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [0.9, 0.7], 0.6); }, (S, area) => { kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], 0.5); return true; });

  // ---- counters nobody but the staff gets behind; bakeries, hardware, pharmacies, bait, banks -----------------
  // The staff's side of a counter: along the wall their own door is in (o.shut: shut off from the public, a
  // wall and a door at an end of it), a drive-up window reached from it. o: obj, mk(w), lo, most (lengths),
  // goods (mk, role: on the wall behind), gaps (between units), unit (one unit's width), window (its kind).
  const alongOf = (S, area, side) => { const l = S.walls(area, false).filter((g) => g.side === side).sort((p, q) => q.len - p.len); if (!l.length) return null; const i = l[0].ax ? 0 : 1; return Object.assign({}, l[0], { a: area.rect[i], b: area.rect[i + 2], len: area.rect[i + 2] - area.rect[i] }); };
  const driveOf = (S, area) => S.plan.windows.find((w) => w.drive && (w.wall === 'left' ? area.rect[0] < 0.02 : w.wall === 'right' ? area.rect[2] > S.W - 0.02 : false) && (w.a + w.b) / 2 > area.rect[1] && (w.a + w.b) / 2 < area.rect[3]);
  const driveUnit = (S, area, w, kind) => {
    const g = alongOf(S, area, w.wall === 'left' ? 'w' : 'e'), sp = S.make('drive-up window', null, { kind: [kind] }, { w: w.b - w.a + 0.12, d: 0.55, h: Math.min(S.H - 0.1, (w.head || 2.2) + 0.06) }), u = (w.a + w.b) / 2; sp.sill = w.sill || 1;
    const p = S.onWall(area, g, u, sp, { role: 'drive-up window', off: 0, atWindow: true, free: true, group: 'drive-up' }); if (!p || S.plan.doors.some((d) => d.own && over(d.room, p.rect))) return null; p.must = true;
    S.keep.push(S.rect(g, u - 0.45, u + 0.45, S.deep(sp), S.deep(sp) + 0.7)); S.aim('the drive-up window', ...S.at(g, u, S.deep(sp) + 0.38), p, 0.3);
    // (a bank's far lanes: a tube to each, on the same wall)
    if (kind === 'bank') for (let i = 0, n = Math.max(0, (w.lanes || 1) - 1 - (w.atm ? 1 : 0)), t = S.L.roll('bank', 'bank', { kind: ['tube'] }, { h: S.H }), tw = S.wide(t); i < n; i++) for (const v of [w.a - 0.1 - tw / 2 - i * (tw + 0.05), w.b + 0.1 + tw / 2 + i * (tw + 0.05)]) if (v - tw / 2 > g.a + 0.05 && v + tw / 2 < g.b - 0.05 && S.onWall(area, g, v, t, { role: 'tube terminal', ceil: true, group: 'drive-up' })) break;
    return p;
  };
  const staffLine = (S, area, o) => {
    const plan = S.plan, ends = { s: ['w', 'e'], n: ['w', 'e'], w: ['n', 's'], e: ['n', 's'] }, D = S.deep(o.mk(o.lo)), win = driveOf(S, area), T1 = 0.1, dw = 0.84, SEG = dw + 0.3, nw = plan.walls.length;
    const beyond = (d) => plan.areas.find((q) => q.id === (d.from === area.id ? d.into : d.from)), mine = plan.doors.filter((d) => d.wall === 'inner' && !d.same && (d.from === area.id || d.into === area.id) && beyond(d));
    const at = (d) => { const w = plan.walls[d.wi], ax = w.x1 - w.x0 >= w.y1 - w.y0, r = area.rect; return ax ? (Math.abs(d.at[1] - r[1]) < Math.abs(d.at[1] - r[3]) ? 'n' : 's') : Math.abs(d.at[0] - r[0]) < Math.abs(d.at[0] - r[2]) ? 'w' : 'e'; };
    const theirs = mine.filter((d) => (o.doors || []).includes(beyond(d).kind)), sides = ['s', 'w', 'e', 'n'].map((k) => alongOf(S, area, k)).filter((g) => g && g.len > o.lo + 0.3), rank = (g) => (theirs.length ? (theirs.some((d) => at(d) === g.side) ? 0 : 4) : 0) + (g.side === 's' ? 0 : g.side === 'n' ? 3 : 1) - (/along/.test(area.layout) && g.side !== 's' ? 1.5 : 0) - g.len * 0.02;
    const walled = (side, g, v1) => { const c = S.walls(area, false).filter((q) => q.side === side), r = [S.at(g, g.a, 0), S.at(g, g.a, v1)].map((p) => p[g.ax ? 1 : 0]), lo = Math.max(Math.min(...r), area.rect[g.ax ? 1 : 0]), hi = Math.min(Math.max(...r), area.rect[g.ax ? 3 : 2]), k = plan.doors.filter((d) => d.wall === 'inner' && at(d) === side && mine.includes(d)); let cov = 0; for (const q of c) cov += Math.max(0, Math.min(q.b, hi) - Math.max(q.a, lo)); for (const d of k) cov += Math.max(0, Math.min(d.x + d.w / 2 + 0.1, hi) - Math.max(d.x - d.w / 2 - 0.1, lo)); return cov > hi - lo - 0.15; };
    for (const [aisle, front] of o.tight || [[1.35, 1.05], [1.15, 0.95], [1.0, 0.85], [0.92, 0.75]]) for (const g of sides.sort((p, q) => rank(p) - rank(q))) {
      const B = o.goods ? 0.44 : 0, sw = win && (win.wall === 'left' ? 'w' : 'e'), far = (d) => Math.abs((g.ax ? d.at[1] : d.at[0]) - g.base) + d.w / 2 + 0.12, wfar = win && sw !== g.side ? Math.max(Math.abs(win.a - g.base), Math.abs(win.b - g.base)) + 0.14 : 0;
      if (win && (sw === g.side ? false : !ends[g.side].includes(sw))) continue;
      const v0 = Math.max(B + aisle, wfar, win && sw === g.side ? 0.55 + aisle : 0, ...theirs.filter((d) => at(d) !== g.side && ends[g.side].includes(at(d))).map(far)), v1 = v0 + D, deep = area.rect[g.ax ? 3 : 2] - area.rect[g.ax ? 1 : 0];
      if (v1 + 0.6 > deep + 1.2 || v0 > B + aisle + (win ? 2.9 : 1.6)) continue;
      const wl = ends[g.side].map((k) => walled(k, g, v1)), need = [0, 1].map((e) => (win && ends[g.side][e] === sw) || theirs.some((d) => at(d) === ends[g.side][e])); // (an end that has to be at its wall)
      const open2 = mine.filter((d) => at(d) === g.side && ['restroom', 'consultation room', 'private office', 'meeting room'].includes(beyond(d).kind)), within2 = (u0, u1) => open2.every((d) => d.x + d.w / 2 + 0.05 < u0 || d.x - d.w / 2 - 0.05 > u1) && theirs.every((d) => at(d) !== g.side || (d.x - 0.5 > u0 - 0.02 && d.x + 0.5 < u1 + 0.02)) && (!win || sw !== g.side || (win.a - 0.15 > u0 && win.b + 0.15 < u1));
      // (from a window at one end to the staff's own door, however long that makes it)
      const reach = !win ? 0 : Math.max(0, ...theirs.filter((d) => at(d) === g.side).map((d) => (sw === ends[g.side][0] ? d.x + 0.6 - g.a : sw === ends[g.side][1] ? g.b - d.x + 0.6 : Math.max(d.x, win.b) - Math.min(d.x, win.a) + 1.1))), most = Math.min(Math.max(o.most, reach), g.len);
      const lens = range(0, Math.max(0, most - o.lo), 0.3).map((v) => most - v);
      for (const len of lens) {
        const spots = [];
        for (const way of [0, 1]) for (const pin of [0, 1, 2]) {
          // way: the end the staff go in by; pin: which wall it is pushed up to (2: neither)
          if (need[way] && need[1 - way] && !o.shut) continue; if (pin < 2 && !wl[pin]) continue; if (pin !== 1 - way && need[1 - way]) continue;
          // (shut: a wall at each end that has none; the way in through the end's own wall, or beside the counter)
          const inline = o.shut && wl[way] && (need[way] || pin === way || g.len - len < SEG + 1.0), room = o.shut ? (inline ? SEG : T1 + 0.8) : 0.72, edge = !inline && !wl[way], off = pin === 1 - way || (!o.shut && !wl[1 - way]) ? 0.02 : wl[1 - way] ? 0.62 : T1 + 0.02;
          if (need[way] && !inline && o.shut) continue; if (need[way] && !o.shut) continue;
          // (past an end with no wall: the gate, or the wall with its door, on the floor's very edge)
          if (edge && len > g.len - room - off + 0.05) { const L = Math.min(len, g.len - (o.shut ? T1 + 0.01 : 0) - off); if (L >= o.lo) spots.push([way, L, false, off, true]); }
          const L = Math.min(len, g.len - room - off); if (L < o.lo) continue; if (inline) { const e = pin === 1 - way ? g.len - SEG - 0.02 : null; spots.push([way, e != null && e < most + 0.3 ? Math.min(e, most) : L, true, off]); } else spots.push([way, L, false, off]);
        }
        for (const [way, L, inline, off] of spots) {
          // u0..u1 the counter; an inline way in reaches from its end to the wall
          const us = inline ? [way ? g.b - SEG - L : g.a + SEG] : way ? [g.a + off, (g.a + g.b - L) / 2] : [g.b - off - L, (g.a + g.b - L) / 2];
          for (const u0 of us) {
            const u1 = u0 + L; if (u0 < g.a - 0.001 || u1 > g.b + 0.001 || !within2(inline && !way ? g.a : u0, inline && way ? g.b : u1)) continue;
            const c0 = u0 - g.a < 0.1 && wl[0], c1 = g.b - u1 < 0.1 && wl[1], fr = S.rect(g, u0 + 0.02, u1 - 0.02, v1, v1 + front); if (!S.clear(fr)) continue;
            let first = null; const group = 'staffed ' + area.id, corner = /corner/.test(area.layout), kept = plan.doors.slice();
            const ok = S.attempt(() => {
              const wide = o.unit ? o.unit : L, k = o.unit ? Math.max(1, Math.floor((L + o.gap) / (o.unit + o.gap))) : Math.ceil(L / 6.9), w = o.unit ? Math.min(o.unit * 1.15, (L - (k - 1) * o.gap) / k) : wide / k - 0.006;
              for (let i = 0; i < k; i++) { const p = S.onWall(area, g, u0 + (L * (i + 0.5)) / k, o.mk(w, i), { role: o.obj, off: v0, group }); if (!p) return false; p.must = true; first = first || p; }
              const wallTo = (u, side2, door) => { const r = S.rect(g, u, u + T1, 0, v1), w2 = { x0: r[0], y0: r[1], x1: r[2], y1: r[3], caps: true }; if (S.L.pieces.some((p) => !p.flat && p.z0 < 2 && over(p.rect, r)) || !S.clear(r, group) || (g.outer && !R.wallOk(plan.windows, plan.doors.filter((d) => d.wall !== 'inner'), { n: 'front', s: 'back', w: 'left', e: 'right' }[g.side], u - 0.05, u + T1 + 0.05))) return false; const m = S.at(g, u, Math.min(v1 - dw / 2 - 0.14, Math.max(dw / 2 + 0.14, v1 * 0.5)))[g.ax ? 1 : 0]; const f = S.wallUp(w2, door ? { x: +m.toFixed(3), w: dw, swing: side2, into: area.id, from: area.id } : null); return !door || S.clear(f, group, { in: [0, 0, S.W, S.D] }) || !S.L.pieces.some((p) => !p.flat && p.z0 < 1.9 && over(p.rect, f)); };
              for (const e of [0, 1]) {
                const shut = e ? c1 : c0; if (shut) continue; const isWay = e === way, uE = e ? u1 + 0.004 : u0 - T1 - 0.004;
                if (!o.shut) { if (isWay) { const q = S.rect(g, e ? u1 + 0.02 : u0 - 0.7, e ? u1 + 0.7 : u0 - 0.02, Math.max(0.05, v0 - 0.65), v1 + 0.7); if (!S.clear(q)) return false; S.keep.push(q); plan.mouths.push(S.at(g, e ? u1 + 0.36 : u0 - 0.36, v1 + 0.45)); } else if (corner && v0 - B > o.lo + 0.1) { const p = stood(S, area, o.mk(v0 - 0.012 - B - 0.02), o.obj, ...S.at(g, e ? u1 - D / 2 : u0 + D / 2, (v0 + B) / 2), Math.atan2(g.ax ? (e ? 1 : -1) : 0, g.ax ? 0 : e ? -1 : 1), { group }); if (!p) return false; p.must = true; } continue; }
                if (isWay && inline) { const a = e ? u1 + 0.004 : g.a, b = e ? g.b : u0 - 0.004, r = S.rect(g, a, b, v1 - T1 - 0.05, v1 - 0.05), inw = g.ax ? (g.n[1] > 0 ? -1 : 1) : g.n[0] > 0 ? -1 : 1; if (S.L.pieces.some((p) => !p.flat && p.z0 < 2 && over(p.rect, r))) return false; const f = S.wallUp({ x0: r[0], y0: r[1], x1: r[2], y1: r[3], caps: true }, { x: +((a + b) / 2).toFixed(3), w: dw, swing: inw, into: area.id, from: area.id }); if (S.L.pieces.some((p) => !p.flat && p.z0 < 1.9 && p.group !== group && over(p.rect, f))) return false; continue; }
                if (!wallTo(uE, e ? 1 : -1, isWay)) return false;
              }
              if (win && !driveUnit(S, area, win, o.window)) return false;
              if (o.goods) { let n = 0; const lo = c0 ? g.a : u0, hi = c1 ? g.b : u1; for (const q of S.walls(area).filter((q) => q.side === g.side && Math.abs(q.base - g.base) < 0.02)) { const a = Math.max(q.a, lo) + 0.02, b = Math.min(q.b, hi) - 0.02, m = Math.max(1, Math.ceil((b - a) / 1.7)), w3 = (b - a) / m - 0.02; if (w3 < 0.72) continue; for (let i = 0; i < m; i++) { const p = S.onWall(area, g, a + ((b - a) * (i + 0.5)) / m, o.goods.mk(w3, i), { role: o.goods.role, group }); if (p) { p.must = !n; n++; } } } if (!n && o.goods.must) return false; }
              const roomy = o.goods && v0 - B > 2.65; // (a deep one: shelves back to back out on its floor)
              if (roomy) for (let i = 0, k = Math.max(1, Math.floor((L - 1.2) / 2.4)); i < k; i++) { const sp = o.goods.mk(1.35, i), u = u0 + (L * (i + 0.5)) / k, c = S.at(g, u, (B + v0) / 2), h = S.deep(sp) / 2 + 0.004; if (Math.abs(u - (win ? (sw === 'w' ? 0 : S.W) : -9)) < 2.2 && k > 1) continue; S.attempt(() => [1, -1].every((s) => stood(S, area, o.goods.mk(1.35, i), o.goods.role, c[0] + g.n[0] * h * s, c[1] + g.n[1] * h * s, g.ang + (s > 0 ? 0 : PI), { group })) && passable(S)); }
              S.aim('behind the ' + o.obj, ...S.at(g, (u0 + u1) / 2, roomy ? v0 - 0.45 : (B + v0) / 2), first, Math.min(0.4, (v0 - B) / 2 - 0.05)); S.aim('the ' + o.obj, ...S.at(g, (u0 + u1) / 2, v1 + 0.42), first, 0.35);
              if (!passable(S)) return false; const zn = S.rect(g, c0 || inline ? g.a : u0, c1 || inline ? g.b : u1, 0, v1); for (const d of mine) { const m = d.at; if (m[0] > zn[0] - 0.15 && m[0] < zn[2] + 0.15 && m[1] > zn[1] - 0.15 && m[1] < zn[3] + 0.15) d.staffed = true; }
              S.keep.push(S.rect(g, u0, u1, B, v0 - 0.02), fr); plan.staff.push(S.rect(g, c0 || inline ? g.a : u0, c1 || inline ? g.b : u1, 0, v1)); return true;
            });
            if (ok) return { p: first, g, u0, u1, v0, v1 };
            S.wallsDown(nw); plan.doors = kept; for (const d of mine) d.staffed = undefined;
          }
        }
      }
    }
    return null;
  };
  // low shelves out on the floor in aisles, more round the walls
  const aisles = (wallObj, wallGoods, low, lowGoods) => antiqueFloor((S, area, layout) => {
    const big = longways(area)[0] ? 'cases running back' : 'cases across', other = big === 'cases across' ? 'cases running back' : 'cases across', h = (S.islandH = S.islandH || 1.3 + 0.05 * Math.floor(S.rnd() * 5));
    wallsOf(S, area, shelf(S, wallObj, wallGoods, { d: 0.38 })); let n = 0; const lo1 = shelf(S, low, lowGoods, { h, d: 0.38, max: 1.35 }), tw = twin(S, area, low, lowGoods, 1.3, h), sm = twin(S, area, low, lowGoods, 0.9, h); floorOf2(S, area, [tw, sm]);
    if (/groups/.test(layout) && sells(S) !== 'chain') n += spread(S, area, tw, 1.05, { stag: true }); else n += backToBack(S, area, /across/.test(layout) ? other : big, lo1, 0.86, { what: 'an aisle' });
    if (!n) n += spread(S, area, tw, 0.95) || spread(S, area, sm, 0.8);
    orTwin(S, area, low, lowGoods); if (!hasIn(S, area, low)) for (const w of [1.2, 0.9, 0.75]) if (onWallKit(S, area, low, fixture(S, low, null, { w, h, d: 0.38 }), { front: 0.6 })) break;
    if (wallObj !== low) surely(S, area, wallObj, (w) => fixture(S, wallObj, null, { w, h: tallH(S), d: 0.38 }), [1.3, 1.0, 0.75]); return hasIn(S, area, low);
  });
  // goods up its walls, a table of more before them where the layout has one
  const wallAnd = (obj, mk, o = {}) => antiqueFloor((S, area, layout) => {
    const tb = o.table && o.table(S, area), sh = () => wallsOf(S, area, o.mix ? o.mix(S, area) : mk(S), { deep: o.deep || 0.5, what: 'the ' + (o.what || 'shelves') });
    if (tb && (o.when || /table|baskets|case|bins|reels|stands/).test(layout)) { if (!S.attempt(() => { sh(); return hasIn(S, area, obj) && midst(S, area, tb, 0.8); })) sh(); } else sh();
    floorOf2(S, area, tb ? [upTo(o.most || 3, tb)] : []); if (tb && m2Of(area) > 16) spread(S, area, tb, 1.0, { max: some(1, area, 14), turns: longways(area) });
    const one = (w) => (mk(S)(0, w + 0.1) || [null])[0]; return hasIn(S, area, obj) || surely(S, area, obj, one, (o.ws || [1.3, 1.0, 0.78]).filter(one));
  });
  const boardBays = (S, obj, lo = 0.85, hi = 1.8) => stock(S, obj, { h: Math.min(S.H - 0.35, 2.1), d: 0.33 }, lo, hi), tall4 = (S, d = 0.38) => ({ h: tallH(S), d });
  const caseOf1 = (S, obj, w = 1.4) => fixture(S, obj, null, { w, d: 0.56 });

  // bakeries
  const breadBays = (S) => stock(S, 'bread rack', tall4(S, 0.4)), loaves = (S, area, w = 1.25) => ware(S, area, 'bread table', w), cakesOut = (S, area, w = 1.05) => ware(S, area, 'cake table', w, 0.72), breadBack = (S) => (w) => fixture(S, 'bread shelves', null, { w, h: tallH(S), d: 0.38 });
  const caseTill = (S, area, obj) => { if (S.plan.areas.some((a) => a.kind === 'checkout')) return; const c = S.L.pieces.filter((p) => p.role === obj && p.area === area.id).pop(); if (!c || c.spec.look === 'tower') return; const rg = S.make('register', area), len = S.wide(c.spec), u = [Math.cos(c.a), Math.sin(c.a)], s = len / 2 - 0.3; const p = S.put(area, rg, c.x + u[0] * s, c.y + u[1] * s, c.a + PI, c.z1 + 0.002, { role: 'register', on: c, sure: true }); if (p) p.must = true; };
  const breadCounter = antiqueFloor((S, area, layout) => {
    const mk = (w) => caseOf1(S, 'pastry case', w), r = wareCounter(S, area, layout, 'pastry case', mk, 1.0, 2.0, Math.min(5.8, 2 + (S.W * S.D) / 42), breadBack(S), 'bread shelves'); if (r) caseTill(S, area, 'pastry case');
    wallsOf(S, area, breadBays(S)); floorOf2(S, area, [upTo(2, loaves(S, area, 1.0)), upTo(1, cakesOut(S, area, 0.95))]);
    if (!r) { surely(S, area, 'pastry case', mk, [1.5, 1.2, 1.0]); surely(S, area, 'bread shelves', breadBack(S), [1.4, 1.0, 0.8]); } return hasIn(S, area, 'pastry case') && hasIn(S, area, 'bread shelves');
  });
  const breadWall = wallAnd('bread rack', breadBays, { table: (S, area) => loaves(S, area), what: 'bread' });
  const cakeDisplay = antiqueFloor((S, area, layout) => {
    const mk = (w) => caseOf1(S, 'cake case', w), t2 = cakesOut(S, area); let r = null; if (/wall/.test(layout) || m2Of(area) > 8) for (const w of [1.8, 1.5, 1.2]) r = r || onWallKit(S, area, 'cake case', mk(w), { front: 0.8 });
    r = r || atFloor(S, area, () => [mk(1.4), 'cake case'], [0.85, 0.65]) || surely(S, area, 'cake case', mk, [1.2, 1.0]); if (/stands/.test(layout)) spread(S, area, t2, 0.85, { max: some(1, area, 9) });
    wallsOf(S, area, breadBays(S)); floorOf2(S, area, [upTo(2, t2)]); return r;
  });
  const morning = antiqueFloor((S, area, layout) => {
    const l = loaves(S, area, 1.35), s = loaves(S, area, 0.95), mk = () => fixture(S, 'bread table', null, { w: 1.35, d: 0.78 }); let n = 0;
    if (/long/.test(layout)) for (const k of [3, 2]) for (const g of [1.0, 0.85]) if (!n && central(S, area, endOn(S, area, k, mk, 'bread table'), g)) n++;
    n += spread(S, area, l, 1.0, { stag: /groups/.test(layout), max: n ? some(0, area, 14) : 99 }) || (n ? 0 : spread(S, area, s, 0.8)); spread(S, area, cakesOut(S, area, 0.95), 0.9, { max: 1, loose: true });
    wallsOf(S, area, breadBays(S)); floorOf2(S, area, [s, upTo(1, cakesOut(S, area, 0.95))]); return n || surely(S, area, 'bread table', (w) => fixture(S, 'bread table', null, { w, d: 0.7 }), [1.1, 0.92]);
  });
  const bakeryTables = antiqueFloor((S, area, layout) => sitTables(S, area, layout, [breadBays(S), {}]));
  const coffeeCounter = antiqueFloor((S, area, layout) => {
    const r = wareCounter(S, area, layout, 'coffee counter', (w) => tillOf(S, area, Math.max(1.2, w), 'coffee counter'), 1.22, 2.6, Math.min(3.6, 1.6 + (S.W * S.D) / 70), breadBack(S), 'bread shelves'); if (!r) return false;
    const c = r.p, len = S.wide(c.spec), e = S.make('espresso machine', null, null, { w: 0.75, d: 0.5 }), u = [Math.cos(c.a), Math.sin(c.a)], v = [Math.sin(c.a), -Math.cos(c.a)], at = -len * 0.2, p = S.put(area, e, c.x + u[0] * at - v[0] * 0.03, c.y + u[1] * at - v[1] * 0.03, c.a + PI, c.spec.topH + 0.002, { role: 'espresso machine', on: c, sure: true }); if (p) p.must = true;
    const rg = S.make('register', area); if (len > 1.5) S.put(area, rg, c.x + u[0] * len * 0.3, c.y + u[1] * len * 0.3, c.a + PI, c.spec.topH + 0.002, { role: 'register', on: c, sure: true });
    wallsOf(S, area, sells(S) === 'bikes' ? partBays(S) : breadBays(S)); floorOf2(S, area, sells(S) === 'bikes' ? [] : [upTo(1, cakesOut(S, area, 0.95))]); return true;
  });
  const bakehouse = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), W = wallOrder(S, area, layout), L = longer(S, area), byL = /side/.test(layout) ? L.filter((g) => g.side === 'w' || g.side === 'e').concat(L) : L.filter((g) => g.side === 's').concat(L), must = true, m2 = m2Of(area), big = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 3.3;
    const bench = (first) => {
      if (big && !first) { const sp = fixture(S, "baker's bench", null, { w: Math.min(2.1, 1.3 + m2 / 30), d: 0.78 }); const p = central(S, area, { w: S.wide(sp), d: S.deep(sp), seats: 1, put: (x, y, a) => { const r = S.put(area, sp, x, y, a, 0, { role: "baker's bench", in: area.rect }); if (r) r.must = true; return r; } }, 0.9); if (p) return true; }
      return !!kits(S, area, "baker's bench", (w) => fixture(S, "baker's bench", null, { w, d: 0.7 }), [1.9, 1.6, 1.4, 1.2], [0.8, 0.65], must);
    };
    const oven = () => { for (const f of [1.0, 0.8, 0.7]) { const p = kit(S, area, byL, 'deck oven', sizes(S, 'deck oven', area, null, [1.6, 1.4, 1.2, 1.0]), { front: f, must }); if (p) return p; } return null; };
    const rest = [() => kit(S, area, W, 'dough mixer', S.make('dough mixer', area), { front: 0.65, must }) || kit(S, area, L, 'dough mixer', S.make('dough mixer', area, null, { w: 0.5, d: 0.7 }), { front: 0.5, must }), () => kit(S, area, L.slice().reverse(), 'hand sink', S.make('hand sink', area), { front: 0.55, must }) || kit(S, area, L, 'hand sink', S.make('hand sink', area), { front: 0.45, must })];
    if (![() => oven() && bench(false) && rest[0]() && rest[1](), () => bench(true) && oven() && rest[1]() && rest[0](), () => rest[1]() && rest[0]() && oven() && bench(true)].some((f) => S.attempt(() => !!f()))) return false;
    if (m2 > 22) oven(); kits(S, area, 'pan rack', () => S.make('pan rack', area), [0], [0.6, 0.45]); if (m2 > 11) kit(S, area, L, 'dish sink', sizes(S, 'dish sink', area, null, [1.7, 1.5]), { front: 0.7 }); kit(S, area, L, 'reach-in', sizes(S, 'reach-in', area, null, [1.4, 0.8]), { front: 0.7 });
    if (m2 > 30) kits(S, area, "baker's bench", (w) => fixture(S, "baker's bench", null, { w, d: 0.7 }), [1.9, 1.5], 0.8); for (let i = 0; i < 1 + m2 / 12; i++) if (!kits(S, area, 'pan rack', () => S.make('pan rack', area), [0], 0.6)) break; racks(S, area, W, ['pantry', 'dishes'], 'kitchen', 1 + Math.floor(m2 / 14)); return true;
  };
  const cakeRoom = shopRoom('cake bench', (S, area) => { kits(S, area, 'reach-in', (w) => S.make('reach-in', area, null, { w }), [0.8, 0.7], 0.65); kits(S, area, 'pan rack', () => S.make('pan rack', area), [0], 0.55); kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], 0.5); });

  // hardware
  const IRONWARE = ['hardware', 'powertools', 'plumbing', 'hardware', 'housewares', 'powertools'];
  const hardwareAisles = aisles('hardware wall', IRONWARE, 'hardware shelves', IRONWARE);
  const toolWall = wallAnd('tool wall', (S) => boardBays(S, 'tool wall'), { table: (S, area) => single(S, area, () => [caseOf1(S, 'tool case', 1.3), 'tool case']), what: 'tools', most: 1 });
  const nailsScrews = antiqueFloor((S, area, layout) => {
    const q = fixture(S, 'nail bins'), round = q.look === 'wheel', bin = (w) => fixture(S, 'nail bins', null, { w }), one = single(S, area, () => [bin(round ? 0.8 : 1.2), 'nail bins']), dr = stock(S, 'screw drawers', { h: Math.min(tallH(S), 2.0), d: 0.38 }, 0.95, 1.7), nb = bays((w) => [bin(w), 'nail bins'], 0.95, 1.7); let n = 0;
    if (round) n = spread(S, area, one, 0.85, { max: some(1, area, 7) }); else if (/facing/.test(layout)) n = spread(S, area, backs(S, area, () => bin(1.2), 'nail bins'), 0.85, { max: some(1, area, 14), turns: longways(area) });
    wallsOf(S, area, round || n ? dr : mixBays(nb, dr), { deep: 0.86, what: 'the bins' }); floorOf2(S, area, [upTo(2, one)]);
    const a = hasIn(S, area, 'screw drawers') || surely(S, area, 'screw drawers', (w) => fixture(S, 'screw drawers', null, { w, d: 0.36 }), [1.2, 0.95]); return a && (hasIn(S, area, 'nail bins') || surely(S, area, 'nail bins', bin, round ? [0.8] : [1.2, 0.95]));
  });
  const paintDesk = antiqueFloor((S, area, layout) => {
    const mix = () => fixture(S, 'paint mixer', null, { w: 0.68, d: 0.58 }), wall = (w) => fixture(S, 'paint shelves', { goods: 'paint' }, { w, h: Math.min(tallH(S), 1.95), d: 0.38 }), mw = S.wide(mix()) + 0.05;
    const behind = (g, a, b, group) => { const e = S.rnd() < 0.5, x = e ? a + mw / 2 : b - mw / 2, p = S.onWall(area, g, x, mix(), { role: 'paint mixer', group }); if (!p) return false; p.must = true; const lo = e ? a + mw : a, hi = e ? b : b - mw; return hi - lo < 0.75 ? true : alongWall(S, area, wall, 'paint shelves', 0.72, 1.7)(g, lo, hi, group); };
    const W = longer(S, area), r = served(S, area, { obj: 'paint counter', mk: (w) => tillOf(S, area, Math.max(1.2, w), 'paint counter'), lo: 1.22, hi: 2.6, lens: lensOf(S, area, 1.22, Math.min(4.2, 1.8 + (S.W * S.D) / 60)), behind, deep: 0.6, turn: /corner/.test(layout) ? 1 : 0, walls: W }); if (!r) return false;
    if (!hasIn(S, area, 'paint mixer') && !surely(S, area, 'paint mixer', mix, [1])) return false; if (S.rnd() < 0.85) kits(S, area, 'color cards', (w) => fixture(S, 'color cards', null, { w }), [1.3, 0.95, 0.65], [0.7, 0.55]);
    wallsOf(S, area, bays((w) => [wall(w), 'paint shelves'], 0.75, 1.7)); floorOf2(S, area, []); return surely(S, area, 'paint shelves', wall, [1.3, 1.0, 0.75]);
  });
  const keyCutting = antiqueFloor((S, area, layout) => { void layout; const k = (w) => fixture(S, 'key machine', null, { w }); let p = null; for (const f of [0.75, 0.6, 0.5]) p = p || onWallKit(S, area, 'key machine', k(0.95), { front: f }) || onWallKit(S, area, 'key machine', k(0.64), { front: f }); if (!p && !atFloor(S, area, () => [k(0.7), 'key machine'], [0.6, 0.5])) return false; if (p) p.must = true; const r = surely(S, area, 'key board', (w) => fixture(S, 'key board', null, { w }), [1.05, 0.8, 0.62]); wallsOf(S, area, boardBays(S, 'tool wall')); floorOf2(S, area, []); return r; });
  const pipesWire = wallAnd('pipe shelves', (S) => stock(S, 'pipe shelves', tall4(S)), { mix: (S, area) => (/reels/.test(area.layout) ? mixBays(stock(S, 'pipe shelves', tall4(S)), bays((w) => [fixture(S, 'wire spools', null, { w, h: Math.min(S.H - 0.3, 2.15) }), 'wire spools'], 1.02, 1.6)) : stock(S, 'pipe shelves', tall4(S))), deep: 0.58, what: 'fittings' });
  const seeds = (S) => () => [fixture(S, 'seed rack'), 'seed rack'], soil = (S, area) => single(S, area, () => [fixture(S, 'soil bags'), 'soil bags']);
  const gardenCorner = antiqueFloor((S, area, layout) => {
    const mid = () => { for (const g of [0.85, 0.65, 0.5]) if (hasIn(S, area, 'seed rack') || midst(S, area, single(S, area, seeds(S)), g)) return true; return false; }, walls = () => wallsOf(S, area, boardBays(S, 'garden tools'), { what: 'the tools' });
    if (/seeds/.test(layout)) { mid(); walls(); } else if (!S.attempt(() => { walls(); return hasIn(S, area, 'garden tools') && mid(); })) { mid(); walls(); }
    spread(S, area, soil(S, area), 0.8, { max: some(1, area, 9), loose: true }); floorOf2(S, area, [upTo(2, soil(S, area)), upTo(1, single(S, area, giftTable(S, ['pots'], 1.0)))]);
    return surely(S, area, 'garden tools', (w) => fixture(S, 'garden tools', null, { w }), [1.4, 1.1, 0.85]) && (hasIn(S, area, 'seed rack') || surely(S, area, 'seed rack', () => seeds(S)()[0], [1]));
  });
  const housewares = wallAnd('houseware shelves', (S) => stock(S, 'houseware shelves', tall4(S)), { table: (S, area) => single(S, area, giftTable(S, ['housewares'], 1.2)) });
  const stove = (S, look) => { const k = look || deal(S, 'stoves', ['iron', 'enamel', 'pellet', 'kettle', 'iron', 'gas']); return [stocked(inHouse(S, S.make('stove on show', null, { look: [k] }, null, k)), nth(S)), 'stove on show']; };
  const stovesGrills = antiqueFloor((S, area, layout) => {
    const one = { w: 0.76, d: 0.72, seats: 1, put: (x, y, a) => { let q = stove(S); while (q[0].look === 'gas') q = stove(S); return stood(S, area, q[0], q[1], x, y, a); } }; let n = 0;
    if (/row/.test(layout)) for (const f of [0.85, 0.65]) for (let i = 0; i < 6; i++) { const q = stove(S); if (onWallKit(S, area, q[1], q[0], { front: f })) n++; } else n += spread(S, area, one, 0.85, { stag: true, max: 4 });
    n += spread(S, area, one, 0.8, { max: Math.max(1, some(1, area, 6) - n) }); wallsOf(S, area, shelf(S, 'hardware wall', IRONWARE)); floorOf2(S, area, [one, upTo(1, soil(S, area))]); return n || surely(S, area, 'stove on show', () => stove(S, 'iron')[0], [1]);
  });
  const lumberRoom = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'lumber rack', null, { w }); let n = 0; if (/saw/.test(layout)) atFloor(S, area, () => [fixture(S, 'saw'), 'saw'], [0.9, 0.75]);
    for (const f of [1.0, 0.8, 0.65]) for (let i = 0; i < 6; i++) { if (!kits(S, area, 'lumber rack', mk, [2.6, 2.1, 1.7, 1.4, 1.25], f, !n) || !passable(S)) break; n++; } floorOf2(S, area, []); (S.bays = S.bays || {})[area.id] = [shelf(S, 'hardware wall', ['hardware', 'plumbing']), {}]; return n;
  });
  const cuttingShop = shopRoom('repair bench', (S, area) => { kits(S, area, 'key machine', (w) => fixture(S, 'key machine', null, { w }), [0.95, 0.65], 0.6); kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [0.9, 0.7], 0.55); });

  // pharmacies
  const REMEDY = ['medicine', 'remedies', 'medicine', 'beauty', 'remedies'], medShelf = (S) => (w) => fixture(S, 'medicine shelves', null, { w, h: tallH(S), d: 0.38 }), remedies = (S) => shelf(S, 'remedy shelves', REMEDY, { d: 0.38 });
  const pharmacyCounter = antiqueFloor((S, area, layout) => {
    const r = staffLine(S, area, { obj: 'pharmacy counter', mk: (w) => fixture(S, 'pharmacy counter', null, { w: Math.max(1.4, w), d: 0.8 }), lo: 1.45, most: Math.min(6.4, 2.2 + (S.W * S.D) / 34), doors: ['dispensary'], goods: { mk: medShelf(S), role: 'medicine shelves' }, window: 'pharmacy' }); void layout; if (!r) return false;
    if (!hasIn(S, area, 'medicine shelves') && !surely(S, area, 'medicine shelves', medShelf(S), [1.4, 1.0, 0.75])) return false; wallsOf(S, area, remedies(S)); floorOf2(S, area, []); return true;
  });
  const dispensary = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const win = driveOf(S, area), bench = (w) => S.make('dispensing bench', area, null, { w, d: 0.62 }), L = longer(S, area); if (win && !driveUnit(S, area, win, 'pharmacy')) return false;
    let p = null; if (/middle/.test(area.layout) && Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 3.2) { const sp = bench(1.6), g = backs(S, area, () => sp, 'dispensing bench'); p = central(S, area, { ...g, put: (x, y, a) => { const q = g.put(x, y, a); if (q) q.must = true; return q; } }, 0.85); }
    if (!p && !kits(S, area, 'dispensing bench', bench, [2.4, 1.8, 1.4, 1.2], [0.85, 0.7, 0.6], true)) return false; if (!kit(S, area, L.slice().reverse(), 'hand sink', S.make('hand sink', area), { front: 0.55, must: true }) && !kit(S, area, L, 'hand sink', S.make('hand sink', area), { front: 0.4, must: true })) return false;
    if (!kits(S, area, 'medicine shelves', medShelf(S), [1.5, 1.2, 0.9, 0.72], [0.75, 0.6], true)) return false; kits(S, area, 'medicine fridge', () => S.make('medicine fridge', area), [0], [0.65, 0.5]); for (let i = 0; i < 8; i++) if (!kits(S, area, 'medicine shelves', medShelf(S), [1.6, 1.2, 0.9, 0.72], 0.7)) break; return true;
  };
  const medicineAisles = aisles('remedy shelves', REMEDY, 'medicine aisle', REMEDY);
  const apothecary = wallAnd('apothecary drawers', (S) => stock(S, 'apothecary drawers', { h: 2.05, d: 0.4 }, 0.95, 1.8), { mix: (S) => mixBays(stock(S, 'apothecary drawers', { h: 2.05, d: 0.4 }, 0.95, 1.8), remedies(S)), table: (S, area) => single(S, area, giftTable(S, ['remedies'], 1.05)), what: 'drawers', most: 1, ws: [1.4, 1.1, 0.95] });
  const soaps = wallAnd('beauty shelves', (S) => stock(S, 'beauty shelves', tall4(S)), { table: (S, area) => single(S, area, giftTable(S, ['beauty'], 1.2)) });
  const care = (S, k) => stocked(inHouse(S, S.make('care aids', null, { look: [k] }, null, k)), nth(S));
  const homeCare = antiqueFloor((S, area, layout) => {
    const l = S.shuffle(['walkers', 'canes']); let n = 0; if (/chair/.test(layout)) n += atFloor(S, area, () => [care(S, 'chair'), 'care aids'], [0.75, 0.6]) ? 1 : 0; for (const k of [...l, 'chair']) if (n < 3 && onWallKit(S, area, 'care aids', care(S, k), { front: 0.6 })) n++;
    wallsOf(S, area, remedies(S)); floorOf2(S, area, [upTo(1, single(S, area, () => [care(S, 'chair'), 'care aids']))]); return n || surely(S, area, 'care aids', () => care(S, 'canes'), [1]);
  });
  const consultRoom = antiqueFloor((S, area, layout) => {
    const ch = S.make('client chair', null), tb = tinted(S, S.make('consulting table', null, null, { w: 1.0, d: 1.0 })); let r = null; for (const [f, b] of [[1, 2], [1, 1]]) { const s = satAt(S, area, () => tb, 'consulting table', ch, 'client chair', f, b); for (const g of /middle/.test(layout) ? [0.7, 0.5, 0.35] : [0.35]) r = r || central(S, area, s, g); r = r || placed(S, area, s, [0.4, 0.2, 0.08], byWall(area)); }
    if (!r) return false; for (const g of longer(S, area)) if (over1(S, area, g, (g.a + g.b) / 2, Math.min(1.4, g.len - 0.3), 1.0, 'prints')) break; floorOf2(S, area, []); return true;
  });

  // chain drugstores
  const FOOD = ['grocery', 'snacks', 'household', 'grocery', 'household', 'snacks', 'beauty'], SEASON = ['seasonal', 'seasonal', 'candies', 'playthings'], foods = (S) => shelf(S, 'store shelves', FOOD, { d: 0.38 });
  const endOut = (S, area) => backs(S, area, () => fixture(S, 'end display', { goods: deal(S, 'ends', ['seasonal', 'snacks', 'household']) }, { w: 0.9, h: 1.3, d: 0.42 }), 'end display');
  const storeRows = aisles('store shelves', FOOD, 'store shelves', FOOD);
  const storeAisles = (S, area) => { const ok = storeRows(S, area); if (ok) spread(S, area, upTo(1 + Math.floor(m2Of(area) / 50), endOut(S, area)), 0.95, { loose: true }); return ok; };
  // (glass doors, as many as the wall has room for)
  const coldDrinks = antiqueFloor((S, area, layout) => {
    const doors = (n) => S.size(fixture(S, 'cooler doors', { goods: deal(S, 'cold', ['drinks', 'dairy', 'drinks', 'cans']) }), { units: n, height: 2.12, depth: 0.78 }), ice = () => fixture(S, 'ice cream freezer'); let n = 0;
    if (/freezer/.test(layout) && m2Of(area) > 8) onWallKit(S, area, 'ice cream freezer', ice(), { front: 0.8 });
    for (const f of [1.1, 0.9, 0.7, 0.55]) for (let i = 0; i < 6; i++) { const p = tryKit(S, area, longer(S, area), 'cooler doors', [6, 5, 4, 3, 2].map(doors), { front: f }); if (!p) break; p.must = true; n++; if (f < 0.9) break; }
    if (!n) return false; wallsOf(S, area, foods(S)); floorOf2(S, area, [upTo(1, endOut(S, area))]); return true;
  });
  const selfCheckout = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'self checkout', null, { w: w || 1.36, d: 0.6 }), most = Math.min(6, 2 + Math.floor(m2Of(area) / 4)); let n = 0;
    if (/two and two/.test(layout)) n += 2 * spread(S, area, backs(S, area, () => mk(), 'self checkout'), 0.85, { max: Math.ceil(most / 2) });
    for (const f of [0.9, 0.75, 0.6]) while (n < most && onWallKit(S, area, 'self checkout', mk(), { front: f })) n++;
    if (!n) n += surely(S, area, 'self checkout', mk, [1.36]) ? 1 : 0; wallsOf(S, area, shelf(S, 'candy rack', ['candies', 'snacks'], { h: 1.45, d: 0.36 })); floorOf2(S, area, []); return n;
  });
  const beautyAisle = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'makeup wall', null, { w, h: 2.1, d: 0.42 }), most = 1 + Math.floor(m2Of(area) / 12), creams = shelf(S, 'beauty shelves', ['beauty'], { d: 0.38 }); let n = 0;
    for (const f of [1.0, 0.8, 0.6]) while (n < most && kits(S, area, 'makeup wall', mk, [2.35, 1.86, 1.4, 0.94], f, !n)) n++;
    if (!n && !surely(S, area, 'makeup wall', mk, [1.4, 0.94])) return false;
    if (/aisle/.test(layout) && m2Of(area) > 11) for (const w of [1.8, 1.3, 0.9]) if (spread(S, area, twin(S, area, 'beauty shelves', ['beauty'], w, S.islandH || 1.35), 0.9, { max: some(1, area, 12) })) break;
    wallsOf(S, area, creams); floorOf2(S, area, [twin(S, area, 'beauty shelves', ['beauty'], 0.9, S.islandH || 1.35)]); return surely(S, area, 'beauty shelves', (w) => fixture(S, 'beauty shelves', { goods: 'beauty' }, { w, h: tallH(S), d: 0.38 }), [1.3, 1.0, 0.75]);
  });
  const candySnacks = antiqueFloor((S, area, layout) => {
    const mk = ['candies', 'snacks', 'candies'], low = (w) => twin(S, area, 'candy rack', mk, w, 1.3); let n = 0; const mid = () => { for (const w of [1.8, 1.3, 0.9]) if ((n += spread(S, area, low(w), 0.9, { max: some(1, area, 7) }))) break; };
    if (/middle/.test(layout)) mid(); wallsOf(S, area, shelf(S, 'candy rack', mk, { d: 0.38 })); if (!hasIn(S, area, 'candy rack')) mid(); floorOf2(S, area, [low(0.9), upTo(1, endOut(S, area))]);
    return hasIn(S, area, 'candy rack') || surely(S, area, 'candy rack', (w) => fixture(S, 'candy rack', null, { w, h: 1.4, d: 0.38 }), [1.3, 0.9, 0.72]);
  });
  const seasonRows = aisles('seasonal shelves', SEASON, 'seasonal shelves', SEASON), seasonTables = wallAnd('seasonal shelves', (S) => shelf(S, 'seasonal shelves', SEASON, { d: 0.38 }), { table: (S, area) => endOut(S, area), when: /table/, what: 'the season', most: 2 });
  const seasonal = (S, area) => (/table/.test(V.layoutsOf(S, area)[0]) ? seasonTables : seasonRows)(S, area);
  // gas station stores (js/furnish-gas.js)
  const SNACKS = ['snacks', 'candies', 'snacks', 'grocery', 'snacks', 'candies', 'household'], snackBays = (S) => shelf(S, 'snack shelves', SNACKS, { d: 0.38 });
  const snackRun = aisles('snack shelves', SNACKS, 'snack shelves', SNACKS);
  const snackAisles = (S, area) => { const ok = snackRun(S, area); if (ok) spread(S, area, upTo(1 + Math.floor(m2Of(area) / 45), endOut(S, area)), 0.95, { loose: true }); return ok; };
  // (the walls that back onto the walk-in first: its racks fill the doors from behind)
  const coldFirst = (S, area) => { const w = S.plan.areas.find((a) => a.kind === 'walk-in cooler'), on = (g) => { if (!w) return g.side === 's' ? 1 : 0; const [x, y] = S.at(g, (g.a + g.b) / 2, -0.25), r = w.rect; return x > r[0] - 0.1 && x < r[2] + 0.1 && y > r[1] - 0.1 && y < r[3] + 0.1 ? 1 : 0; }; return longer(S, area).sort((p, q) => on(q) - on(p) || q.len - p.len); };
  const coolerWall = antiqueFloor((S, area, layout) => {
    const doors = (n) => S.size(fixture(S, 'cooler doors', { goods: deal(S, 'cold', ['drinks', 'cans', 'drinks', 'dairy']) }), { units: n, height: 2.12, depth: 0.78 }), ice = () => fixture(S, 'ice cream freezer'); let n = 0;
    for (const f of [1.1, 0.9, 0.7, 0.55]) for (let i = 0; i < 6; i++) { const p = tryKit(S, area, coldFirst(S, area), 'cooler doors', [6, 5, 4, 3, 2].map(doors), { front: f }); if (!p) break; p.must = true; n++; if (f < 0.9) break; }
    if (!n) return false; if (/freezer/.test(layout) && !onWallKit(S, area, 'ice cream freezer', ice(), { front: 0.8 }) && m2Of(area) > 9) midst(S, area, single(S, area, () => [ice(), 'ice cream freezer']), 0.85);
    wallsOf(S, area, snackBays(S)); floorOf2(S, area, [upTo(1, endOut(S, area))]); return true;
  });
  // (racks of drinks down the walls, those behind the doors first; cases stacked where a wall is left)
  const runRoom = (S, area, obj, ws, most, fronts, must) => { let n = 0; for (const f of fronts) while (n < most) { const p = kits(S, area, obj, (w) => fixture(S, obj, null, { w }), ws, f, must || !n); if (!p) break; n++; } return n; };
  const walkIn = (S, area) => { const layout = (area.layout = V.layoutsOf(S, area)[0]), m2 = m2Of(area), most = /both/.test(layout) ? 9 : 1 + Math.ceil(m2 / 5); if (!runRoom(S, area, 'cooler racks', [2.5, 2.1, 1.7, 1.3, 1.0, 0.9], most, [0.8, 0.65, 0.5])) return false; runRoom(S, area, 'drink cases', [2.4, 1.8, 1.3, 0.92], 5, [0.7, 0.55]); return true; };
  const beerCave = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), beer = (w) => fixture(S, 'beer cases', null, { w }), mid = () => { for (const w of [2.2, 1.7, 1.3, 0.95]) for (const g of [0.95, 0.8]) if (midst(S, area, backs(S, area, () => beer(w), 'beer cases'), g)) return true; return false; }; if (/middle/.test(layout) && m2Of(area) > 11) S.attempt(() => mid() && passable(S));
    const n = runRoom(S, area, 'beer cases', [3.1, 2.5, 2.0, 1.5, 1.1, 0.92], 8, [0.95, 0.8, 0.65]); runRoom(S, area, 'cooler racks', [1.3, 0.9], 1, [0.8]); return n > 0 || hasIn(S, area, 'beer cases');
  };
  // drinks: one run of cabinets along a wall, the coffee first, then as much as fits; what is left over round the corner
  const drinkBar = antiqueFloor((S, area, layout) => {
    const X = [['coffee station', 1.25, 3.3], ['fountain machine', 1.22, 2.3], ['roller grill', 0.88, 1.4], ['doughnut case', 0.82, 1.5], ['slush machine', 0.88, 1.4]], mk = (o, w) => fixture(S, o, null, { w, d: 0.68 }), left = X.slice();
    const run = (g, a, b, front) => { let k = left.length; const L = b - a - 0.04; while (k && left.slice(0, k).reduce((q, o) => q + o[1] + 0.006, 0) > L) k--; if (!k) return false; const l = left.slice(0, k), lo = l.reduce((q, o) => q + o[1] + 0.006, 0), hi = l.reduce((q, o) => q + o[2] + 0.006, 0), t = Math.min(1, (L - lo) / Math.max(0.01, hi - lo)), len = lo + (hi - lo) * t; let u = /corner/.test(layout) ? a + 0.02 : (a + b - len) / 2;
      const group = `drinks ${area.id} ${setNo(S)}`; if (!S.attempt(() => { for (const [o, p, q] of l) { const w = p + (q - p) * t, pc = S.onWall(area, g, u + w / 2, mk(o, w), { role: o, group }); if (!pc || !S.clear(S.rect(g, u, u + w, 0.7, 0.7 + front))) return false; pc.must = true; u += w + 0.006; } return passable(S); })) return false; left.splice(0, k); return true; };
    for (const f of [1.0, 0.8, 0.6]) for (const g of longer(S, area)) { if (!left.length) break; for (const [a, b] of stretches(S, g, 0.72, f)) if (left.length && run(g, a, b, f)) break; }
    if (left.some((o) => o[0] === 'coffee station')) { if (!surely(S, area, 'coffee station', (w) => mk('coffee station', w), [1.8, 1.4, 1.22])) return false; left.shift(); }
    // (a big one: what the walls had no room for stands back to back on its floor)
    if (/island/.test(layout) && m2Of(area) > 12 && left.length) for (const [o, w] of left.slice(0, 1)) spread(S, area, upTo(1, backs(S, area, () => mk(o, w + 0.1), o)), 0.95);
    wallsOf(S, area, snackBays(S)); floorOf2(S, area, [upTo(1, endOut(S, area))]); return true;
  });
  // hot food under glass by a counter to pay at, made behind it
  const hotFood = antiqueFloor((S, area, layout) => {
    const back = longer(S, area).sort((a, b) => (b.side === 's') - (a.side === 's') || b.len - a.len), sink = S.make('hand sink', area), many = m2Of(area) > 20 ? 3 : 2;
    const behind = (sinks) => (g, a, b, group) => { let u = a + 0.02; const l = [], room = b - a - (sinks ? S.wide(sink) + 0.05 : 0), w = [1.8, 1.5, 1.2, 0.9, 0.7].find((v) => v <= room - 0.02); if (!w) return false; l.push([S.make('sandwich station', area, null, { w }), 'sandwich station']); if (sinks) l.push([sink, 'hand sink']); for (const [sp, role] of l) { const wd = S.wide(sp), p = S.onWall(area, g, u + wd / 2, sp, { role, group }); if (!p) return false; p.must = true; u += wd + 0.05; } return true; };
    const mk = (w, i) => (i === 0 ? tillOf(S, area, w) : fixture(S, 'warming case', null, { w, d: 0.66 })), lens = lensOf(S, area, 1.9, 1.7 * many).filter((v) => v > 1.88); let r = null;
    for (const sinks of [true, false]) r = r || served(S, area, { obj: 'warming case', mk, lo: 0.92, hi: 1.7, lens, turn: /corner/.test(layout) ? 1 : 0, walls: back, behind: behind(sinks), deep: 0.84 });
    if (!r || !hasIn(S, area, 'sandwich station')) return false;
    for (const p of S.L.pieces) if (p.area === area.id && p.role === 'warming case' && p.spec.family !== 'gasfix') p.role = 'checkout counter'; if (!hasIn(S, area, 'warming case')) return false;
    tillOn(S, area, 'checkout counter'); flavors(S, area, r.g, r.u0, r.u1, 'menu board'); wallsOf(S, area, snackBays(S)); floorOf2(S, area, [upTo(1, endOut(S, area))]); return hasIn(S, area, 'register');
  });
  const eatIn = antiqueFloor((S, area, layout) => { if (/ledge/.test(layout)) S.attempt(() => windowLedge(S, area)); area.layout = layout; const ok = sitTables(S, area, layout, [snackBays(S), {}]); return ok || (hasIn(S, area, 'window ledge') && surely(S, area, 'table', () => S.make('table', area), [0])); });
  const windowLedge = (S, area) => { const g = S.walls(area, false).filter((q) => q.side === 'n' && q.len > 1.4)[0]; if (!g) return false; const w = Math.min(3.4, g.len - 0.1), sp = S.size(S.make('window ledge', area), { w, d: 0.36 }), u = (g.a + g.b) / 2, grp = 'ledge ' + area.id, p = S.onWall(area, g, u, sp, { role: 'window ledge', group: grp, atWindow: true, free: true }); if (!p) return false; const v = S.deep(sp) - 0.08, was = S.L.pieces.length, n = stoolRow(S, area, grp, S.make('bar stool', area), 0.55)(S.at(g, u - w / 2 + 0.05, v), S.at(g, u + w / 2 - 0.05, v), g.n); for (const q of S.L.pieces.slice(was)) q.atWindow = true; return n >= 2; };
  const carGoods = (S, area) => fitWall('car supply shelves', 0.82, 1.9, { what: 'the oil' })(S, area);
  const travelGoods = antiqueFloor((S, area, layout) => {
    const rack = (w) => single(S, area, () => [fixture(S, 'travel goods rack', null, { w }), 'travel goods rack']); let n = 0; for (const w of [1.45, 1.2, 0.95]) if (!n) for (const g of [1.0, 0.8, 0.62]) if (!n) n += spread(S, area, rack(w), g, { max: some(1, area, 11) }); if (!n) return false;
    spread(S, area, single(S, area, spinner(S)), 0.85, { max: 1, loose: true }); wallsOf(S, area, shelf(S, /wall/.test(layout) ? 'store shelves' : 'snack shelves', ['household', 'snacks', 'household'], { d: 0.38 })); floorOf2(S, area, [upTo(1, endOut(S, area))]); return true;
  });
  // ---- a Japanese stand's sales room (js/fuel-carve-jp.js): where a driver waits, the drink machines, tires to buy
  // (sofas and low tables as in any lounge; where no such group fits, a love seat and a small table by its end)
  const driversLounge = (S, area) => {
    S.laid = S.laid || new Set(); S.laid.add(area.id); S.lost = cutOff(S); if (!S.windowed) sellWindow(S);
    lounge(S, area); const has = () => hasIn(S, area, 'sofa') && hasIn(S, area, 'low table');
    if (!has()) for (const kind of ['sofa', 'loveseat']) for (const front of [0.6, 0.45]) for (const g of longer(S, area)) for (const e of [1, -1]) if (!has()) S.attempt(() => {
      const so = S.make('sofa', area, { kind: [kind] }), tb = S.make('low table', area, { shape: ['round'] }, { W: 0.45, D: 0.45 }), sw = S.wide(so), tw = S.wide(tb), L = sw + 0.06 + tw, group = `lounge ${area.id} s`; if (g.len < L + 0.06) return false;
      for (const t of [0, 0.5, 1]) { const u = g.a + 0.03 + (g.len - L - 0.06) * t, us = e > 0 ? u + sw / 2 : u + L - sw / 2, ut = e > 0 ? u + L - tw / 2 : u + tw / 2; if (S.attempt(() => { const p = S.onWall(area, g, us, so, { role: 'sofa', group, atWindow: true }); if (!p) return false; p.must = true; const r = S.rect(g, us - 0.4, us + 0.4, S.deep(so) + 0.05, S.deep(so) + front); if (!S.clear(r)) return false; const q = S.put(area, tb, ...S.at(g, ut, 0.06 + S.deep(tb) / 2), 0, 0, { role: 'low table', group, atWindow: true }); if (!q) return false; q.must = true; S.keep.push(r); return passable(S); })) return true; } return false; });
    if (!has()) return false; wallsOf(S, area, shelf(S, 'store shelves', ['household', 'snacks'], { d: 0.38 })); greenBy(S, area); floorOf2(S, area, []); return true;
  };
  const drinkMachines = antiqueFloor((S, area, layout) => {
    const mk = (kind) => () => S.make('drink machine', area, { kind: [kind], bin: ['no'], lit: ['yes'] }), most = Math.max(1, Math.min(3, Math.floor(m2Of(area) / 1.7))), l = /coffee/.test(layout) && most > 1 ? ['coffee', 'drinks', 'drinks'] : ['drinks', 'drinks', 'coffee']; let n = 0;
    for (const k of l.slice(0, most)) for (const f of [0.9, 0.7, 0.55]) { const p = kit(S, area, longer(S, area), 'drink machine', [mk(k)()], { front: f, must: !n }); if (p) { n++; break; } }
    if (!n) return false; wallsOf(S, area, snackBays(S)); floorOf2(S, area, []); return true;
  });
  const tiresForSale = antiqueFloor((S, area, layout) => { const mk = (w) => S.make('car tire rack', area, null, { w }); if (!surely(S, area, 'car tire rack', mk, [2.4, 2, 1.6, 1.3, 1.1])) return false; for (let i = 0; i < 3; i++) if (!kits(S, area, 'car tire rack', mk, [2.4, 1.8, 1.4, 1.1], [0.8, 0.65])) break; if (/supplies/.test(layout)) kits(S, area, 'car supply shelves', (w) => fixture(S, 'car supply shelves', null, { w }), [1.4, 0.95], [0.75]); wallsOf(S, area, fitUp(S, 'car supply shelves', 0.82, 1.8)); floorOf2(S, area, []); return true; });
  const GASWORKS = { 'customer lounge': driversLounge, 'drink machines': drinkMachines, 'tires for sale': tiresForSale, 'cooler wall': coolerWall, 'walk-in cooler': walkIn, 'beer cave': beerCave, 'hot food counter': hotFood, 'coffee and fountain': drinkBar, 'eat-in seats': eatIn, 'car supplies': carGoods, "travelers' goods": travelGoods, 'snack aisles': snackAisles };
  // (the desk with its clerk behind, the kiosks where people print their own)
  const photoCounter = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'photo desk', null, { w, d: 0.7 }), kiosk = () => S.make('photo kiosk', area);
    const kio = () => kits(S, area, 'photo kiosk', kiosk, [0], [0.8, 0.65, 0.5], true) || atFloor(S, area, () => [kiosk(), 'photo kiosk'], [0.7, 0.55, 0.45]);
    // (a shorter desk rather than no kiosk by it)
    const both = (most, turn) => S.attempt(() => !!served(S, area, { obj: 'photo desk', mk, lo: 1.3, hi: 2.6, lens: lensOf(S, area, 1.3, most), turn }) && !!kio());
    if (!both(2.6, /corner/.test(layout) && m2Of(area) > 9 ? 1 : 0) && !both(1.9, 0) && !both(1.4, 0) && !S.attempt(() => !!kio() && !!served(S, area, { obj: 'photo desk', mk, lo: 1.3, hi: 2.6, lens: [1.5, 1.32] }))) return false;
    if (m2Of(area) > 9) kits(S, area, 'photo kiosk', kiosk, [0], 0.7);
    wallsOf(S, area, foods(S)); floorOf2(S, area, []); return true;
  });
  const clinic = antiqueFloor((S, area, layout) => {
    const tb = [1.94, 1.8].map((w) => S.make('exam table', area, null, { w, d: 0.68 })), g = /corner/.test(layout) ? longer(S, area).slice().reverse() : longer(S, area), sink = S.make('hand sink', area); let p = null;
    for (const f of [0.85, 0.7, 0.55]) p = p || kit(S, area, g, 'exam table', tb, { front: f, must: true }); if (!p) return false;
    if (!kits(S, area, 'hand sink', () => sink, [0], [0.55, 0.42], true)) return false;
    for (const o of ['desk chair', 'client chair']) kits(S, area, o, () => S.make(o, null), [0], [0.45, 0.3]);
    for (const w of longer(S, area)) if (over1(S, area, w, (w.a + w.b) / 2, Math.min(1.2, w.len - 0.3), 1.35, 'prints')) break; floorOf2(S, area, []); return true;
  });

  // bait and tackle
  const tank = (S) => (w) => fixture(S, 'bait tank', null, { w, d: 0.68 }), LURES = ['fishing', 'lures', 'fishing'], tackleBays = (S) => shelf(S, 'tackle shelves', LURES, { d: 0.38 }), lureBays = (S) => boardBays(S, 'lure wall'), binsOf2 = (S, area, w = 1.2) => ware(S, area, 'lure bins', w);
  const baitTanks = antiqueFloor((S, area, layout) => {
    const t3 = bays((w) => [tank(S)(w), 'bait tank'], 1.35, 2.2); let n = 0; if (/row/.test(layout) && m2Of(area) > 8) n = spread(S, area, backs(S, area, () => tank(S)(1.5), 'bait tank'), 0.95, { max: some(1, area, 20) });
    const most = 2 + Math.floor((S.W * S.D) / 45); wallsOf(S, area, (i, room) => (S.L.pieces.filter((p) => p.role === 'bait tank' && p.area === area.id).length < most && t3(i, room)) || tackleBays(S)(i, room), { deep: 0.8, what: 'the tanks' });
    surely(S, area, 'bait tank', tank(S), [1.6, 1.3]); kits(S, area, 'bait fridge', () => S.make('bait fridge', area), [0], 0.7); floorOf2(S, area, [upTo(1, binsOf2(S, area, 1.0))]); return n || hasIn(S, area, 'bait tank');
  });
  const rodsReels = antiqueFloor((S, area, layout) => {
    const wall = (S.rodWall = S.rodWall || S.pick(['wall', 'slant'])), free = (S.rodFree = S.rodFree || S.pick(['round', 'barrel'])), rods = bays((w) => [S.size(fixture(S, 'fishing rods', { look: wall }, null, wall), { w, d: wall === 'wall' ? 0.33 : 0.48 }), 'fishing rods'], 1.02, 1.7), one = single(S, area, () => [S.size(fixture(S, 'fishing rods', { look: free }, null, free), { w: 0.66, d: 0.66 }), 'fishing rods']), rc = single(S, area, () => [caseOf1(S, 'reel case', 1.3), 'reel case']); let i = 0, n = 0;
    const walls = () => wallsOf(S, area, (j, room) => (room > 1.1 && i++ % 3 !== 2 ? rods(j, room) : lureBays(S)(j, room)), { deep: 0.56, what: 'the rods' });
    if (/middle/.test(layout)) { n += spread(S, area, one, 0.8, { max: some(1, area, 12) }); walls(); spread(S, area, rc, 0.85, { max: 1 }); } else { walls(); n += spread(S, area, rc, 0.9, { max: 1 + Math.floor(m2Of(area) / 26) }); }
    if (!hasIn(S, area, 'fishing rods')) n += spread(S, area, one, 0.6, { max: 1 }); floorOf2(S, area, [upTo(3, one), upTo(1, rc)]); return hasIn(S, area, 'fishing rods') || surely(S, area, 'fishing rods', () => S.size(fixture(S, 'fishing rods', { look: free }, null, free), { w: 0.62, d: 0.62 }), [1]);
  });
  const luresWall = wallAnd('lure wall', lureBays, { table: (S, area) => binsOf2(S, area), what: 'lures' });
  const tackleAisles = aisles('tackle shelves', LURES, 'tackle shelves', LURES);
  const flyBench = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'fly bench', null, { w }); let p = null; if (/window/.test(layout)) for (const w of [1.6, 1.3]) p = p || tryKit(S, area, streetSide(S, area), 'fly bench', mk(w), { front: 0.8 }); if (p) p.must = true; p = p || workAt(S, area, 'fly bench', null, [1.6, 1.4, 1.2], false) || surely(S, area, 'fly bench', mk, [1.3, 1.2]); if (p) wallsOf(S, area, mixBays(lureBays(S), tackleBays(S))); floorOf2(S, area, []); return p; });
  const trapOf = (S) => { const k = deal(S, 'traps', ['lobster', 'buoys', 'crab', 'lobster', 'eel']); return [stocked(inHouse(S, S.make('traps on show', null, { look: [k] }, { w: 1.1 }, k)), nth(S)), 'traps on show']; };
  const netsTraps = antiqueFloor((S, area, layout) => {
    const nets = boardBays(S, 'net rack'); let i = 0; wallsOf(S, area, (j, room) => (/hung/.test(layout) && i++ % 2 ? nets(j, room) : room > 1.2 ? trapOf(S) : nets(j, room)), { deep: 0.68, what: 'the traps' }); const one = { w: 1.14, d: 0.64, seats: 1, put: (x, y, a) => { const q = trapOf(S); return stood(S, area, q[0], q[1], x, y, a); } };
    spread(S, area, one, 0.85, { max: some(0, area, 10) }); floorOf2(S, area, [upTo(2, one)]); return hasIn(S, area, 'traps on show') || surely(S, area, 'traps on show', (w) => S.size(trapOf(S)[0], { w }), [1.1, 0.95]);
  });
  const iceDrinks = antiqueFloor((S, area, layout) => { void layout; let n = 0; const f = () => fixture(S, 'drinks fridge'), ice = (w) => fixture(S, 'ice chest', null, { w }); for (const fr of [0.8, 0.6, 0.5]) if (!n && onWallKit(S, area, 'drinks fridge', f(), { front: fr })) n++; if (!n && !atFloor(S, area, () => [f(), 'drinks fridge'], [0.6, 0.5])) return false; for (const w of [1.6, 1.25, 0.95]) if (!hasIn(S, area, 'ice chest')) onWallKit(S, area, 'ice chest', ice(w), { front: 0.6 }); onWallKit(S, area, 'drinks fridge', f(), { front: 0.6 }); wallsOf(S, area, lureBays(S)); floorOf2(S, area, []); return true; });
  const rodShop = shopRoom('repair bench', (S, area) => { kits(S, area, 'fishing rods', (w) => S.size(fixture(S, 'fishing rods', { look: 'wall' }, null, 'wall'), { w, d: 0.33 }), [1.5, 1.05], 0.6); kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [0.9, 0.7], 0.55); });
  const baitRoom = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; if (!kits(S, area, 'bait tank', tank(S), [2.2, 1.8, 1.5, 1.3], [0.85, 0.7, 0.6], true) || !kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], [0.55, 0.42], true)) return false; for (let i = 0; i < (/both/.test(area.layout) ? 3 : 1); i++) if (!kits(S, area, 'bait tank', tank(S), [2.0, 1.6, 1.3], 0.75)) break;
    kits(S, area, 'bait fridge', () => S.make('bait fridge', area), [0], 0.6); for (let i = 0; i < 3; i++) if (!kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.2, 0.9, 0.7], 0.6)) break; return true;
  };

  // what each of them stands on what is left of its walls and its floor, puts on its tables, shows in its windows
  // an ice cream shop's deli: meats and salads under glass, the sandwiches made behind it
  const deliCase = (S) => (w) => fixture(S, 'deli case', null, { w, d: 0.86 });
  const chips = (S) => shelf(S, 'chip rack', ['snacks'], { d: 0.36, max: 1.4 }), pickles = (S, area) => single(S, area, () => [fixture(S, 'pickle barrel'), 'pickle barrel']);
  const deliCounter = antiqueFloor((S, area, layout) => {
    const back = longer(S, area).sort((a, b) => (b.side === 's') - (a.side === 's') || b.len - a.len), sink = S.make('hand sink', area);
    const behind = (sinks) => (g, a, b, group) => { let u = a + 0.02; const l = [], room = b - a - (sinks ? S.wide(sink) + 0.05 : 0), w = [1.8, 1.5, 1.2, 0.9, 0.7].find((v) => v <= room - 0.02); if (!w) return false; l.push([S.make('sandwich station', area, null, { w }), 'sandwich station']); if (sinks) l.push([sink, 'hand sink']); for (const [sp, role] of l) { const wd = S.wide(sp), p = S.onWall(area, g, u + wd / 2, sp, { role, group }); if (!p) return false; p.must = true; u += wd + 0.05; } return true; };
    let r = null;
    for (const sinks of [true, false]) r = r || served(S, area, { obj: 'deli case', mk: deliCase(S), lo: 1.1, hi: 2.4, lens: lensOf(S, area, 1.3, Math.min(4.8, 1.8 + (S.W * S.D) / 55)), turn: /corner/.test(layout) ? 1 : 0, walls: /back/.test(layout) ? back : null, behind: behind(sinks), deep: 0.84 });
    if (!r || !hasIn(S, area, 'sandwich station')) return false;
    tillOn(S, area, 'deli case'); flavors(S, area, r.g, r.u0, r.u1, 'menu board');
    wallsOf(S, area, mixBays(chips(S), jars(S))); floorOf2(S, area, [upTo(1, pickles(S, area)), upTo(1, candyTable(S, area, 1.1))]); return hasIn(S, area, 'register');
  });
  const sandwichKitchen = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const W = wallOrder(S, area, area.layout), m2 = m2Of(area);
    const all = (l) => l.every((f) => !!f()), sink = () => kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], [0.6, 0.45], true), cold = () => kits(S, area, 'reach-in', (w) => S.make('reach-in', area, null, { w }), [1.4, 0.8, 0.7], [0.75, 0.6], true), top = () => kits(S, area, 'worktable', (w) => S.make('worktable', area, { splash: ['splash'] }, { w }), [1.8, 1.5, 1.2, 0.9, 0.7], [0.75, 0.6], true);
    if (![[cold, top, sink], [sink, cold, top], [top, sink, cold]].some((l) => S.attempt(() => all(l)))) return false;
    if (m2 > 8) kit(S, area, W, 'dish sink', sizes(S, 'dish sink', area, null, [1.7, 1.5]), { front: 0.65 }); racks(S, area, W, ['pantry', 'dishes'], 'kitchen', 1 + Math.floor(m2 / 9)); if (m2 > 14) kits(S, area, 'worktable', (w) => S.make('worktable', area, null, { w }), [1.5, 1.2], 0.7); return true;
  };
  const chipsPickles = antiqueFloor((S, area, layout) => { if (/barrel/.test(layout)) placed(S, area, pickles(S, area), [0.7, 0.5], byWall(area)); wallsOf(S, area, chips(S)); floorOf2(S, area, [upTo(1, pickles(S, area))]); return surely(S, area, 'chip rack', (w) => fixture(S, 'chip rack', null, { w, h: tallH(S), d: 0.36 }), [1.4, 1.1, 0.8]); });

  // fudge: slabs under glass, turned on marble where the street can see; caramel corn; candy boxed to take home
  const fudgeCounter = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'fudge case', null, { w, d: 0.6 }), jar = (w) => fixture(S, 'candy jars', { goods: deal(S, 'by the fudge', ['sweets', 'jars']) }, { w, h: tallH(S), d: 0.36 }), door = S.plan.doors[0];
    const walls = /facing/.test(layout) ? longer(S, area).sort((a, b) => (b.side === 's') - (a.side === 's') || b.len - a.len) : null, o = { obj: 'fudge case', mk, lo: 1.0, hi: 2.0, lens: lensOf(S, area, 1.0, Math.min(4.6, 1.7 + (S.W * S.D) / 50)), turn: /corner/.test(layout) ? 1 : 0, walls }, board = S.rnd() < 0.5;
    const r = board ? served(S, area, Object.assign({ behind: alongWall(S, area, (w) => S.make('worktable', area, { splash: ['splash'] }, { w, d: 0.61 }), 'worktable', 0.7, 2.0), deep: 0.66 }, o)) : served(S, area, Object.assign({ behind: alongWall(S, area, jar, 'candy jars', 0.75, 1.6), deep: 0.42 }, o)); void door;
    if (r && board) { const sp = S.make('fudge board', null), f = S.L.fp(sp), k = Math.max(1, Math.min(3, Math.floor((r.u1 - r.u0) / (S.wide(sp) + 0.5)))); for (let i = 0; i < k; i++) S.onWall(area, r.g, r.u0 + ((r.u1 - r.u0) * (i + 0.5)) / k, stocked(sp, nth(S)), { role: 'fudge board', z: 1.85 - (f.mn[2] + f.mx[2]) / 2, off: 0, hung: true, free: true }); } if (r && !S.plan.areas.some((a) => a.kind === 'checkout')) tillOn(S, area, 'fudge case');
    wallsOf(S, area, mixBays(jars(S), candyBays(S)), { deep: 0.56 }); floorOf2(S, area, [upTo(2, candyTable(S, area, 1.1)), upTo(1, barrel(S, area))]); return r || surely(S, area, 'fudge case', mk, [1.5, 1.2, 1.0]);
  });
  const fudgeMaking = antiqueFloor((S, area, layout) => {
    const tb = (w) => single(S, area, () => [fixture(S, 'fudge table', null, { w }), 'fudge table']), kettles = () => kits(S, area, 'candy kettle', (w) => fixture(S, 'candy kettle', null, { w }), [1.0, 0.85, 0.76], [0.8, 0.65, 0.5], true);
    const table = () => { for (const w of [1.8, 1.5, 1.3]) for (const g of [0.75, 0.6, 0.5]) { const r = /window/.test(layout) ? placed(S, area, tb(w), [g], byStreet(S, area)) : central(S, area, tb(w), g); if (r) { r.p.must = true; return r; } } return kits(S, area, 'fudge table', (w) => fixture(S, 'fudge table', null, { w }), [1.6, 1.3], [0.75, 0.6], true); };
    if (!S.attempt(() => kettles() && table()) && !S.attempt(() => table() && kettles())) return false;
    kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], [0.6, 0.45]); if (m2Of(area) > 12) kits(S, area, 'candy kettle', (w) => fixture(S, 'candy kettle', null, { w }), [0.85, 0.76], 0.7); if (m2Of(area) > 9) kits(S, area, 'worktable', (w) => S.make('worktable', area, { splash: ['splash'] }, { w }), [1.5, 1.2, 0.9], 0.65);
    (S.bays = S.bays || {})[area.id] = [jars(S), {}]; floorOf2(S, area, m2Of(area) > 18 ? [upTo(1, tb(1.5))] : []); return true;
  });
  const caramelCorn = antiqueFloor((S, area, layout) => {
    const sp = fixture(S, 'popcorn kettle'), one = single(S, area, () => [sp, 'popcorn kettle']); let p = null;
    if (/facing/.test(layout)) { const r = placed(S, area, one, [0.7, 0.55], byStreet(S, area)); p = r && r.p; }
    p = p || kits(S, area, 'popcorn kettle', () => sp, [0], [0.8, 0.65, 0.5], true) || atFloor(S, area, () => [sp, 'popcorn kettle'], [0.6, 0.45]); if (p) p.must = true;
    wallsOf(S, area, shelf(S, 'candy jars', ['sweets'], { key: 'corn' })); floorOf2(S, area, [upTo(1, barrel(S, area)), upTo(1, candyTable(S, area, 1.0))]); return !!p;
  });
  const boxedCandy = antiqueFloor((S, area, layout) => { const next = shelf(S, 'boxed candy shelf', ['sweets'], { max: 1.6 }); if (/table/.test(layout)) midst(S, area, candyTable(S, area, 1.2), 0.85); wallsOf(S, area, next); floorOf2(S, area, [upTo(2, candyTable(S, area, 1.1)), upTo(1, barrel(S, area))]); return surely(S, area, 'boxed candy shelf', (w) => fixture(S, 'boxed candy shelf', null, { w, h: tallH(S), d: 0.4 }), [1.4, 1.1, 0.8]); });

  // ---- studios: a dance room's mirrors and barres, its floor left bare ----
  // one thing shoulder to shoulder along the clear part of a wall
  const alongAll = (S, area, g, obj, mk, lo, hi, o = {}) => { let n = 0; const e = o.end != null ? o.end : 0.04; for (const [a0, b0] of [[g.a + e, g.b - e]]) { const L = b0 - a0; if (L < lo) continue; const k = Math.max(1, Math.ceil(L / hi - 1e-6)), w = L / k; for (let i = 0; i < k; i++) { const p = S.onWall(area, g, a0 + w * (i + 0.5), mk(w - 0.003), { role: obj, off: 0.004, group: `${obj} ${area.id} ${g.side}` }); if (p) { p.must = true; n++; } } } return n; };
  const danceRoom = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), at = door ? door.at : [0, 0], W = S.walls(area), by = {}, small = area.kind === 'small studio';
    for (const g of W) by[g.side] = (by[g.side] || 0) + g.len;
    const far = (s) => { const [x0, y0, x1, y1] = area.rect; return { n: at[1] - y0, s: y1 - at[1], w: at[0] - x0, e: x1 - at[0] }[s]; }, whole = (s) => Math.max(...W.filter((g) => g.side === s).map((g) => g.len)), sides = Object.keys(by), long = (s) => whole(s), across = sides.slice().sort((a, b) => far(b) - far(a) || long(b) - long(a)), down = sides.slice().sort((a, b) => long(b) - long(a));
    const first = /across/.test(layout) ? across.find((s) => long(s) > 2.4) || down[0] : down[0], faces = [first].concat(/two/.test(layout) ? [down.find((s) => s !== first && ('ns'.includes(s) !== 'ns'.includes(first)) && long(s) > 1.6)].filter(Boolean) : []);
    const M = (w) => fixture(S, 'mirror wall', null, { w, h: Math.min(2.4, S.H - 0.45) }), B = (w) => fixture(S, 'barre', null, { w }); let n = 0, b = 0;
    // (the speakers have their corner by the mirrors before anything)
    const sp = S.size(fixture(S, 'studio speakers'), {}), sw = S.wide(sp), sd = S.deep(sp), front = W.filter((g) => g.side === first).sort((p, q) => q.len - p.len)[0], cut = [0, 0]; let heard = 0;
    if (front && (!small || S.rnd() < 0.5)) for (const e of [-1, 1]) { if (front.len < 3.4 || sd > 0.8) break; const u = e < 0 ? front.a + sw / 2 + 0.06 : front.b - sw / 2 - 0.06, p = S.onWall(area, front, u, sp, { role: 'studio speakers', off: 0.03 }); if (p) { p.must = true; heard++; cut[e < 0 ? 0 : 1] = sw + 0.12; } }
    if (!small && !heard) for (const g of W) for (const u of [g.a + sw / 2 + 0.06, g.b - sw / 2 - 0.06]) if (!heard && g !== front) { const p = S.onWall(area, g, u, sp, { role: 'studio speakers', off: 0.03 }); if (p) { p.must = true; heard++; g.taken = [u - sw / 2 - 0.06, u + sw / 2 + 0.06]; } }
    // (a piano for the class, in the corner across from the mirrors)
    let piano = null; if (!small && m2Of(area) > 45 && S.rnd() < 0.5) { const q = S.make('studio piano', area), bn = S.L.roll('livinggoods', 'colonial', { kind: ['pianobench'], finish: [q.finish] }), pw = S.wide(q); for (const g of W.filter((v) => !faces.includes(v.side)).sort((a, c) => c.len - a.len)) for (const u of [g.a + pw / 2 + 0.12, g.b - pw / 2 - 0.12]) if (!piano && g.len > pw + 1.6 && !g.taken) S.attempt(() => { const p = S.onWall(area, g, u, q, { role: 'studio piano', group: 'piano ' + area.id }); if (!p) return false; const d = (S.deep(q) + S.deep(bn)) / 2 + 0.12, c = S.put(area, bn, p.x + g.n[0] * d, p.y + g.n[1] * d, p.a, 0, { role: 'piano bench', group: 'piano ' + area.id }); if (!c) return false; p.must = true; p.group = 'piano ' + area.id; piano = p; g.taken = [u - pw / 2 - 0.08, u + pw / 2 + 0.08]; return true; }); }
    const left = (g) => (g === front ? [[g.a + cut[0], g.b - cut[1]]] : g.taken ? [[g.a, g.taken[0]], [g.taken[1], g.b]] : [[g.a, g.b]]).filter(([p, q]) => q - p > 0.8).map(([p, q]) => Object.assign({}, g, { a: p, b: q, len: q - p }));
    for (const g of W.filter((q) => faces.includes(q.side)).flatMap(left)) n += alongAll(S, area, g, 'mirror wall', M, 0.8, 2.4);
    for (const g of W.filter((q) => !faces.includes(q.side)).flatMap(left)) b += alongAll(S, area, g, 'barre', B, 1.0, 3.1, { end: 0.18 });
    // (windows on the street: a barre under none of them, one more on the wall round the door's side; else one before the mirrors)
    if (!b) for (const g of W) for (const q of left(g)) if (!b) b += alongAll(S, area, q, 'barre', B, 1.0, 3.1, { end: 0.12 });
    if (!small && m2Of(area) > 40 && S.rnd() < 0.55 || !b) { const P = fixture(S, 'portable barre', null, { w: 2.4 }), one = single(S, area, () => [P, 'portable barre']), c = [(area.rect[0] + area.rect[2]) / 2, (area.rect[1] + area.rect[3]) / 2], turn = 'ns'.includes(first) ? PI / 2 : 0; for (const k of m2Of(area) > 75 ? [2, 1] : [1]) if (!hasIn(S, area, 'portable barre')) S.attempt(() => { for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * 2.2; if (!S.clear([c[0] - 1.9, c[1] - 1.9, c[0] + 1.9, c[1] + 1.9]) || !one.put(c[0] + (turn ? o : 0), c[1] + (turn ? 0 : o), turn)) return false; } return true; }); }
    // (its floor: wood, sprung, one through every room danced in)
    const m = S.L; void m; S.aim('the dance floor', ...S.at(W[0], (W[0].a + W[0].b) / 2, 1.2), null, 0.6);
    return n > 0 && b > 0 && (small || heard > 0);
  };
  const cubby = (S) => (w) => fixture(S, 'cubbies', null, { w }), sit = (S, obj = 'lobby bench') => (w) => fixture(S, obj, null, { w });
  const cubbiesAt = antiqueFloor((S, area, layout) => {
    wallsOf(S, area, bays((w) => [cubby(S)(w), 'cubbies'], 0.72, 2.0), { what: 'the cubbies' });
    if (/bench/.test(layout)) for (const w of [1.6, 1.3, 1.0]) if (!hasIn(S, area, 'lobby bench')) placed(S, area, single(S, area, () => [sit(S)(w), 'lobby bench']), [0.75, 0.6], byWall(area));
    floorOf2(S, area, [upTo(1, single(S, area, () => [sit(S)(1.2), 'lobby bench']))]); return surely(S, area, 'cubbies', cubby(S), [1.4, 1.0, 0.75]);
  });
  const changing = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), big = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.7, bench = (w) => fixture(S, 'changing bench', null, { w }); let on = false;
    const lock = () => kits(S, area, 'lockers', (w) => S.make('lockers', area, null, { w }), [1.8, 1.4, 1.0, 0.8], [0.8, 0.65, 0.5], true);
    const seat = () => { if (/middle/.test(layout) && big) { const sp = bench(1.6), r = central(S, area, { w: S.wide(sp), d: S.deep(sp), seats: 1, put: (x, y, t) => S.put(area, sp, x, y, t, 0, { role: 'changing bench', group: 'bench ' + area.id, in: area.rect }) }, 0.75); if (r) { r.p.must = true; return true; } } return !!kits(S, area, 'changing bench', bench, [1.8, 1.5, 1.2, 0.95], [0.65, 0.5], true); };
    on = S.attempt(() => lock() && seat()) || S.attempt(() => seat() && lock()); if (!on) return false;
    const m2 = m2Of(area); if (m2 > 6) kits(S, area, 'washbasin', () => S.make('washbasin', area), [0], [0.7, 0.55]); for (let i = 0; i < 1 + m2 / 7; i++) { kits(S, area, 'changing bench', bench, [1.5, 1.2, 0.95], 0.6); if (m2 > 9) kits(S, area, 'lockers', (w) => S.make('lockers', area, null, { w }), [1.4, 1.0], 0.7); }
    return true;
  };
  const dancewear = antiqueFloor((S, area, layout) => {
    const rk = (w) => S.size(fixture(S, 'dancewear rack', null, null, deal(S, 'racks', ['a', 'b'])), { w }), sh = shelf(S, 'shoe shelf', ['shoes'], { d: 0.36 }), rb = (i, room) => (room > 1.2 ? [rk(Math.min(1.5, room - 0.08)), 'dancewear rack'] : null);
    wallsOf(S, area, /shelves/.test(layout) ? mixBays(rb, sh) : rb, { deep: 0.62, what: 'the dancewear' }); floorOf2(S, area, [upTo(1, single(S, area, () => [rk(1.2), 'dancewear rack']))]); return surely(S, area, 'dancewear rack', rk, [1.4, 1.2, 1.0]);
  });
  // (what is left of a studio's walls: a bench to pull shoes on by, pictures over the rest)
  const studioBays = (S) => (i, room) => { S.benchN = S.benchN || 0; if (S.benchN > 1 + (S.W * S.D) / 160 || room < 1.1) return null; S.benchN++; return [sit(S)(Math.min(1.6, room - 0.1)), 'lobby bench']; };

  // ---- martial arts: the mat, and what hangs on the walls round it ----
  const rackWall = (S, obj) => (w) => fixture(S, obj, null, { w, h: Math.min(S.H - 0.5, 1.95) }), dojoBays = (S, ...l) => mixBays(...l.map((o) => bays((w) => [rackWall(S, o)(w), o], 0.82, 2.0)));
  const matFloor = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, look = { 'one color': ['tiles', 'tatami'], 'a border': ['border'], 'two rings': ['ring'] }[layout] || [], had = ((S.mood.fix || {})['training mat'] || {}).look || [], l = look.filter((v) => had.includes(v)), W = longer(S, area), side = { n: 0, s: 0, w: 0, e: 0 }; let pads = 0, seen = null;
    // (mirrors down one long wall to check a stance in, pads and shields on another, its banners over the rest)
    const mirrors = W.find((q) => q.len > 3); if (mirrors && S.rnd() < 0.7) { let deep = 0; const M = (w) => { const sp = fixture(S, 'mirror wall', null, { w, h: Math.min(2.4, S.H - 0.45) }); deep = Math.max(deep, S.deep(sp)); return sp; }; let n = 0; for (const g of W) if (g.side === mirrors.side) n += alongAll(S, area, g, 'mirror wall', M, 0.8, 2.4); if (n) { seen = mirrors.side; side[seen] = deep + 0.012; } }
    if (S.rnd() < 0.75) for (const w of [2.0, 1.5, 1.1]) for (const g of W.filter((q) => q.len > w + 0.1 && q.side !== seen).slice(0, 3)) if (!pads) { const sp = rackWall(S, 'kick shields')(w), p = S.onWall(area, g, S.pick([g.a + w / 2 + 0.06, g.b - w / 2 - 0.06, (g.a + g.b) / 2]), sp, { role: 'kick shields' }); if (p) { pads++; side[g.side] = S.deep(sp) + 0.06; S.aim('the pads', ...S.at(g, p.x && (g.ax ? p.x : p.y), S.deep(sp) + 0.5), p, 0.4); } }
    const bn = S.make('school banners', null), bw = S.wide(bn), f = S.L.fp(bn), bh = f.mx[2] - f.mn[2]; let up = 0;
    const most = Math.max(bw < 0.7 ? 4 : 2, Math.round(W.reduce((q, g) => q + g.len, 0) / (bw < 0.7 ? 2.6 : 4)));
    for (const g of W) { if (up >= most) break; if (g.side === seen) continue; const k = bw < 0.7 ? Math.max(g.len > 1.1 ? 1 : 0, Math.round(g.len / 2.2)) : Math.floor(g.len / Math.max(bw + 0.5, 3.4)) || (g.len > bw + 0.5 ? 1 : 0); for (let i = 0; i < k; i++) { const p = S.onWall(area, g, g.a + (g.len * (i + 0.5)) / k, stocked(bn, nth(S)), { role: 'school banners', z: Math.min(S.H - 0.12 - bh, Math.max(1.2, 2.55 - bh)) - f.mn[2], off: 0.004, hung: true, free: true }); if (p) up++; } }
    // (it runs wall to wall, short of the racks and a door's sill)
    const pad = 0.012, face = { w: x0, n: y0 < 0.05 ? 0.05 : y0, e: x1, s: y1 }; for (const g of S.walls(area, false)) face[g.side] = 'wn'.includes(g.side) ? Math.max(face[g.side], g.base) : Math.min(face[g.side], g.base); const r = [face.w + (side.w || pad), face.n + (side.n || pad), face.e - (side.e || pad), face.s - (side.s || pad)], w = r[2] - r[0], d = r[3] - r[1];
    const sp = S.make('training mat', null, l.length ? { look: l } : null, { w, d }), p = w >= 2.4 && d >= 2.4 ? S.put(area, sp, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 0, 0.002, { role: 'training mat', sure: true }) : null; if (!p) return false; p.must = true;
    (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return true;
  });
  const bags = antiqueFloor((S, area, layout) => {
    const rail = /rail/.test(layout), look = rail ? ['beam', 'bracket'] : /stands/.test(layout) ? ['gallows', 'long'] : ['beam', 'gallows'], sp = (k) => fixture(S, 'heavy bag', { look: look[k % 2] }, null, look[k % 2]), wall = (o, q) => onWallKit(S, area, o, q, { front: 0.7 }); let n = 0;
    const want = 1 + Math.floor(m2Of(area) / 5); for (const k of [0, 1]) for (const f of [0.9, 0.7, 0.55]) while (n < want) { const p = onWallKit(S, area, 'heavy bag', S.size(sp(k), {}), { front: f }); if (!p) break; p.must = true; n++; }
    if (!n) for (const k of [0, 1]) if (!n && atFloor(S, area, () => [sp(k), 'heavy bag'], [0.6, 0.45])) n++;
    if (S.rnd() < 0.7 || /corner/.test(layout)) wall('speed bag', S.make('speed bag', null)); const st = single(S, area, () => [S.make('standing bag', null, null, null, 's' + (nth(S) % 3)), 'standing bag']);
    (S.bays = S.bays || {})[area.id] = [dojoBays(S, 'kick shields', 'training gear'), {}]; floorOf2(S, area, [upTo(2, st)]); return n;
  });
  const weaponsWall = antiqueFloor((S, area, layout) => { wallsOf(S, area, /belts/.test(layout) ? dojoBays(S, 'weapons rack', 'belt display') : dojoBays(S, 'weapons rack')); floorOf2(S, area, []); return surely(S, area, 'weapons rack', rackWall(S, 'weapons rack'), [1.6, 1.2, 0.85]); });
  const gearShop = antiqueFloor((S, area, layout) => {
    const rk = (w) => S.size(fixture(S, 'uniform rack'), { w }), next = /rack/.test(layout) ? mixBays(dojoBays(S, 'training gear'), (i, room) => (room > 1.2 ? [rk(Math.min(1.4, room - 0.08)), 'uniform rack'] : null)) : dojoBays(S, 'training gear', 'training gear', 'belt display');
    wallsOf(S, area, next, { deep: 0.6 }); floorOf2(S, area, [upTo(1, single(S, area, () => [rk(1.2), 'uniform rack']))]); return surely(S, area, 'training gear', rackWall(S, 'training gear'), [1.6, 1.2, 0.85]);
  });
  const weights = antiqueFloor((S, area, layout) => {
    const db = (w) => fixture(S, 'dumbbell rack', null, { w }), wb = single(S, area, () => [fixture(S, 'weight bench'), 'weight bench']), ok = surely(S, area, 'dumbbell rack', db, [1.8, 1.4, 1.0]);
    if (/benches/.test(layout) || m2Of(area) > 9) spread(S, area, wb, 0.6, { max: 1 + Math.floor(m2Of(area) / 9) }); onWallKit(S, area, 'kettlebells', S.make('kettlebells', area), { front: 0.6 });
    (S.bays = S.bays || {})[area.id] = [dojoBays(S, 'training gear'), {}]; floorOf2(S, area, [upTo(1, wb)]); return ok;
  });
  const sparring = antiqueFloor((S, area, layout) => {
    const lo = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]); let p = null;
    for (const e of [0.5, 0.8, 1.1, 1.5]) for (const g of [0.5, 0.3, 0.1]) if (!p && lo - e >= 3.2) { const one = single(S, area, () => [fixture(S, 'fight ring', null, { w: Math.min(5.2, lo - e), d: Math.min(5.2, lo - e) }), 'fight ring']), r = /corner/.test(layout) ? placed(S, area, one, [g], byWall(area)) : central(S, area, one, g); p = r && r.p; }
    if (p) p.must = true; (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return !!p;
  });
  // ---- tattoo parlors: a chair, its artist's cabinet on the wall by it and a stool between ----
  // bays side by side along a wall, each with its own; half walls between them where the layout has booths
  const inkRow = (S, area, walls, most, o = {}) => {
    const ch0 = fixture(S, 'tattoo chair'), cw = S.wide(ch0), cd = S.deep(ch0), st = S.make('artist stool', null), sf = S.L.fp(st), sw = S.wide(st), e = (S.inkSide = S.inkSide || S.pick([-1, 1])); let n = 0;
    for (const [pitch, behind] of [[2.5, 0.85], [2.25, 0.7], [2.02, 0.55], [1.9, 0.45]]) for (const g of walls) {
      if (n >= most) break; const v0 = 0.14, v1 = v0 + cd, fits = Math.min(most - n, Math.floor((g.len - 0.04) / pitch)); if (fits < 1) continue;
      for (let k = fits, was = n; k >= 1 && n === was; k--) { const p = Math.max(pitch, Math.min(2.9, (g.len - 0.04) / k)), spare = g.len - p * k;
        for (const u0 of [0.5, 0, 1, 0.25, 0.75].map((q) => g.a + spare * q)) { if (n > was) break; let got = 0;
          if (S.attempt(() => {
            for (let i = 0; i < k; i++) {
              const u = u0 + p * (i + 0.5), at = (d) => u + e * d, group = `ink ${area.id} ${setNo(S)}`; if (!shopFree(S, S.rect(g, u - p / 2 + 0.02, u + p / 2 - 0.02, 0.03, v1 + 0.04)) || !S.clear(S.rect(g, u - p / 2 + 0.02, u + p / 2 - 0.02, v1, v1 + behind))) return false;
              const c = stood(S, area, fixture(S, 'tattoo chair'), 'tattoo chair', ...S.at(g, at(-p / 2 + cw / 2 + 0.1), v0 + cd / 2), g.ang, { group }); if (!c) return false; c.must = true;
              const w = Math.min(1.3, p - cw - 0.36), a = S.onWall(area, g, at(p / 2 - w / 2 - 0.1), fixture(S, 'artist station', null, { w, d: 0.46 }), { role: 'artist station', group }); if (!a) return false; a.must = true;
              if (!S.put(area, st, ...S.at(g, at(-p / 2 + cw + 0.16 + sw / 2), 0.86 - (sf.mn[1] + sf.mx[1]) / 2), g.ang, 0, { role: 'artist stool', group })) return false;
              if (o.screens && k > 1 && i < k - 1) { const q = fixture(S, 'station screen', null, { w: Math.min(1.7, cd * 0.9) }), [x, y] = S.at(g, u + p / 2, 0.06 + S.wide(q) / 2); if (S.deep(q) < 0.17) stood(S, area, q, 'station screen', x, y, g.ang + PI / 2, { group }); }
              S.aim('the tattoo chair', ...S.at(g, u, v1 + Math.min(0.4, behind - 0.12)), c, 0.4); got++;
            }
            S.keep.push(S.rect(g, u0, u0 + p * k, v1, v1 + behind)); return passable(S);
          })) n += got; } }
    }
    return n;
  };
  const prints1 = (S, area, w = 1.2) => { for (const g of longer(S, area)) for (const u of [(g.a + g.b) / 2, g.a + 0.7, g.b - 0.7]) if (g.len > 1.3 && S.clear(S.rect(g, u - 0.55, u + 0.55, 0.03, 0.4)) && over1(S, area, g, u, Math.min(w, g.len - 0.3), 1.0, 'prints')) return true; return false; };
  const flashBay = (S) => bays((w) => [fixture(S, 'flash board', null, { w, h: Math.min(2.2, S.H - 0.35) }), 'flash board'], 0.82, 2.0);
  const tattooStations = antiqueFloor((S, area, layout) => {
    const L = longer(S, area), side = sideways(S, area), big = L.filter((g) => g.side !== 'n').concat(L.filter((g) => g.side === 'n')), most = Math.max(1, Math.round((S.W * S.D) / 15)), o = { screens: /booths/.test(layout) }; let n = 0;
    n = /both/.test(layout) ? inkRow(S, area, side.slice(0, 2).concat(big), most, o) : inkRow(S, area, big.slice(0, 1), most, o); if (n < most) n += inkRow(S, area, big, most - n, o);
    wallsOf(S, area, flashBay(S), { deep: 0.44, front: 0.6, what: 'the flash' }); floorOf2(S, area, m2Of(area) > 22 ? [upTo(1, single(S, area, () => [fixture(S, 'flash rack'), 'flash rack'])), upTo(2, backs(S, area, () => S.make('waiting bench', null), 'waiting bench'))] : []); return n;
  });
  const flashWall = wallAnd('flash board', flashBay, { table: (S, area) => single(S, area, () => [fixture(S, 'flash rack'), 'flash rack']), what: 'flash', most: 1 });
  const inkRoom = antiqueFloor((S, area) => { const n = inkRow(S, area, longer(S, area), 1); if (!n) return false; prints1(S, area); floorOf2(S, area, []); (S.bays = S.bays || {})[area.id] = [() => null, {}]; return n; });
  const piercing = antiqueFloor((S, area, layout) => {
    const mk = () => S.make('piercing table', null), sp = mk(), L = longer(S, area); let p = null;
    if (/middle/.test(layout) && Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.7) for (const f of [0.75, 0.6]) p = p || midst(S, area, single(S, area, () => [mk(), 'piercing table']), f);
    for (const f of [0.8, 0.65, 0.5]) p = p || kit(S, area, L, 'piercing table', sp, { front: f, must: true }); if (!p) return false; p.must = true;
    if (!kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], [0.55, 0.42], true)) return false;
    kits(S, area, 'artist station', (w) => fixture(S, 'artist station', null, { w, d: 0.46 }), [1.1, 0.88], [0.6, 0.45]); kits(S, area, 'artist stool', () => S.make('artist stool', null), [0], 0.3); prints1(S, area, 0.9); floorOf2(S, area, []); (S.bays = S.bays || {})[area.id] = [() => null, {}]; return true;
  });
  const bodyJewelry = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'body jewelry case', null, { w, d: 0.52 }); if (/facing/.test(layout)) for (const w of [1.4, 1.1]) if (!hasIn(S, area, 'body jewelry case')) atFloor(S, area, () => [mk(w), 'body jewelry case'], [0.85, 0.7]);
    const ok = surely(S, area, 'body jewelry case', mk, [1.5, 1.2, 1.0]); if (S.rnd() < 0.5) onWallKit(S, area, 'tall mirror', S.make('tall mirror', null), { front: 0.5 }); wallsOf(S, area, flashBay(S), { deep: 0.44, what: 'the flash' }); floorOf2(S, area, []); return ok;
  });
  // a desk on a wall, whoever draws at it before it
  const drawing = antiqueFloor((S, area, layout) => {
    const ch = S.make('desk chair', null), mk = (w) => fixture(S, 'drawing desk', null, { w, d: 0.7 }); let n = 0; void layout;
    for (const f of [1.0, 0.85]) for (const w of [1.5, 1.25, 1.06]) for (let i = 0; i < 2; i++) if (n < 1 + m2Of(area) / 9) S.attempt(() => { const p = kit(S, area, longer(S, area), 'drawing desk', mk(w), { front: f }); if (!p) return false; const d = S.deep(p.spec), c = S.L.fp(ch), v = [Math.sin(p.a), -Math.cos(p.a)], q = d / 2 + 0.04 + c.mx[1], t = S.put(area, ch, p.x + v[0] * q, p.y + v[1] * q, p.a, 0, { role: 'desk chair', group: p.group }) || S.put(area, ch, p.x + v[0] * (q + 0.1), p.y + v[1] * (q + 0.1), p.a + PI, 0, { role: 'desk chair' }); if (!passable(S)) return false; p.must = true; n++; void t; return true; });
    wallsOf(S, area, flashBay(S), { deep: 0.44, what: 'the flash' }); floorOf2(S, area, []); return n || surely(S, area, 'drawing desk', mk, [1.25, 1.06]);
  });
  const cleanRoom = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const mk = (w) => fixture(S, 'sterilizer bench', null, { w }), sink = () => kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], [0.55, 0.42, 0.35], true), bench = () => kits(S, area, 'sterilizer bench', mk, [1.6, 1.4, 1.2], [0.8, 0.65, 0.5], true);
    if (!S.attempt(() => bench() && sink()) && !S.attempt(() => sink() && bench())) return false;
    if (/both/.test(area.layout) && m2Of(area) > 6) kits(S, area, 'sterilizer bench', mk, [1.5, 1.2], 0.75); for (let i = 0; i < 3; i++) if (!kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.1, 0.9, 0.7], 0.6)) break; return true;
  };

  // ---- laundromats: machines of one make in rows back to back, dryers up a wall ----
  const coinTone = (S, sp) => { S.coin = S.coin || { look: sp.look, tone: sp.tone, colors: sp.colors }; return Object.assign({}, sp, S.coin); }, coinOf = (S, obj) => coinTone(S, fixture(S, obj)), coinBay = (S, obj) => (i, room) => { const sp = coinOf(S, obj); return S.wide(sp) + 0.05 > room ? null : [sp, obj]; };
  const benchBays = (S) => (i, room) => { S.coinN = (S.coinN || 0) + 1; const l = S.coinN === 2 ? ['snack machine', 'waiting bench'] : ['waiting bench']; for (const o of l) { const q = S.make(o, null); if (S.wide(q) + 0.05 < room) return [q, o]; } return null; };
  // what else its walls hold: more dryers in reach of the rest, benches, a machine with something to eat
  // an island of machines: n a side, back to back
  const island = (S, area, obj, n) => { const sp = coinOf(S, obj), wd = S.wide(sp), D = S.deep(sp), p1 = wd + 0.006; return { w: p1 * n, d: 2 * D + 0.03, seats: 2 * wd * n, put: (x, y, t) => { const group = `floor ${area.id} ${setNo(S)}`; let first = null; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const u = (i - (n - 1) / 2) * p1, v = -s * (D / 2 + 0.004), p = stood(S, area, coinOf(S, obj), obj, x + Math.cos(t) * u - Math.sin(t) * v, y + Math.sin(t) * u + Math.cos(t) * v, t + (s > 0 ? 0 : PI), { group }); if (!p) return null; first = first || p; } first.set = true; return first; } }; };
  const islands = (S, area, obj, most) => { let n = 0; const t = longways(area)[0]; for (const g of [0.95, 0.85]) for (const k of [4, 3, 2]) if (n < most) n += spread(S, area, island(S, area, obj, k), g, { turns: [t, 1 - t], max: Math.ceil((most - n) / (2 * k)) }) * 2 * k; return n; };
  const washers = antiqueFloor((S, area, layout) => {
    const mk = coinBay(S, 'washer'), D = S.deep(coinOf(S, 'washer')), has = () => S.L.pieces.filter((p) => p.role === 'washer' && p.area === area.id).length, most = Math.max(4, Math.round((S.W * S.D) / 5.5)), next = (i, room) => (has() < most ? mk(i, room) : null); let n = 0; const row = { deep: D + 0.03, what: 'a row of washers' };
    if (!/walls/.test(layout)) n = backToBack(S, area, (/across/.test(layout) ? 1 : 0) !== longways(area)[0] ? 'cases running back' : 'cases across', mk, 2 * D + 0.1, row);
    if (/walls/.test(layout) || n < 3) wallsOf(S, area, next, { deep: D + 0.08, front: 0.85, what: 'the washers' }); else (S.bays = S.bays || {})[area.id] = [benchBays(S), { deep: 0.95 }];
    if (has() < most) islands(S, area, 'washer', most - has());
    floorOf2(S, area, [island(S, area, 'washer', 2), upTo(2, cartOf(S, area))]); return has() || surely(S, area, 'washer', () => coinOf(S, 'washer'), [1]);
  });
  const cartOf = (S, area) => single(S, area, () => [S.make('laundry cart', null), 'laundry cart']);
  const dryers = antiqueFloor((S, area, layout) => {
    const D = S.deep(coinOf(S, 'dryer')), o = { deep: D + 0.08, front: 0.8, what: 'the dryers' }, L = longer(S, area); if (/a wall/.test(layout)) { furnitureWalls(S, area, L.slice(0, 1), Object.assign({ next: coinBay(S, 'dryer'), hang: false }, o)); (S.bays = S.bays || {})[area.id] = [coinBay(S, 'dryer'), o]; } if (!hasIn(S, area, 'dryer') || /two/.test(layout)) wallsOf(S, area, coinBay(S, 'dryer'), o); const got = () => S.L.pieces.filter((p) => p.role === 'dryer' && p.area === area.id).length, want = Math.round(m2Of(area) / 4); if (got() < want) islands(S, area, 'dryer', want - got());
    floorOf2(S, area, [upTo(1, cartOf(S, area))]); return surely(S, area, 'dryer', () => coinOf(S, 'dryer'), [1]);
  });
  const bigWashers = antiqueFloor((S, area, layout) => { void layout; const D = S.deep(coinOf(S, 'big washer')); wallsOf(S, area, coinBay(S, 'big washer'), { deep: D + 0.08, front: 0.8, what: 'the big washers' }); floorOf2(S, area, []); return surely(S, area, 'big washer', () => coinOf(S, 'big washer'), [1]); });
  const laundryTables = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'laundry table', null, { w, d: 0.84 }), one = (w) => single(S, area, () => [mk(w), 'laundry table']); let n = 0;
    if (/long/.test(layout)) for (const k of [3, 2]) for (const g of [0.95, 0.8]) if (!n && central(S, area, endOn(S, area, k, () => mk(1.6), 'laundry table'), g)) n++;
    if (/wall/.test(layout)) for (const w of [2.2, 1.7, 1.35]) if (onWallKit(S, area, 'laundry table', mk(w), { front: 0.85 })) { n++; break; }
    for (const w of [1.9, 1.5, 1.3]) if (n < 1 + m2Of(area) / 9) n += spread(S, area, one(w), 0.85, { max: Math.ceil(1 + m2Of(area) / 9 - n), turns: longways(area) }); for (const g of [0.7, 0.55]) if (!n) n += spread(S, area, one(1.3), g, { max: 1 });
    if (S.rnd() < 0.5) tryKit(S, area, longer(S, area), 'laundry sink', S.make('laundry sink', null), { front: 0.55 }); spread(S, area, cartOf(S, area), 0.6, { max: 1 + Math.floor(m2Of(area) / 14), loose: true });
    (S.bays = S.bays || {})[area.id] = [benchBays(S), { deep: 0.95 }]; floorOf2(S, area, [upTo(1, cartOf(S, area))]); return n || surely(S, area, 'laundry table', mk, [1.5, 1.3]);
  });
  const soapChange = antiqueFloor((S, area, layout) => {
    void layout; const put = (o) => { for (const f of [0.8, 0.65, 0.5]) if (hasIn(S, area, o) || onWallKit(S, area, o, S.make(o, null), { front: f })) return true; return !!atFloor(S, area, () => [S.make(o, null), o], [0.6, 0.5, 0.4]); };
    if (!put('change machine') || !put('soap machine')) return false; if (S.rnd() < 0.8) onWallKit(S, area, 'snack machine', S.make('snack machine', null), { front: 0.75 }); (S.bays = S.bays || {})[area.id] = [benchBays(S), { deep: 0.95 }]; floorOf2(S, area, []); return true;
  });
  const washShelf = (S) => (w) => fixture(S, 'laundry shelves', { goods: 'washing' }, { w, h: tallH(S), d: 0.4 });
  // a counter with a till on it, goods on the wall behind whoever serves
  const tradeDesk = (S, area, layout, obj, wall, wallRole) => {
    const mk = (w) => tillOf(S, area, Math.max(1.2, w), obj), most = Math.min(3.8, 1.7 + (S.W * S.D) / 70); let r = null;
    if (wall) r = wareCounter(S, area, layout, obj, mk, 1.22, 2.6, most, wall, wallRole); else r = served(S, area, { obj, mk, lo: 1.22, hi: 2.6, lens: lensOf(S, area, 1.22, most), turn: /corner/.test(layout) ? 1 : 0 });
    if (!r) r = served(S, area, { obj, mk, lo: 1.22, hi: 2.6, lens: [1.22] }); if (!r) return !!surely(S, area, obj, mk, [1.3, 1.22]) && (tillOn(S, area, obj), true); tillOn(S, area, obj); return true;
  };
  const dropOff = antiqueFloor((S, area, layout) => { if (!tradeDesk(S, area, layout, 'drop-off counter', washShelf(S), 'laundry shelves')) return false; wallsOf(S, area, bays((w) => [washShelf(S)(w), 'laundry shelves'], 0.75, 1.7)); floorOf2(S, area, []); return true; });
  const foldRoom = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const mk = (w) => fixture(S, 'laundry table', null, { w, d: 0.8 }); let p = null;
    if (/middle/.test(area.layout) && Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.8) for (const g of [0.85, 0.7]) p = p || midst(S, area, single(S, area, () => [mk(1.5), 'laundry table']), g);
    p = p || kits(S, area, 'laundry table', mk, [2.2, 1.8, 1.5, 1.3], [0.8, 0.65, 0.5], true); if (!p) return false; p.must = true; if (!kits(S, area, 'laundry shelves', washShelf(S), [1.5, 1.1, 0.8], [0.7, 0.55, 0.45], true)) return false;
    kits(S, area, 'garment rail', (w) => S.size(fixture(S, 'garment rail'), { w }), [1.4, 1.1], 0.6); for (let i = 0; i < 1 + m2Of(area) / 10; i++) if (!kits(S, area, 'laundry shelves', washShelf(S), [1.5, 1.1, 0.8], 0.65)) break; return true;
  };
  const heaters = (S, area) => { area.layout = V.layoutsOf(S, area)[0]; const h = (l) => fixture(S, 'boiler', { look: l }, null, l), p = kit(S, area, longer(S, area), 'boiler', m2Of(area) > 5 ? [h('pair'), h('tank')] : [h('tank')], { front: 0.7, must: true }) || kit(S, area, longer(S, area), 'boiler', h('tank'), { front: 0.4, must: true }); if (!p) return false; kits(S, area, 'mop sink', () => S.make('mop sink', area), [0], 0.5); kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.1, 0.8, 0.7], 0.5); return true; };

  // ---- pet shops ----
  const KIBBLE = ['petfood', 'petcans', 'petfood', 'pettoys', 'petfood'], kibble = (S) => shelf(S, 'pet food shelves', KIBBLE, { d: 0.4 }), petBeds = (S) => stock(S, 'pet bed rack', { h: Math.min(tallH(S), 1.95), d: 0.42 }), leashBays = (S) => boardBays(S, 'leash wall');
  const catTree = (S) => { const l = ((S.mood.fix || {})['cat tree'] || {}).look || ['post', 'tower', 'shelf', 'nest'], k = deal(S, 'cat trees', l); return [fixture(S, 'cat tree', { look: k }, null, k), 'cat tree']; }, treeSet = (S, area) => ({ w: 0.68, d: 0.6, seats: 1, put: (x, y, a) => { const q = catTree(S); return stood(S, area, q[0], q[1], x, y, a); } });
  const toyBins = (S, area, w = 1.1) => single(S, area, () => [fixture(S, 'pet toy bins', { goods: 'pettoys' }, { w, d: 0.72 }), 'pet toy bins']);
  const petAisles = aisles('pet food shelves', KIBBLE, 'pet food shelves', KIBBLE);
  // glass or cages round an area's walls, what is in each its own
  const penned = (obj, lo, hi, dims, deep) => antiqueFloor((S, area, layout) => { void layout; const mk = (w) => fixture(S, obj, null, Object.assign({ w }, dims)); wallsOf(S, area, bays((w) => [mk(w), obj], lo, hi), { deep, front: 0.8, what: 'the ' + obj }); floorOf2(S, area, m2Of(area) > 12 ? [upTo(1, toyBins(S, area, 1.0))] : []); return surely(S, area, obj, mk, [1.6, 1.2, lo]); });
  const fishTanks = penned('fish tank rack', 0.85, 2.2, { d: 0.5 }, 0.62), smallPets = penned('small pet pens', 0.85, 2.0, { d: 0.5 }, 0.62), reptiles = penned('terrarium', 0.85, 2.0, { d: 0.5 }, 0.62);
  const birds = antiqueFloor((S, area, layout) => { void layout; const mk = () => fixture(S, 'bird cage'), one = (i, room) => { const l = deal(S, 'cages', ['dome', 'flight', 'pagoda', 'stack']), q = fixture(S, 'bird cage', { look: l }, null, l); return S.wide(q) + 0.05 < room ? [q, 'bird cage'] : null; }; wallsOf(S, area, one, { deep: 0.72, what: 'the birds' }); floorOf2(S, area, []); return surely(S, area, 'bird cage', mk, [1]); });
  const leashes = wallAnd('leash wall', leashBays, { table: (S, area) => single(S, area, spinner(S)), when: /rack/, what: 'leashes', most: 1 });
  const bedsToys = antiqueFloor((S, area, layout) => {
    const t = toyBins(S, area, 1.25), mid = () => { for (const g of [0.85, 0.7, 0.55]) if (hasIn(S, area, 'pet toy bins') || midst(S, area, m2Of(area) < 8 ? toyBins(S, area, 0.95) : t, g)) return true; return false; }, walls = () => wallsOf(S, area, petBeds(S), { what: 'the beds' });
    if (/middle/.test(layout)) { mid(); walls(); } else if (!S.attempt(() => { walls(); return hasIn(S, area, 'pet bed rack') && mid(); })) { mid(); walls(); }
    spread(S, area, treeSet(S, area), 0.7, { max: 1 + Math.floor(m2Of(area) / 14), loose: true }); floorOf2(S, area, [upTo(1, toyBins(S, area, 1.0)), upTo(1, treeSet(S, area))]); if (!surely(S, area, 'pet bed rack', (w) => fixture(S, 'pet bed rack', null, { w, h: 1.6, d: 0.42 }), [1.3, 1.0, 0.78])) return false; return hasIn(S, area, 'pet toy bins') || surely(S, area, 'pet toy bins', (w) => fixture(S, 'pet toy bins', null, { w, d: 0.62 }), [1.0, 0.92]);
  });
  const treatBar = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'treat bins', null, { w, h: Math.min(S.H - 0.4, 1.95), d: 0.45 }); if (/facing/.test(layout)) midst(S, area, backs(S, area, () => S.size(mk(1.2), { h: 1.4 }), 'treat bins'), 0.85); wallsOf(S, area, bays((w) => [mk(w), 'treat bins'], 0.85, 1.8), { deep: 0.56, what: 'the treats' }); floorOf2(S, area, []); return surely(S, area, 'treat bins', mk, [1.4, 1.0, 0.85]); });
  const adoption = antiqueFloor((S, area, layout) => { void layout; const mk = (w) => fixture(S, 'cat condo', { pet: 'cats' }, { w, d: 0.62 }); wallsOf(S, area, bays((w) => [mk(w), 'cat condo'], 0.85, 1.9), { deep: 0.74, what: 'the cats' }); const ok = surely(S, area, 'cat condo', mk, [1.4, 1.0, 0.85]); spread(S, area, treeSet(S, area), 0.65, { max: 1, loose: true }); floorOf2(S, area, []); return ok; });
  const groomDesk = antiqueFloor((S, area, layout) => { if (!tradeDesk(S, area, layout, 'grooming desk')) return false; wallsOf(S, area, mixBays((i, room) => { if (S.groomSat) return null; const q = S.make('waiting bench', null); if (S.wide(q) + 0.05 > room) return null; S.groomSat = true; return [q, 'waiting bench']; }, leashBays(S)), { deep: 0.8 }); floorOf2(S, area, []); return true; });
  const towelBay = (S) => (w) => fixture(S, 'towel cabinet', null, { w, h: 1.85, d: 0.38 }), tub1 = (S) => (w) => fixture(S, 'dog tub', null, { w }), dryer1 = (S, area) => kits(S, area, 'pet dryer', () => S.make('pet dryer', null), [0], [0.4, 0.3]);
  const groomRoom = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const L = longer(S, area), W = /end/.test(area.layout) ? L.slice().reverse() : L, m2 = m2Of(area), one = (w) => { const set = single(S, area, () => [fixture(S, 'grooming table', null, { w }), 'grooming table']); let left = 14; return Object.assign({}, set, { put: (...q) => (left-- > 0 ? set.put(...q) : null) }); }; // (a few spots each: a room shut off by what stands in it is no better a step over)
    const tub = () => { for (const f of [0.85, 0.7, 0.55]) { const p = kit(S, area, W, 'dog tub', [1.5, 1.3].map(tub1(S)), { front: f, must: true }); if (p) return p; } return null; }, table = () => { for (const [w, g] of [[1.1, 0.8], [0.95, 0.65], [0.92, 0.5]]) { const p = midst(S, area, one(w), g); if (p) { p.must = true; return p; } } return kits(S, area, 'grooming table', (w) => fixture(S, 'grooming table', null, { w }), [1.0, 0.92], [0.65, 0.5, 0.4], true); };
    if (!S.attempt(() => tub() && table()) && !S.attempt(() => table() && tub())) return false;
    if (m2 > 14) kit(S, area, W, 'dog tub', tub1(S)(1.4), { front: 0.75 }); if (m2 > 11) spread(S, area, one(1.0), 0.8, { max: Math.floor(m2 / 11) });
    kits(S, area, 'towel cabinet', towelBay(S), [1.0, 0.78], [0.55, 0.45]); dryer1(S, area); kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], 0.45); if (m2 > 12 || !S.plan.areas.some((a) => a.kind === 'kennel room')) kits(S, area, 'pet crates', (w) => fixture(S, 'pet crates', null, { w }), [1.6, 1.2, 0.85], 0.7); if (m2 > 16) kits(S, area, 'towel cabinet', towelBay(S), [1.0, 0.78], 0.6); return true;
  };
  const kennels = (S, area) => { area.layout = V.layoutsOf(S, area)[0]; const mk = (w) => fixture(S, 'pet crates', null, { w }); let n = 0; for (const f of [0.85, 0.7, 0.55]) for (let i = 0; i < (/one/.test(area.layout) ? 3 : 6); i++) { if (!kits(S, area, 'pet crates', mk, [2.1, 1.7, 1.3, 1.0, 0.82], f, !n)) break; n++; } if (!n) return false; kits(S, area, 'hand sink', () => S.make('hand sink', area), [0], 0.45); dryer1(S, area); return true; };
  const dogWash = antiqueFloor((S, area, layout) => { let n = 0; for (const f of [0.85, 0.7, 0.55]) while (n < (/side by/.test(layout) ? 3 : 1) + 0) { if (!kits(S, area, 'dog tub', tub1(S), [1.5, 1.3], f, !n)) break; n++; } if (!n) return false; kits(S, area, 'towel cabinet', towelBay(S), [1.1, 0.8], [0.6, 0.45]); dryer1(S, area); prints1(S, area, 1.0); floorOf2(S, area, []); (S.bays = S.bays || {})[area.id] = [() => null, {}]; return true; });

  // ---- bike shops: rows on the slant in their racks, more up the walls, one or two on show ----
  const bikeKinds = (S, k = 'bikes', l = ['mixed', 'road', 'mountain', 'city', 'mixed']) => deal(S, k, l), hung = (S) => { const q = fixture(S, 'bike wall'); return q.look === 'hooks' || q.look === 'track'; };
  const bikeUp = (S) => bays((w) => [fixture(S, 'bike wall', { kind: bikeKinds(S, 'hung') }, { w: hung(S) ? w : Math.min(2.0, w) }), 'bike wall'], hung(S) ? 0.85 : 1.86, hung(S) ? 2.3 : 2.0), upDeep = (S) => (hung(S) ? 1.24 : 0.78);
  const partBays = (S) => mixBays(boardBays(S, 'bike parts wall'), stock(S, 'bike parts shelves', { h: tallH(S), d: 0.38 }), boardBays(S, 'helmet wall')), rowBays = (S, obj, kinds) => bays((w) => [fixture(S, obj, { kind: kinds ? bikeKinds(S, 'rows', kinds) : bikeKinds(S) }, { w }), obj], 1.75, 3.6);
  const bikeRow1 = (S, area, obj, w, kinds) => single(S, area, () => [fixture(S, obj, { kind: kinds ? bikeKinds(S, 'rows', kinds) : bikeKinds(S) }, { w }), obj]);
  const starBike = (S, area) => single(S, area, () => [fixture(S, 'featured bike', { kind: bikeKinds(S, 'star', ['road', 'mountain', 'electric', 'city']) }), 'featured bike']);
  const bikesShown = antiqueFloor((S, area, layout) => {
    const o = { deep: 1.8, front: 0.85, what: 'a row of bikes' }, m2 = m2Of(area); let n = 0; const has = () => S.L.pieces.filter((p) => p.role === 'bike row' && p.area === area.id).length;
    if (m2 > 24) for (const g of [0.95, 0.8]) if (!hasIn(S, area, 'featured bike')) placed(S, area, starBike(S, area), [g], byStreet(S, area));
    if (/sides/.test(layout)) { const W = sideways(S, area); furnitureWalls(S, area, W, Object.assign({ next: rowBays(S, 'bike row'), hang: false }, o)); n = has(); }
    if (n < 2) for (const w of [3.4, 2.6, 2.0, 1.75]) { const t = longways(area)[0]; n += spread(S, area, bikeRow1(S, area, 'bike row', w), 0.95, { turns: [/across/.test(layout) ? 1 - t : t], max: n ? Math.max(0, some(1, area, 11) - n) : some(1, area, 11) }); if (n >= some(1, area, 14)) break; }
    if (!n) for (const w of [2.0, 1.72]) for (const f of [0.75, 0.6]) if (!hasIn(S, area, 'bike row')) onWallKit(S, area, 'bike row', fixture(S, 'bike row', null, { w }), { front: f });
    wallsOf(S, area, mixBays(bikeUp(S), partBays(S)), { deep: upDeep(S), what: 'the bikes' }); floorOf2(S, area, [bikeRow1(S, area, 'bike row', 1.9), upTo(1, starBike(S, area))]); return hasIn(S, area, 'bike row') || atFloor(S, area, () => [fixture(S, 'bike row', null, { w: 1.72 }), 'bike row'], [0.6, 0.5]);
  });
  const kidsBikes = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'kids bike row', { kind: 'kids' }, { w }); if (/middle/.test(layout)) for (const w of [2.6, 1.9, 1.3]) for (const g of [0.85, 0.7]) if (!hasIn(S, area, 'kids bike row')) midst(S, area, single(S, area, () => [mk(w), 'kids bike row']), g); const ok = surely(S, area, 'kids bike row', mk, [3.0, 2.4, 1.8, 1.25]); wallsOf(S, area, boardBays(S, 'helmet wall'), { what: 'the helmets' }); floorOf2(S, area, [upTo(1, single(S, area, () => [mk(1.4), 'kids bike row']))]); return ok; });
  const electric = antiqueFloor((S, area, layout) => { const one = single(S, area, () => [fixture(S, 'featured bike', { kind: 'electric' }, null, 'e'), 'featured bike']); let n = 0; for (const g of [0.9, 0.75, 0.6]) if (!n) n = spread(S, area, one, g, { max: some(1, area, 7), stag: /platforms/.test(layout) }); wallsOf(S, area, mixBays(bikeUp(S), partBays(S)), { deep: upDeep(S), what: 'the bikes' }); floorOf2(S, area, [upTo(1, one)]); return n || surely(S, area, 'featured bike', () => fixture(S, 'featured bike', { kind: 'electric' }, null, 'e'), [1]); });
  const partShelf = (S) => (w) => fixture(S, 'bike parts shelves', null, { w, h: tallH(S), d: 0.38 });
  const serviceDesk = antiqueFloor((S, area, layout) => { if (!tradeDesk(S, area, layout, 'service counter', partShelf(S), 'bike parts shelves')) return false; wallsOf(S, area, partBays(S)); floorOf2(S, area, [upTo(1, single(S, area, spinner(S)))]); return true; });
  const bikeWorkshop = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const L = longer(S, area), m2 = m2Of(area), sp = () => fixture(S, 'repair stand', { kind: bikeKinds(S, 'fixed') }), one = single(S, area, () => [sp(), 'repair stand']);
    const bench = () => kits(S, area, 'bike bench', (w) => S.make('bike bench', area, null, { w }), [2.0, 1.7, 1.4], [0.85, 0.7, 0.55], true), stand = () => { let p = null; for (const g of [0.75, 0.6, 0.45]) p = p || (/middle/.test(area.layout) ? (central(S, area, one, g) || {}).p : (placed(S, area, one, [g], byWall(area)) || {}).p) || null; p = p || kit(S, area, L, 'repair stand', sp(), { front: 0.45 }); if (p) p.must = true; return p; };
    if (!S.attempt(() => bench() && stand()) && !S.attempt(() => stand() && bench())) return false; if (m2 > 13) spread(S, area, one, 0.75, { max: Math.floor(m2 / 13) });
    kits(S, area, 'bike tool board', (w) => fixture(S, 'bike tool board', null, { w, h: Math.min(S.H - 0.35, 2.1), d: 0.33 }), [1.6, 1.2, 0.85], [0.7, 0.55]); if (m2 > 10) kits(S, area, 'bike waiting rack', (w) => S.make('bike waiting rack', area, null, { w }), [2.0, 1.4, 0.85], 0.65); if (m2 > 16) bench();
    for (let i = 0; i < 1 + m2 / 12; i++) if (!kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.3, 1.0, 0.7], 0.6)) break; return true;
  };
  const helmets = antiqueFloor((S, area, layout) => { if (/mirror/.test(layout)) S.attempt(() => onWallKit(S, area, 'tall mirror', S.make('tall mirror', null), { front: 0.5 }) && surely(S, area, 'helmet wall', (w) => fixture(S, 'helmet wall', null, { w, h: 2.05, d: 0.33 }), [1.6, 1.2, 0.85])); wallsOf(S, area, boardBays(S, 'helmet wall'), { what: 'the helmets' }); floorOf2(S, area, []); return surely(S, area, 'helmet wall', (w) => fixture(S, 'helmet wall', null, { w, h: 2.05, d: 0.33 }), [1.4, 1.1, 0.85]); });
  const bikeParts = antiqueFloor((S, area, layout) => {
    const tw = (w) => twin(S, area, 'bike parts shelves', ['bikeparts'], w, S.islandH = S.islandH || 1.35); wallsOf(S, area, mixBays(boardBays(S, 'bike parts wall'), boardBays(S, 'tire rack', 0.85, 1.6), stock(S, 'bike parts shelves', { h: tallH(S), d: 0.38 })), { what: 'the parts' }); const ok = surely(S, area, 'bike parts wall', (w) => fixture(S, 'bike parts wall', null, { w, h: 2.05, d: 0.33 }), [1.4, 1.1, 0.85]);
    if (/aisle/.test(layout)) spread(S, area, tw(1.3), 0.9, { max: some(1, area, 10), turns: longways(area) }); floorOf2(S, area, [upTo(4, tw(1.0)), upTo(1, single(S, area, spinner(S)))]); return ok;
  });
  const cycling = antiqueFloor((S, area, layout) => {
    const rk = (w) => S.size(fixture(S, 'cycling clothes rack', { goods: deal(S, 'kit', ['tees', 'tees', 'rain']) }), { w }), one = (w) => single(S, area, () => [rk(w), 'cycling clothes rack']), rb = (i, room) => (room > 1.2 ? [rk(Math.min(1.5, room - 0.08)), 'cycling clothes rack'] : null); if (/middle/.test(layout)) for (const w of [1.4, 1.15]) if (!hasIn(S, area, 'cycling clothes rack')) spread(S, area, one(w), 0.85, { max: some(1, area, 9) });
    wallsOf(S, area, mixBays(rb, shelf(S, 'shoe shelves', ['shoes'], { d: 0.36 })), { deep: 0.62, what: 'the clothes' }); if (S.rnd() < 0.7) atFloor(S, area, () => [S.make('mannequin', null), 'mannequin'], [0.6]); floorOf2(S, area, [upTo(3, one(1.15))]); return surely(S, area, 'cycling clothes rack', rk, [1.4, 1.2, 1.0]);
  });
  const bikeFitting = antiqueFloor((S, area, layout) => { const sp = () => fixture(S, 'fitting bike'); let p = null; if (/middle/.test(layout)) for (const g of [0.7, 0.5]) p = p || midst(S, area, single(S, area, () => [sp(), 'fitting bike']), g); for (const f of [0.6, 0.45, 0.35]) p = p || kit(S, area, longer(S, area), 'fitting bike', sp(), { front: f }); if (!p) return false; p.must = true; kits(S, area, 'bench', () => S.make('bench', null), [0], 0.45); prints1(S, area); floorOf2(S, area, []); (S.bays = S.bays || {})[area.id] = [() => null, {}]; return true; });
  const bikeRentals = antiqueFloor((S, area, layout) => { void layout; const mk = (w) => fixture(S, 'rental bikes', { kind: 'city' }, { w }); let ok = false; for (const w of [4.2, 3.2, 2.4, 1.75]) for (const f of [0.8, 0.65]) if (!hasIn(S, area, 'rental bikes')) onWallKit(S, area, 'rental bikes', mk(w), { front: f }); ok = surely(S, area, 'rental bikes', mk, [1.9, 1.72]); wallsOf(S, area, mixBays(boardBays(S, 'helmet wall'), partBays(S))); floorOf2(S, area, []); return ok; });
  // ---- arcade bars: a few makes of machine, each its own color and picture ----
  // (a bar's own window stays a bar's: no shop's goods in it)
  const arcadeArea = (fn) => (S, area) => { S.ways = S.ways || []; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); area.layout = V.layoutsOf(S, area)[0]; return fn(S, area, area.layout); };
  const painted1 = (S, obj, over, key, dims) => { const sl = F.families[R.OBJECTS[obj].from[S.region].family].slots, o = Object.assign({}, over); if (sl.tone) o.tone = deal(S, obj + ' colors', sl.tone); if (sl.art) o.art = deal(S, 'side art', sl.art); return fixture(S, obj, o, dims, key); };
  const cab = (S) => {
    S.cabLooks = S.cabLooks || S.shuffle(((S.mood.fix || {})['arcade cabinet'] || {}).look || ['classic', 'slant', 'curvy', 'square']).slice(0, 2); S.cabN = (S.cabN || Math.floor(S.rnd() * 5)) + 1;
    const wide = S.cabN % 6 === 0, look = S.cabLooks[Math.floor(S.cabN / 3) % S.cabLooks.length]; return painted1(S, 'arcade cabinet', { look, kind: wide ? 'wide' : 'upright' }, look + wide, wide ? { w: 1.02, d: 0.84, h: 1.84 } : { w: 0.67, d: 0.82, h: 1.8 });
  };
  const cabBay = (S) => (i, room) => { if (room < 0.74) return null; let q = cab(S); if (S.wide(q) + 0.05 > room) q = cab(S); return S.wide(q) + 0.05 > room ? null : [q, 'arcade cabinet']; };
  const pin1 = (S) => S.make('pinball', null, null, null, 'pin' + (S.pinN = ((S.pinN || 0) + 1) % 4)), pinBay = (S) => (i, room) => { const q = pin1(S); return S.wide(q) + 0.08 > room ? null : [q, 'pinball']; };
  const BIGOBJ = { 'driving game': 'driving', 'light gun game': 'lightgun', 'dance game': 'dance', 'ball alley': 'alley' }, big1 = (S, o) => painted1(S, o, { kind: BIGOBJ[o] }, '');
  // machines back to back, k a side
  const cabIsle = (S, area, k) => { const W = 0.69 * k, D = 0.84; return { w: W + 0.02, d: 2 * D + 0.03, seats: 2 * W, put: (x, y, t) => { const group = `floor ${area.id} ${setNo(S)}`; let first = null; for (let i = 0; i < k; i++) for (const s of [1, -1]) { let q = cab(S); if (q.kind === 'wide') q = cab(S); const u = (i - (k - 1) / 2) * 0.69, v = -s * (D / 2 + 0.004), p = stood(S, area, q, 'arcade cabinet', x + Math.cos(t) * u - Math.sin(t) * v, y + Math.sin(t) * u + Math.cos(t) * v, t + (s > 0 ? 0 : PI), { group }); if (!p) return null; first = first || p; } first.set = true; return first; } }; };
  const cabinets = arcadeArea((S, area, layout) => {
    const o = { deep: 0.92, front: 0.85, what: 'the machines' }, run = longways(area)[0] ? 'cases running back' : 'cases across', other = run === 'cases across' ? 'cases running back' : 'cases across'; let n = 0;
    if (!/walls/.test(layout)) n = backToBack(S, area, /across/.test(layout) ? other : run, cabBay(S), 1.78, { deep: 0.86, what: 'a row of machines' });
    wallsOf(S, area, cabBay(S), o); if (!n) for (const k of [3, 2, 1]) spread(S, area, cabIsle(S, area, k), 0.9, { turns: longways(area) });
    floorOf2(S, area, [cabIsle(S, area, 2), cabIsle(S, area, 1)]); return surely(S, area, 'arcade cabinet', () => cab(S), [1]);
  });
  const pinballs = arcadeArea((S, area, layout) => {
    const D = S.deep(pin1(S)); if (/two/.test(layout)) backToBack(S, area, longways(area)[0] ? 'cases running back' : 'cases across', pinBay(S), 2 * D + 0.1, { deep: D + 0.03, what: 'a row of pinball' });
    wallsOf(S, area, pinBay(S), { deep: D + 0.08, front: 0.8, what: 'the pinball' }); floorOf2(S, area, [cabIsle(S, area, 1)]); return surely(S, area, 'pinball', () => pin1(S), [1]);
  });
  const bigGames = arcadeArea((S, area, layout) => {
    const turn = ['driving game', 'driving game', 'light gun game', 'driving game', 'driving game', 'dance game']; let k = 0; const next = (i, room) => { for (let j = 0; j < turn.length; j++) { const o = turn[(k + j) % turn.length], q = big1(S, o); if (S.wide(q) + 0.08 <= room) { k += j + 1; return [q, o]; } } return null; };
    if (/side by side/.test(layout)) furnitureWalls(S, area, longer(S, area).slice(0, 1), { next, deep: 1.86, front: 0.9, hang: false, what: 'the big machines' });
    wallsOf(S, area, next, { deep: 1.86, front: 0.85, what: 'the big machines' }); floorOf2(S, area, [cabIsle(S, area, 2), cabIsle(S, area, 1)]); return surely(S, area, 'driving game', () => big1(S, 'driving game'), [1], { fronts: [0.8, 0.65, 0.5] });
  });
  const alleys = arcadeArea((S, area, layout) => { const next = (i, room) => { const q = big1(S, 'ball alley'); return i < 4 && S.wide(q) + 0.06 <= room ? [q, 'ball alley'] : null; }; furnitureWalls(S, area, /corner/.test(layout) ? longer(S, area).reverse() : longer(S, area), { next, deep: 2.88, front: 1.0, hang: false, what: 'the ball alleys' }); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, [cabIsle(S, area, 1)]); return surely(S, area, 'ball alley', () => big1(S, 'ball alley'), [1], { fronts: [0.9, 0.7, 0.55] }); });
  const tableGames = arcadeArea((S, area, layout) => {
    const one = (o) => single(S, area, () => [painted1(S, o, null, ''), o]), m2 = m2Of(area); let n = 0; for (const g of [1.05, 0.9, 0.75, 0.6]) if (!n) n += spread(S, area, one('air hockey table'), g, { max: some(1, area, 24), turns: /side/.test(layout) ? [1 - longways(area)[0]] : longways(area) });
    if (!n) return false; for (const g of [0.95, 0.8]) if (!hasIn(S, area, 'foosball table')) spread(S, area, one('foosball table'), g, { max: some(1, area, 16) }); void m2; floorOf2(S, area, [upTo(1, one('foosball table')), cabIsle(S, area, 1)]); return true;
  });
  const tokens = arcadeArea((S, area, layout) => {
    const change = () => surely(S, area, 'token machine', () => fixture(S, 'token machine'), [1]), prize = () => { for (const w of [1.8, 1.4, 1.0]) for (const f of [0.85, 0.7]) if (!hasIn(S, area, 'prize case')) onWallKit(S, area, 'prize case', fixture(S, 'prize case', null, { w }), { front: f }); };
    if (/prize/.test(layout)) S.attempt(() => { prize(); return change(); }); if (!change()) return false; prize(); if (m2Of(area) > 6) onWallKit(S, area, 'photo booth', fixture(S, 'photo booth'), { front: 0.75 }); floorOf2(S, area, [cabIsle(S, area, 1)]); return true;
  });
  const machineRepair = arcadeArea((S, area, layout) => {
    const mk = (w) => stocked(S.make('repair bench', area, null, { w }), nth(S)); let p = null; if (/middle/.test(layout) && Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) > 2.9) for (const g of [0.85, 0.7]) p = p || midst(S, area, single(S, area, () => [mk(1.5), 'repair bench']), g);
    p = p || kits(S, area, 'repair bench', mk, [1.8, 1.5, 1.3], [0.85, 0.7, 0.55], true); if (!p) return false; p.must = true; kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.2, 0.9, 0.7], 0.6); for (let i = 0; i < 1 + m2Of(area) / 5; i++) if (!kits(S, area, 'arcade cabinet', () => cab(S), [0], 0.55)) break; return true;
  });
  const ARCADE = new Set(['arcade cabinets', 'pinball row', 'big machines', 'ball alleys', 'table games', 'tokens and prizes']);

  // ---- board game stores ----
  const gondola = (S, w) => fixture(S, 'game gondola', null, { w, h: S.islandH = S.islandH || 1.32 }), gondolas = (S, area, w) => single(S, area, () => [gondola(S, w), 'game gondola']), boxed = (S) => shelf(S, 'game shelves', ['games'], { d: 0.38 }), booksUp = (S, obj, lo = 0.8) => stock(S, obj, { h: tallH(S), d: 0.38 }, lo, 1.7);
  const gameAisles = antiqueFloor((S, area, layout) => {
    const t = longways(area)[0], turns = [/across/.test(layout) ? 1 - t : t], out = () => { for (const k of [4, 3, 2, 1]) for (const g of [1.0, 0.9]) if (k > 1 ? !hasIn(S, area, 'game gondola') : true) spread(S, area, endOn(S, area, k, () => gondola(S, 1.25), 'game gondola'), g, { turns, max: /walls/.test(layout) ? some(1, area, 16) : 99 }); };
    if (/walls/.test(layout)) { wallsOf(S, area, boxed(S)); out(); } else { out(); wallsOf(S, area, boxed(S)); }
    if (!hasIn(S, area, 'game gondola')) for (const w of [1.1, 0.85]) for (const g of [0.8, 0.65, 0.5]) if (!hasIn(S, area, 'game gondola')) midst(S, area, gondolas(S, area, w), g); if (!hasIn(S, area, 'game gondola')) onWallKit(S, area, 'game gondola', gondola(S, 0.85), { front: 0.6 });
    if (S.rnd() < 0.5) spread(S, area, single(S, area, spinner(S)), 0.8, { max: 1, loose: true }); floorOf2(S, area, [upTo(6, gondolas(S, area, 1.2)), upTo(3, gondolas(S, area, 0.85))]);
    if (!surely(S, area, 'game shelves', (w) => fixture(S, 'game shelves', { goods: 'games' }, { w, h: tallH(S), d: 0.38 }), [1.3, 1.0, 0.75])) return false; return hasIn(S, area, 'game gondola');
  });
  const gaming = (S, w, over) => () => fixture(S, 'game table', Object.assign({ game: deal(S, 'games out', ['board', 'cards', 'hexes', 'dungeon', 'board']) }, over), { w, d: 0.88 }), gamers = (S, area, k, w, n) => satAt(S, area, gaming(S, w), 'game table', S.make('chair', area), 'chair', n, n, { k, gap: -0.08 });
  const playTables = antiqueFloor((S, area, layout) => {
    let n = 0; if (/long/.test(layout)) for (const [k, c] of [[3, 6], [2, 4]]) if (!n) n += spread(S, area, gamers(S, area, k, 1.5, c), 0.8, { turns: longways(area) });
    for (const [w, c, g] of [[1.5, 2, 0.85], [1.5, 2, 0.7], [0.95, 1, 0.7]]) if (n < some(1, area, 7)) n += spread(S, area, gamers(S, area, 1, w, c), g, { stag: /stagger/.test(layout) }); for (const g of [0.55, 0.45]) if (!n) n += spread(S, area, gamers(S, area, 1, 0.95, 1), g, { max: 1 });
    wallsOf(S, area, boxed(S), { front: 0.65, what: 'games to play' }); floorOf2(S, area, [upTo(2, gamers(S, area, 1, 0.95, 1))]); return n;
  });
  const miniatures = antiqueFloor((S, area, layout) => {
    if (/case/.test(layout)) for (const w of [1.6, 1.2, 0.9]) if (!hasIn(S, area, 'model case')) onWallKit(S, area, 'model case', fixture(S, 'model case', { goods: 'models' }, { w }), { front: 0.75 }); const mk = booksUp(S, 'miniature rack');
    if (/case/.test(layout) && !S.attempt(() => surely(S, area, 'miniature rack', (w) => fixture(S, 'miniature rack', null, { w, h: tallH(S), d: 0.38 }), [1.4, 1.1, 0.85]))) S.L.pieces.filter((p) => p.role === 'model case' && p.area === area.id).forEach((p) => S.L.pieces.splice(S.L.pieces.indexOf(p), 1));
    wallsOf(S, area, mixBays(mk, mk, booksUp(S, 'model paint rack')), { what: 'the miniatures' }); floorOf2(S, area, []); return surely(S, area, 'miniature rack', (w) => fixture(S, 'miniature rack', null, { w, h: tallH(S), d: 0.38 }), [1.4, 1.1, 0.85]);
  });
  const battles = antiqueFloor((S, area, layout) => {
    const mk = () => fixture(S, 'battle table', { ground: deal(S, 'grounds', ['grass', 'desert', 'snow', 'city']) }), st = S.make('game stool', area), set = (k, c) => satAt(S, area, mk, 'battle table', st, 'game stool', c, c, { k, gap: 0.05 }); let n = 0;
    if (/end/.test(layout)) for (const g of [0.95, 0.8]) if (!n) n += spread(S, area, set(2, 3), g, {}); for (const [c, g] of [[2, 0.9], [2, 0.75], [1, 0.65], [1, 0.5]]) if (!n || c > 1) n += spread(S, area, set(1, c), g, {});
    wallsOf(S, area, mixBays(booksUp(S, 'miniature rack'), booksUp(S, 'model paint rack')), { front: 0.65 }); floorOf2(S, area, []); if (!n) n = +!!atFloor(S, area, () => [mk(), 'battle table'], [0.7, 0.55, 0.45]); return n;
  });
  const tradingCards = antiqueFloor((S, area, layout) => {
    const wall = (w) => fixture(S, 'card wall', null, { w, h: tallH(S), d: 0.38 }), mk = (w) => fixture(S, 'card case', null, { w, d: 0.54 }), r = wareCounter(S, area, layout, 'card case', mk, 0.92, 1.85, Math.min(5, 1.9 + (S.W * S.D) / 60), wall, 'card wall'); void r;
    if (!surely(S, area, 'card case', mk, [1.5, 1.2, 0.95])) return false; wallsOf(S, area, booksUp(S, 'card wall'), { what: 'the cards' }); floorOf2(S, area, []); return surely(S, area, 'card wall', wall, [1.4, 1.1, 0.85]);
  });
  const rulebooks = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'rulebook shelves', null, { w, h: tallH(S), d: 0.38 }); if (/dice/.test(layout)) S.attempt(() => { for (const w of [1.4, 1.1, 0.95]) if (!hasIn(S, area, 'dice case')) onWallKit(S, area, 'dice case', fixture(S, 'dice case', null, { w, d: 0.54 }), { front: 0.75 }); return surely(S, area, 'rulebook shelves', mk, [1.5, 1.2, 0.85]); });
    wallsOf(S, area, booksUp(S, 'rulebook shelves'), { what: 'the rulebooks' }); floorOf2(S, area, []); return surely(S, area, 'rulebook shelves', mk, [1.4, 1.1, 0.85]);
  });
  // (both in a card store's one corner: the games, the rulebooks beside them, dice in a case or an island of games)
  const gamesCorner = antiqueFloor((S, area, layout) => {
    const up = (name, over) => (w) => fixture(S, name, over, { w, h: tallH(S), d: 0.38 }), both = () => surely(S, area, 'game shelves', up('game shelves', { goods: 'games' }), [1.3, 1.0, 0.75]) && surely(S, area, 'rulebook shelves', up('rulebook shelves', null), [1.3, 1.0, 0.75]);
    if (!S.attempt(both)) return false;
    if (/dice/.test(layout)) S.attempt(() => { for (const w of [1.4, 1.1, 0.95]) if (!hasIn(S, area, 'dice case')) onWallKit(S, area, 'dice case', fixture(S, 'dice case', null, { w, d: 0.54 }), { front: 0.75 }); return hasIn(S, area, 'dice case'); });
    if (/island/.test(layout)) for (const w of [1.2, 0.85]) if (!hasIn(S, area, 'game gondola')) midst(S, area, gondolas(S, area, w), 0.8);
    wallsOf(S, area, mixBays(boxed(S), booksUp(S, 'rulebook shelves')), { what: 'the games and rulebooks' }); floorOf2(S, area, []); return true;
  });
  const gameLibrary = antiqueFloor((S, area, layout) => { void layout; wallsOf(S, area, boxed(S), { what: 'games to borrow' }); floorOf2(S, area, [upTo(1, gamers(S, area, 1, 0.95, 1))]); return surely(S, area, 'game shelves', (w) => fixture(S, 'game shelves', { goods: 'games' }, { w, h: tallH(S), d: 0.38 }), [1.4, 1.1, 0.75]); });
  const modelPainting = antiqueFloor((S, area, layout) => {
    const st = S.make('game stool', area), mk = (w) => fixture(S, 'model painting desk', null, { w, d: 0.62 }); let n = 0; void layout;
    for (const f of [1.0, 0.85, 0.7]) for (const w of [1.7, 1.4, 1.12]) for (let i = 0; i < 2; i++) if (n < 1 + m2Of(area) / 7) S.attempt(() => { const p = kit(S, area, longer(S, area), 'model painting desk', mk(w), { front: f }); if (!p) return false; const d = S.deep(p.spec), c = S.L.fp(st), v = [Math.sin(p.a), -Math.cos(p.a)], k = w > 1.5 ? 2 : 1; let ok = false; for (let j = 0; j < k; j++) { const e = (j - (k - 1) / 2) * 0.8, q = d / 2 + 0.05 + c.mx[1]; ok = !!S.put(area, st, p.x + v[0] * q + Math.cos(p.a) * e, p.y + v[1] * q + Math.sin(p.a) * e, p.a, 0, { role: 'game stool', group: p.group, sure: true }) || ok; } if (!ok || !passable(S)) return false; p.must = true; n++; return true; });
    wallsOf(S, area, booksUp(S, 'model paint rack'), { what: 'the paints' }); floorOf2(S, area, []); return n;
  });
  const gameRoom = antiqueFloor((S, area, layout) => {
    let r = null; for (const [k, w, c] of [[2, 1.5, 4], [2, 1.2, 3], [1, 1.7, 3], [1, 1.4, 2], [1, 0.95, 1]]) for (const g of [0.75, 0.6]) if (!r) r = central(S, area, gamers(S, area, k, w, c), g); if (!r) return false; if (r.p) r.p.must = true;
    if (/shelves/.test(layout)) wallsOf(S, area, boxed(S), { front: 0.6 }); else kits(S, area, 'game shelves', (w) => fixture(S, 'game shelves', { goods: 'games' }, { w, h: tallH(S), d: 0.38 }), [1.4, 1.0, 0.75], 0.6); (S.bays = S.bays || {})[area.id] = [() => null, {}]; if (S.rnd() < 0.5) oneGame.screen(S, area); floorOf2(S, area, []); return true;
  });

  // ---- painting studios: every easel turned to the teacher's ----
  const easelOf1 = (S, kind, w) => fixture(S, 'class easel', { kind, subject: S.subject }, kind === 'table' ? { w: w || 1.8, d: 0.6, h: 1.25 } : { w: 0.62, d: 0.66, h: 1.62 }, kind);
  const paintClass = antiqueFloor((S, area, layout) => {
    S.subject = S.subject || S.pick(['boats', 'sunset', 'vase', 'tree', 'hills']); const st = S.make('painting stool', area), table = /table/.test(layout), ring = /horseshoe|ring/.test(layout), teach = fixture(S, 'teaching easel', { subject: S.subject }), tw = S.wide(teach), td = S.deep(teach), role = 'class easel', want = Math.max(2, Math.floor(m2Of(area) / 5.2));
    const units = (w) => (table && w ? satAt(S, area, () => easelOf1(S, 'table', w), role, st, 'painting stool', Math.max(1, Math.round(w / 0.62)), 0, { gap: 0.04 }) : satAt(S, area, () => easelOf1(S, 'floor'), role, st, 'painting stool', 1, 0, { gap: 0.02 })), W = longer(S, area).filter((g) => g.len > tw + 0.1).sort((a, b) => a.len - b.len);
    let best = 0; const T = S.shuffle([0, 1]);
    // (the teacher at a wall, the class in rows before it; or round what they all paint, the teacher at the open side)
    const lay = (g, gap, w) => {
      const at = (u, v) => S.at(g, u, v), vMax = Math.abs((g.ax ? area.rect[3] - area.rect[1] : area.rect[2] - area.rect[0])), mid = (g.a + g.b) / 2; let p = null; for (const u of [mid, mid - 0.4, mid + 0.4, mid - 0.9, mid + 0.9]) if (!p) p = stood(S, area, teach, 'teaching easel', ...at(u, 0.1 + td / 2), g.ang); if (!p) return 0; p.must = true; S.aim('the teacher', ...at(mid, 0.1 + td + 0.5), p, 0.6);
      const n0 = S.L.pieces.length, set = units(w), count = () => S.L.pieces.slice(n0).filter((q) => q.role === 'painting stool').length, put = (x, y, t) => S.attempt(() => set.put(x, y, t) && passable(S));
      if (ring) {
        const wide = g.b - g.a, cy = (0.1 + td + vMax) / 2 + 0.25, rMax = Math.min(wide / 2, vMax - cy) - set.d / 2 - 0.12, r = Math.min(rMax, 3.4); if (r > 1.15) {
          const c = at(mid, cy), half = Math.min(1.5, r - 0.5); if (half > 0.75) { const sl = fixture(S, 'still life table'), q = stood(S, area, sl, 'still life table', ...c, g.ang); if (q) q.must = false; }
          const toT = Math.atan2(at(mid, 0)[1] - c[1], at(mid, 0)[0] - c[0]), k = Math.floor((2 * PI * (r - set.d / 2 + 0.15)) / 0.86); for (let i = 0; i < k; i++) { const q = toT + ((i + 0.5) * 2 * PI) / k, off = Math.abs(Math.atan2(Math.sin(q - toT), Math.cos(q - toT))); if (off < 0.75) continue; put(c[0] + r * Math.cos(q), c[1] + r * Math.sin(q), q + PI / 2); }
        }
      }
      if (!ring || count() < 3 || vMax > 7.5) { const pw = set.w + (table ? 0.75 : 0.42), pd = set.d + gap, lo = 0.1 + td + 0.95 + set.d / 2, rows = Math.max(1, Math.floor((vMax - 0.1 - lo - set.d / 2) / pd + 1)), cols = Math.max(1, Math.floor((g.b - g.a - 0.24 - set.w) / pw + 1)), sv = rows > 1 ? Math.min(pd * 1.3, (vMax - 0.12 - set.d / 2 - lo) / (rows - 1)) : 0, su = cols > 1 ? Math.min(pw * 1.35, (g.b - g.a - 0.24 - set.w) / (cols - 1)) : 0;
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const s = T[0] && !table && i % 2 && cols > 2 ? su / 2 : 0; if (s && j === cols - 1) continue; put(...at(mid + (j - (cols - 1) / 2) * su + s, lo + i * sv), g.ang); } }
      return count();
    };
    // (each way tried and taken down again: the one that seats the most is built)
    let how = null; for (const [gap, w] of table ? [[0.75, 1.8], [0.55, 1.8], [0.6, 1.2], [0.6, 0]] : [[0.8, 0], [0.62, 0]]) { if (best >= want) break; for (const g of W) { let n = 0; S.attempt(() => { n = lay(g, gap, w); return false; }); if (n > best) { best = n; how = [g, gap, w]; } } }
    if (!how) return false; best = 0; S.attempt(() => (best = lay(...how)) > 0); if (!best) return false;
    if (best < want * 0.7) spread(S, area, units(0), 0.75, { max: Math.ceil(want * 0.8) - best, turns: [0] }); (S.bays = S.bays || {})[area.id] = [() => null, {}]; hangArt(S, area, longer(S, area), { small: true }); floorOf2(S, area, []); return best;
  });
  const sinkBay = (S) => (w) => fixture(S, 'paint sink', null, { w, d: 0.58 }), brushBay = (S) => stock(S, 'brush rack', { d: 0.33 }, 0.62, 1.05), apronBay = (S) => stock(S, 'apron hooks', { d: 0.3 }, 0.92, 1.7), dryBay = (S) => stock(S, 'canvas drying rack', { d: 0.55, h: 1.65 }, 0.68, 1.05), artBay = (S) => booksUp(S, 'art supply shelves'), tubeBay = (S) => booksUp(S, 'paint tube rack');
  const washUp = antiqueFloor((S, area, layout) => { void layout; if (!surely(S, area, 'paint sink', sinkBay(S), [1.8, 1.5, 1.2])) return false; wallsOf(S, area, sells(S) === 'pottery' ? brushBay(S) : mixBays(brushBay(S), apronBay(S)), { front: 0.65, what: 'the brushes' }); floorOf2(S, area, []); return true; });
  const drying = antiqueFloor((S, area, layout) => { if (/row/.test(layout)) spread(S, area, backs(S, area, () => fixture(S, 'canvas drying rack', null, { w: 0.95, d: 0.52, h: 1.65 }), 'canvas drying rack'), 0.85, { max: some(1, area, 6) }); wallsOf(S, area, dryBay(S), { deep: 0.62, what: 'the racks' }); floorOf2(S, area, []); return surely(S, area, 'canvas drying rack', (w) => fixture(S, 'canvas drying rack', null, { w, d: 0.52, h: 1.65 }), [0.95, 0.7]); });
  const canvasBin = (S, area) => single(S, area, () => [fixture(S, 'canvas bin', null, { w: 1.1, d: 0.64 }), 'canvas bin']);
  const artSupplies = wallAnd('art supply shelves', artBay, { mix: (S) => mixBays(artBay(S), tubeBay(S)), table: canvasBin, when: /bins/, what: 'the paints', most: 2 });
  const studentArt = antiqueFloor((S, area, layout) => { const n = hangArt(S, area, longer(S, area)); if (/bench/.test(layout)) for (const g of [1.0, 0.8]) if (!hasIn(S, area, 'gallery bench')) midst(S, area, single(S, area, bench2(S)), g); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, [upTo(1, single(S, area, bench2(S)))]); return n; });
  const aprons = antiqueFloor((S, area, layout) => { if (/bench/.test(layout)) S.attempt(() => onWallKit(S, area, 'lobby bench', S.make('lobby bench', null), { front: 0.6 }) && surely(S, area, 'apron hooks', (w) => fixture(S, 'apron hooks', null, { w, d: 0.3 }), [1.6, 1.2, 0.95])); wallsOf(S, area, apronBay(S), { front: 0.6, what: 'the aprons' }); floorOf2(S, area, []); return surely(S, area, 'apron hooks', (w) => fixture(S, 'apron hooks', null, { w, d: 0.3 }), [1.6, 1.2, 0.95]); });

  // ---- pottery to paint ----
  const POTH = (S) => Math.min(tallH(S), 2.05), bisque = (S, h) => (w) => fixture(S, 'bisque shelves', null, { w, h: h || POTH(S), d: 0.38 }), bisqueBay = (S) => bays((w) => [bisque(S)(w), 'bisque shelves'], 0.82, 1.7), fired = (S) => (w) => fixture(S, 'finished pottery shelves', null, { w, h: POTH(S), d: 0.38 }), firedBay = (S) => bays((w) => [fired(S)(w), 'finished pottery shelves'], 0.82, 1.7), glazes = (S) => (w) => fixture(S, 'glaze wall', null, { w, h: Math.min(S.H - 0.4, 1.95) }), glazeBay = (S) => bays((w) => [glazes(S)(w), 'glaze wall'], 0.92, 1.8);
  const bisqueTable = (S, area, w = 1.4) => single(S, area, () => [fixture(S, 'bisque table', null, { w, d: 0.74 }), 'bisque table']), lowRow = (S, area, w = 1.3) => backs(S, area, () => bisque(S, 1.3)(w), 'bisque shelves');
  const potteryShelves = antiqueFloor((S, area, layout) => {
    if (/rows/.test(layout)) { spread(S, area, lowRow(S, area), 0.95, { turns: longways(area) }) || spread(S, area, lowRow(S, area, 0.95), 0.8, { turns: longways(area) }); wallsOf(S, area, bisqueBay(S)); } else if (/table/.test(layout)) { if (!S.attempt(() => { wallsOf(S, area, bisqueBay(S)); return hasIn(S, area, 'bisque shelves') && spread(S, area, bisqueTable(S, area), 0.85, { max: some(1, area, 12), turns: longways(area) }); })) wallsOf(S, area, bisqueBay(S)); } else wallsOf(S, area, bisqueBay(S));
    floorOf2(S, area, [upTo(2, bisqueTable(S, area)), upTo(3, lowRow(S, area, 1.0)), upTo(2, bisqueTable(S, area, 1.1))]); return surely(S, area, 'bisque shelves', bisque(S), [1.4, 1.1, 0.85]);
  });
  const TOPTONES = ['red', 'teal', 'yellow', 'pink', 'sky', 'lime'], potTable = (S, obj, dims, over, key) => fixture(S, obj, Object.assign({ tone: deal(S, 'table tops', TOPTONES) }, over), dims, key), ownTop = (S, obj) => fixture(S, obj).look === 'round';
  // a round table, chairs all round it
  const roundOf = (S, area, obj, chair, k, mk) => { const sp = mk(), ch = S.make(chair, area), f = S.L.fp(ch), r = S.wide(sp) / 2 + 0.06, R1 = r + f.mx[1] - f.mn[1]; return { w: 2 * R1 + 0.02, d: 2 * R1 + 0.02, seats: k, put: (x, y, t) => S.attempt(() => { const g = { group: `${obj} ${area.id} ${setNo(S)}`, atWindow: true, in: area.room ? area.rect : null }, p = stood(S, area, mk(), obj, x, y, t, g); if (!p) return null; for (let i = 0; i < k; i++) { const q = t - PI / 2 + (i * 2 * PI) / k, rr = r - f.mn[1]; if (!S.put(area, ch, x + Math.cos(q) * rr, y + Math.sin(q) * rr, q - PI / 2, 0, Object.assign({ role: chair }, g))) return null; } p.set = true; return p; }) }; };
  const paintTables = antiqueFloor((S, area, layout) => {
    const ch = S.make('painting chair', area), house = fixture(S, 'pottery table').look, sq = house === 'round' ? 'plank' : house, mk = (w) => () => potTable(S, 'pottery table', { w, d: 0.84 }, { look: sq }, 'sq'), set = (k, w, n) => satAt(S, area, mk(w), 'pottery table', ch, 'painting chair', n, n, { k, gap: -0.06 }), disc = (k, w) => roundOf(S, area, 'pottery table', 'painting chair', k, () => potTable(S, 'pottery table', { w, d: w }, { look: 'round' }, 'disc')); let n = 0;
    if (/round/.test(layout)) n += spread(S, area, disc(5, 1.15), 0.7); else if (/long/.test(layout)) for (const [k, c] of [[3, 6], [2, 4]]) if (!n) n += spread(S, area, set(k, 1.3, c), 0.8, { turns: longways(area) });
    for (const [w, c, g] of [[1.5, 2, 0.85], [1.5, 2, 0.7], [0.95, 1, 0.65]]) if (n < some(1, area, 7)) n += spread(S, area, set(1, w, c), g); for (const g of [0.55, 0.45]) if (!n) n += spread(S, area, set(1, 0.95, 1), g, { max: 1 });
    if (m2Of(area) > 20) littleOnes(S, area, 0.7, 1); wallsOf(S, area, mixBays(firedBay(S), bisqueBay(S)), { front: 0.65 }); floorOf2(S, area, [upTo(2, set(1, 0.95, 1))]); return n;
  });
  // (a low table, low chairs)
  const littleOnes = (S, area, gap, most) => { const ch = S.size(S.make('painting chair', area), { h: 0.6, w: 0.34, d: 0.36 }), house = fixture(S, 'little pottery table').look, mk = (w) => () => potTable(S, 'little pottery table', house === 'round' ? { w: 0.95, d: 0.95 } : { w, d: 0.64 }, null); return spread(S, area, house === 'round' ? satAt(S, area, mk(1), 'little pottery table', ch, 'painting chair', 1, 1, { gap: -0.02 }) : satAt(S, area, mk(1.15), 'little pottery table', ch, 'painting chair', 2, 2, { gap: -0.02 }), gap, { max: most }); };
  const glazeWall1 = antiqueFloor((S, area, layout) => { if (!surely(S, area, 'glaze wall', glazes(S), [1.8, 1.5, 1.2, 0.95])) return false; wallsOf(S, area, glazeBay(S), { what: 'the colors' }); const cart = single(S, area, () => [fixture(S, 'brush cart'), 'brush cart']); if (/cart/.test(layout)) for (const g of [0.75, 0.6]) if (!hasIn(S, area, 'brush cart')) placed(S, area, cart, [g], byWall(area)); floorOf2(S, area, [upTo(1, cart)]); return true; });
  const birthday = antiqueFloor((S, area, layout) => {
    const ch = S.make('painting chair', area), tone = deal(S, 'party', TOPTONES), house = fixture(S, 'party table').look, mk = (w) => () => fixture(S, 'party table', { tone }, { w, d: 0.9 }), set = (k, w, c) => satAt(S, area, mk(w), 'party table', ch, 'painting chair', c, c, { k, gap: -0.06 }); let n = 0; void house;
    if (/one long/.test(layout)) for (const [k, w, c] of [[2, 2.2, 7], [2, 1.9, 6], [1, 2.8, 4], [1, 2.4, 4]]) for (const g of [0.8, 0.65]) if (!n && central(S, area, set(k, w, c), g)) n++; for (const [w, c, g] of [[2.4, 4, 0.8], [2.0, 3, 0.7], [1.85, 3, 0.55], [1.82, 2, 0.45]]) if (!n) n += spread(S, area, set(1, w, c), g, { max: 1 + Math.floor(m2Of(area) / 13) }); if (!n) return false;
    if (/little/.test(layout)) littleOnes(S, area, 0.6, 2); const bl = single(S, area, () => [fixture(S, 'party balloons'), 'party balloons']); for (let i = 0; i < 1 + m2Of(area) / 14; i++) if (!placed(S, area, bl, [0.35, 0.22], byWall(area))) break;
    kits(S, area, 'gift table', (w) => S.size(fixture(S, 'gift table', { goods: 'gifts' }), { w, d: 0.62 }), [1.2, 0.95], 0.6); prints1(S, area); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return n;
  });
  const kilnRoom = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0]; const L = longer(S, area), W = /corner/.test(area.layout) ? L.slice().reverse() : L, m2 = m2Of(area), kiln = () => { for (const f of [0.9, 0.75, 0.6]) { const p = kit(S, area, W, 'kiln', fixture(S, 'kiln'), { front: f, must: true }); if (p) return p; } return null; }, rack = (w) => fixture(S, 'ware rack', null, { w }), racks = () => kits(S, area, 'ware rack', rack, [1.05, 0.85, 0.72], [0.7, 0.55, 0.45], true);
    if (!S.attempt(() => kiln() && racks()) && !S.attempt(() => racks() && kiln())) return false; if (m2 > 8) kit(S, area, W, 'kiln', fixture(S, 'kiln'), { front: 0.75 }); for (let i = 0; i < 1 + m2 / 6; i++) if (!kits(S, area, 'ware rack', rack, [1.05, 0.85, 0.72], 0.6)) break;
    const bk = single(S, area, () => [fixture(S, 'glaze bucket', { look: deal(S, 'buckets', ['plank', 'steel', 'white', 'deep']) }), 'glaze bucket']); for (let i = 0; i < 3; i++) if (!placed(S, area, bk, [0.05], (x, y, t, w, d) => byWall(area)(x, y, t, w, d))) break; return true;
  };
  const readyShelves = antiqueFloor((S, area, layout) => { void layout; wallsOf(S, area, firedBay(S), { what: 'what is ready' }); floorOf2(S, area, [upTo(1, bisqueTable(S, area, 1.1))]); return surely(S, area, 'finished pottery shelves', fired(S), [1.4, 1.1, 0.85]); });
  const handprints = antiqueFloor((S, area, layout) => { const tl = () => surely(S, area, 'sample tiles', (w) => fixture(S, 'sample tiles', null, { w }), [1.4, 1.1, 0.85]); let n = 0; for (const g of [0.7, 0.55, 0.45, 0.35]) if (!n) n += littleOnes(S, area, g, some(1, area, 7)); if (!n) return false; if (/tiles/.test(layout)) tl(); wallsOf(S, area, mixBays(stock(S, 'sample tiles', null, 0.85, 1.6), firedBay(S)), { front: 0.55 }); floorOf2(S, area, []); return n; });
  const wheels = antiqueFloor((S, area, layout) => {
    const st = S.make('painting stool', area), mk = () => fixture(S, "potter's wheel"), one = satAt(S, area, mk, "potter's wheel", st, 'painting stool', 1, 0, { gap: 0.03 }), sp = mk(), D = S.deep(sp), two = { w: one.w, d: 2 * one.d + 0.02, seats: 2, put: (x, y, t) => S.attempt(() => { const e = one.d / 2 + 0.01, a = one.put(x + Math.sin(t) * e, y - Math.cos(t) * e, t); return a && one.put(x - Math.sin(t) * e, y + Math.cos(t) * e, t + PI) ? a : null; }) }; let n = 0; void D;
    if (/facing/.test(layout)) for (const g of [0.7, 0.55]) if (!n) n += 2 * spread(S, area, two, g); for (const g of [0.75, 0.6, 0.45]) if (n < some(1, area, 5)) n += spread(S, area, one, g, { max: some(1, area, 4) }); if (!n) return false; kits(S, area, 'ware rack', (w) => fixture(S, 'ware rack', null, { w }), [1.0, 0.75], 0.6); (S.bays = S.bays || {})[area.id] = [firedBay(S), { front: 0.6 }]; floorOf2(S, area, []); return n;
  });
  // ---- trading cards ----
  // a table on the wall with chairs or stools drawn up before it: a seat to every `pitch` m of it
  const satWall = (S, area, obj, mk, ws, st, role, pitch, most) => {
    const c = S.L.fp(st), out = c.mx[1] - c.mn[1]; let n = 0;
    for (const f of [out + 0.5, out + 0.3, out + 0.12]) for (const w of ws) for (let i = 0; i < 2; i++) if (n < most) S.attempt(() => { const p = kit(S, area, longer(S, area), obj, mk(w), { front: f }); if (!p) return false; const W = S.wide(p.spec), d = S.deep(p.spec), v = [Math.sin(p.a), -Math.cos(p.a)], k = Math.max(1, Math.floor(W / pitch)); p.group = p.group || `sat ${area.id} ${setNo(S)}`; for (let j = 0; j < k; j++) { const e = ((j - (k - 1) / 2) * W) / k, q = d / 2 + 0.05 - c.mn[1]; if (!S.put(area, st, p.x + v[0] * q + Math.cos(p.a) * e, p.y + v[1] * q + Math.sin(p.a) * e, p.a + PI, 0, { role, group: p.group, atWindow: true })) return false; } if (!passable(S)) return false; p.must = true; n++; return true; });
    return n;
  };
  const cardUp = (S, obj, over, lo = 0.82, hi = 1.65) => bays((w) => [fixture(S, obj, over || null, { w, h: tallH(S) }), obj], lo, hi), cardOf = (S, obj, over) => (w) => fixture(S, obj, over || null, { w, h: tallH(S) }), SPORTS = { sport: 'players' }, MONSTERS = { sport: 'monsters' };
  const eitherKind = (S) => ({ sport: deal(S, 'kinds of card', ['players', 'monsters']) }), packBays = (S, over) => bays((w) => [fixture(S, 'pack wall', over || eitherKind(S), { w, h: tallH(S) }), 'pack wall'], 0.82, 1.7), suppliesUp = (S) => cardUp(S, 'supply pegboard'), boxTable = (S, area, w = 1.5) => single(S, area, () => [fixture(S, 'card box table', eitherKind(S), { w }), 'card box table']);
  const cardCounter = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'card showcase', null, { w, d: 0.54 }), wall = (w) => fixture(S, 'pack wall', eitherKind(S), { w, h: tallH(S) }), L = longer(S, area), o = { obj: 'card showcase', mk, lo: 0.92, hi: 1.85, lens: lensOf(S, area, 0.92, Math.min(7, 2.2 + (S.W * S.D) / 34)), behind: alongWall(S, area, wall, 'pack wall', 0.8, 1.7), deep: 0.44 };
    let r = null; for (const turn of / U/.test(layout) ? [2, 1] : / L/.test(layout) ? [1] : [0]) r = r || served(S, area, Object.assign({ turn, walls: L }, o)); if (!r) return false; tillOn(S, area, 'card showcase'); wallsOf(S, area, packBays(S)); floorOf2(S, area, [upTo(2, backs(S, area, () => fixture(S, 'card case', null, { w: 1.5, d: 0.54 }), 'card case')), upTo(2, single(S, area, giftTable(S, ['games'], 1.2)))]); return hasIn(S, area, 'register');
  });
  const singles = (wallObj, over) => antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'card case', null, { w, d: 0.54 }), up = wallObj === 'pack wall' ? cardOf(S, wallObj, over) : (w) => fixture(S, 'card wall', null, { w, h: tallH(S), d: 0.38 }), bay = wallObj === 'pack wall' ? packBays(S, over) : booksUp(S, 'card wall'), cased = stock(S, 'card case', { d: 0.54 }, 0.92, 1.85);
    // (cases first along a wall, the racks on what is left; or the racks, a case out before them)
    if (/racks/.test(layout)) { if (!S.attempt(() => surely(S, area, wallObj, up, [1.6, 1.2, 0.85]) && surely(S, area, 'card case', mk, [1.7, 1.3, 0.95]))) return false; } else if (!S.attempt(() => { const L = longer(S, area); furnitureWalls(S, area, L.slice(0, / L/.test(layout) ? 2 : 1).map((g, i) => (i ? Object.assign({}, g, { b: Math.min(g.b, g.a + 2) }) : g)).slice(0, L.length > 1 ? 2 : 0), { next: cased, deep: 0.6, front: 0.8, hang: false, what: 'the cases' }); return surely(S, area, 'card case', mk, [1.7, 1.3, 0.95]) && surely(S, area, wallObj, up, [1.6, 1.2, 0.85]); }) && !S.attempt(() => surely(S, area, wallObj, up, [1.2, 0.85]) && surely(S, area, 'card case', mk, [1.3, 0.95]))) return false;
    wallsOf(S, area, bay, { what: 'the cards' }); const ca = backs(S, area, () => mk(1.5), 'card case'); if (m2Of(area) > 14) spread(S, area, ca, 0.95, { max: some(0, area, 14), turns: longways(area) }); floorOf2(S, area, [upTo(1, ca)]); return true;
  });
  const sealedBoxes = wallAnd('pack wall', (S) => packBays(S), { table: (S, area) => single(S, area, giftTable(S, ['games'], 1.2)), when: /table/, what: 'the boxes', most: 2 });
  const cardGoods = (obj, over, ws = [1.5, 1.15, 0.85], mix) => antiqueFloor((S, area, layout) => { void layout; if (!surely(S, area, obj, cardOf(S, obj, over), ws)) return false; wallsOf(S, area, mix ? mix(S) : cardUp(S, obj, over), { what: 'the cards' }); floorOf2(S, area, []); return true; });
  const bargains = antiqueFloor((S, area, layout) => {
    let n = 0; const mk = (w) => fixture(S, 'card box table', eitherKind(S), { w }); if (/wall/.test(layout)) for (const w of [1.8, 1.5, 1.2]) for (let i = 0; i < 2; i++) if (n < some(1, area, 7) && onWallKit(S, area, 'card box table', mk(w), { front: 0.75 })) n++;
    for (const w of [1.8, 1.5, 1.2]) for (const g of [0.85, 0.65, 0.5]) if (!n) n += spread(S, area, boxTable(S, area, w), g, { max: some(1, area, 8) }); wallsOf(S, area, mixBays(packBays(S), suppliesUp(S)), { front: 0.65 }); floorOf2(S, area, []); return n;
  });
  const memorabilia = antiqueFloor((S, area, layout) => { if (!surely(S, area, 'framed jersey', cardOf(S, 'framed jersey'), [1.7, 1.3, 1.0])) return false; if (/case/.test(layout) || m2Of(area) > 5) surely(S, area, 'signed ball case', cardOf(S, 'signed ball case'), [1.4, 1.1, 0.82]); wallsOf(S, area, mixBays(cardUp(S, 'signed ball case', null, 0.82, 1.55), cardUp(S, 'framed jersey', null, 0.97, 1.75)), { what: 'what is signed' }); floorOf2(S, area, []); return hasIn(S, area, 'framed jersey') && hasIn(S, area, 'signed ball case'); });
  const packBar = antiqueFloor((S, area, layout) => {
    const st = S.make('bar stool', area), mk = (w) => fixture(S, 'pack bar', eitherKind(S), { w }); let n = 0; if (/facing/.test(layout)) for (const [w, k] of [[1.8, 3], [1.3, 2]]) for (const g of [0.75, 0.6]) if (!n) n += spread(S, area, satAt(S, area, () => mk(w), 'pack bar', st, 'bar stool', k, 0, { gap: -0.12 }), g, { max: 1 });
    if (!n) n = satWall(S, area, 'pack bar', mk, [1.8, 1.5, 1.22], st, 'bar stool', 0.58, some(1, area, 9)); if (!n) for (const g of [0.6, 0.45]) if (!n) n += spread(S, area, satAt(S, area, () => mk(1.22), 'pack bar', st, 'bar stool', 2, 0, { gap: -0.12 }), g, { max: 1 }); wallsOf(S, area, packBays(S), { front: 0.65 }); floorOf2(S, area, []); return n;
  });
  const liveStudio = antiqueFloor((S, area, layout) => {
    const ch = S.make('desk chair', area), mk = (w) => fixture(S, 'studio desk', eitherKind(S), { w }); let n = 0; if (/middle/.test(layout)) for (const g of [0.6, 0.45]) if (!n && central(S, area, satAt(S, area, () => mk(1.3), 'studio desk', ch, 'desk chair', 1, 0, { gap: -0.1 }), g)) n = 1;
    if (!n) n = satWall(S, area, 'studio desk', mk, [1.6, 1.4, 1.22], ch, 'desk chair', 1.3, 1); if (!n) return false; const rl = single(S, area, () => [fixture(S, 'ring light'), 'ring light']); for (let i = 0; i < 1 + (m2Of(area) > 9); i++) if (!placed(S, area, rl, [0.12, 0.02], byWall(area))) break; if (!hasIn(S, area, 'ring light')) return false;
    // (boxes to open behind whoever is filmed)
    kits(S, area, 'pack wall', (w) => fixture(S, 'pack wall', eitherKind(S), { w, h: tallH(S) }), [1.5, 1.1, 0.85], 0.5); prints1(S, area); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return true;
  });

  // ---- nails ----
  // a table two sit across: A before it, B behind
  const across2 = (S, area, mk, role, A, ra, B, rb, gap = 0.02) => { const sp = mk(), w = S.wide(sp), d = S.deep(sp), fa = S.L.fp(A), fb = S.L.fp(B), lo = -d / 2 - gap - (fa.mx[1] - fa.mn[1]), hi = d / 2 + gap + fb.mx[1] - fb.mn[1], my = (lo + hi) / 2; return { w: Math.max(w, S.wide(A), S.wide(B)) + 0.02, d: hi - lo + 0.02, seats: 1, put: (x, y, t) => S.attempt(() => { const C = Math.cos(t), Q = Math.sin(t), at = (v) => [x - Q * (v - my), y + C * (v - my)], g = { group: `${role} ${area.id} ${setNo(S)}`, atWindow: true, in: area.room ? area.rect : null }, p = stood(S, area, mk(), role, ...at(0), t, g); if (!p) return null; if (!S.put(area, A, ...at(-(d / 2 + gap - fa.mn[1])), t + PI, 0, Object.assign({ role: ra }, g)) || !S.put(area, B, ...at(d / 2 + gap - fb.mn[1]), t, 0, Object.assign({ role: rb }, g))) return null; p.set = true; return p; }) }; };
  const nailTable = (S, area, w) => across2(S, area, () => fixture(S, 'manicure table', null, { w, d: 0.5 }), 'manicure table', S.make('client chair', area), 'client chair', fixture(S, 'technician stool'), 'technician stool'), polishUp = (S) => (w) => fixture(S, 'polish rack', null, { w, h: Math.min(tallH(S), 2.05) });
  // (walls with nothing of their own: a rack of polish or two, seats under pictures between)
  const nailBays = (S) => (i, room) => { S.nailN = S.nailN || 0; const k = S.nailN++ % 3; if (k === 0 && room > 0.9 && S.nailN < 10) return [polishUp(S)(Math.min(1.5, room - 0.1)), 'polish rack']; const b = S.make('bench', null), c = S.make('club chair', null); return k === 1 && S.wide(b) < room - 0.1 ? [b, 'bench'] : S.wide(c) < room - 0.1 ? [c, 'club chair'] : null; }, nailWall = { deep: 0.8, hang: 'prints', what: 'the wall' };
  const manicures = (most) => antiqueFloor((S, area, layout) => {
    const want = most || some(2, area, 5.5); let n = 0; if (/window/.test(layout)) for (const w of [1.15, 1.0]) for (let i = 0; i < 3 && n < want; i++) { if (!placed(S, area, nailTable(S, area, w), [0.6, 0.45], byStreet(S, area))) break; n++; }
    for (const [w, g] of [[1.15, 0.8], [1.05, 0.65], [1.0, 0.5]]) if (n < want) n += spread(S, area, nailTable(S, area, w), g, { max: want - n, turns: /one row|window/.test(layout) ? longways(area) : undefined }); for (const g of [0.4, 0.3]) if (!n && placed(S, area, nailTable(S, area, 1.0), [g], byWall(area))) n = 1; if (!n) return false;
    (S.bays = S.bays || {})[area.id] = [nailBays(S), nailWall]; floorOf2(S, area, most ? [] : [upTo(2, nailTable(S, area, 1.0))]); return n;
  });
  // chairs over their basins side by side along walls, whoever does the work on a stool at the foot of each
  const footRow = (S, area, walls, most, obj = 'pedicure chair', stool = 'technician stool') => {
    const mk = () => fixture(S, obj), sp = mk(), w = S.wide(sp) + 0.2, d = S.deep(sp), st = fixture(S, stool), f = S.L.fp(st), sd = f.mx[1] - f.mn[1]; let n = 0;
    for (const front of [0.7, 0.5, 0.3]) for (const g of walls) { if (n >= most) break; const was = n; for (let k = Math.min(most - n, Math.floor((g.len - 0.08) / w)); k > 0 && n === was; k--) for (const u0 of [(g.a + g.b - k * w) / 2, g.a + 0.04, g.b - k * w - 0.04]) if (n === was && S.attempt(() => {
      const r = S.rect(g, u0, u0 + k * w, 0.03, 0.05 + d + sd); if (!shopFree(S, r) || !S.clear(S.rect(g, u0, u0 + k * w, 0.05 + d + sd, 0.05 + d + sd + front))) return false; const group = `feet ${area.id} ${setNo(S)}`;
      for (let i = 0; i < k; i++) { const u = u0 + (i + 0.5) * w, p = S.onWall(area, g, u, mk(), { role: obj, group, atWindow: true }); if (!p) return false; p.must = true; if (!S.put(area, st, ...S.at(g, u, 0.05 + d - f.mn[1]), g.ang + PI, 0, { role: stool, group, atWindow: true })) return false; S.aim('the ' + obj, ...S.at(g, u, 0.05 + d + sd + Math.min(0.35, front - 0.05)), p, 0.3); }
      S.keep.push(S.rect(g, u0, u0 + k * w, 0.05 + d + sd, 0.05 + d + sd + front)); return passable(S);
    })) n = was + k; }
    return n;
  };
  const cartBy = (S, area, n = 1) => { const ct = single(S, area, () => [fixture(S, 'beauty cart'), 'beauty cart']); for (let i = 0; i < n; i++) if (!placed(S, area, ct, [0.2, 0.05], byWall(area))) break; };
  const pedicures = antiqueFloor((S, area, layout) => {
    const L = longer(S, area), want = some(1, area, 4.5); let n = footRow(S, area, (/two walls/.test(layout) ? sideways(S, area) : L).slice(0, /two/.test(layout) ? 2 : 1), want); if (n < want) n += footRow(S, area, L, want - n); if (!n) return false; cartBy(S, area, 1 + Math.floor(n / 4)); (S.bays = S.bays || {})[area.id] = [nailBays(S), nailWall]; floorOf2(S, area, []); return n;
  });
  const footRoom = antiqueFloor((S, area, layout) => { const L = longer(S, area), n = footRow(S, area, /facing/.test(layout) ? L.slice().reverse() : L, 1 + Math.floor(m2Of(area) / 7)); if (!n) return false; cartBy(S, area); prints1(S, area); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return n; });
  const polishWall = antiqueFloor((S, area, layout) => { void layout; if (!surely(S, area, 'polish rack', polishUp(S), [1.7, 1.3, 1.0, 0.82])) return false; wallsOf(S, area, bays((w) => [polishUp(S)(w), 'polish rack'], 0.82, 1.75), { what: 'the polish' }); floorOf2(S, area, []); return true; });
  const nailDryers = antiqueFloor((S, area, layout) => { const ch = S.make('chair', area), mk = (w) => fixture(S, 'nail dryer table', null, { w }); let n = 0; if (/middle/.test(layout)) for (const g of [0.7, 0.55]) if (!n) n += spread(S, area, satAt(S, area, () => mk(1.4), 'nail dryer table', ch, 'chair', 3, 0, { gap: 0 }), g, { max: 1 }); if (!n) n = satWall(S, area, 'nail dryer table', mk, [1.6, 1.3, 1.02], ch, 'chair', 0.46, some(1, area, 9)); if (!n) for (const g of [0.55, 0.4]) if (!n) n += spread(S, area, satAt(S, area, () => mk(1.02), 'nail dryer table', ch, 'chair', 2, 0, { gap: 0 }), g, { max: 1 }); (S.bays = S.bays || {})[area.id] = [nailBays(S), nailWall]; floorOf2(S, area, []); return n; });
  const waxingRoom = antiqueFloor((S, area, layout) => {
    const mk = () => fixture(S, 'waxing table'); let p = null; if (/middle/.test(layout)) for (const g of [0.6, 0.48]) p = p || midst(S, area, single(S, area, () => [mk(), 'waxing table']), g); for (const f of [0.6, 0.45]) p = p || tryKit(S, area, longer(S, area).reverse(), 'waxing table', mk(), { front: f }); for (const g of [0.4, 0.28]) p = p || midst(S, area, single(S, area, () => [mk(), 'waxing table']), g); if (!p) return false; p.must = true;
    kits(S, area, 'tool sterilizer', (w) => fixture(S, 'tool sterilizer', null, { w }), [1.0, 0.76], [0.55, 0.45]); cartBy(S, area); prints1(S, area); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return true;
  });
  const toolRoom = antiqueFloor((S, area, layout) => { void layout; const mk = (w) => fixture(S, 'tool sterilizer', null, { w }), W = [1.15, 0.95, 0.76], one = () => kits(S, area, 'tool sterilizer', mk, W, [0.75, 0.6, 0.5], true); if (!S.attempt(() => one() && wallSink(S, area)) && !S.attempt(() => wallSink(S, area) && one())) return false; for (let i = 0; i < m2Of(area) / 4; i++) if (!kits(S, area, 'tool sterilizer', mk, W, 0.6)) break; cartBy(S, area); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return true; });

  // ---- massage, a spa ----
  // whoever works here on a stool by the piece p, as near as there is floor
  const nearTo = (p, off = 0) => (x, y) => Math.abs(Math.hypot(x - p.x, y - p.y) - off), bare = (S, area) => { (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); };
  const corner = (area) => (x, y, t, w, d) => Math.min(x - w - area.rect[0], area.rect[2] - x - w) + Math.min(y - d - area.rect[1], area.rect[3] - y - d);
  // (what a room is for is never taken away again as a set nobody gets to: it was put where they do)
  const stays = (p) => { p.must = true; p.set = false; return p; };
  const stoolBy = (S, area, p, off = 0.9, role = 'therapist stool') => { const st = single(S, area, () => [fixture(S, role), role]); const r = placed(S, area, st, [0.1, 0.03], nearTo(p, off), 14) || placed(S, area, st, [0.03], corner(area), 14); if (r) stays(r.p); return r && r.p; };
  // (either way round: what stands in the middle may face the door or have its back to it)
  const turned = (S, set) => { const k = S.rnd() < 0.5 ? PI : 0; return Object.assign({}, set, { put: (x, y, t) => set.put(x, y, t + k) || set.put(x, y, t + PI - k) }); };
  // two of one thing side by side, what lies between them
  const sideBySide = (S, area, mk, role, gap) => { const sp = mk(), w = S.wide(sp), d = S.deep(sp); return { w: 2 * w + gap + 0.02, d: d + 0.02, seats: 2, put: (x, y, t) => S.attempt(() => { const group = `${role} ${area.id} ${setNo(S)}`; let first = null; for (const e of [-1, 1]) { const u = (e * (w + gap)) / 2, p = stood(S, area, mk(), role, x + Math.cos(t) * u, y + Math.sin(t) * u, t, { group }); if (!p) return null; first = first || p; } first.set = true; return first; }) }; };
  const lampBy = (S, area) => placed(S, area, single(S, area, () => [fixture(S, 'room lamp'), 'room lamp']), [0.06, 0.02], corner(area), 5), greenBy = (S, area) => placed(S, area, single(S, area, () => [S.make('potted plant', area), 'potted plant']), [0.06, 0.02], corner(area), 5);
  const hookRail = (S, area, ws = [1.0, 0.75, 0.55]) => kits(S, area, 'robe hooks', (w) => fixture(S, 'robe hooks', null, { w }), ws, [0.4, 0.3]);
  // a bed to be worked on: clear all round it, its head to the wall where the room is small
  const bedIn = (S, area, obj, wall) => { const mk = () => fixture(S, obj), one = () => turned(S, single(S, area, () => [mk(), obj])); let p = null; if (!wall) for (const g of [0.75, 0.62, 0.5]) p = p || midst(S, area, one(), g); for (const f of [0.6, 0.45]) p = p || tryKit(S, area, longer(S, area).reverse(), obj, mk(), { front: f }); for (const g of [0.5, 0.4, 0.3]) p = p || midst(S, area, one(), g); return p; };
  const massageRoom = antiqueFloor((S, area, layout) => { const wall = /from the wall/.test(layout); return S.attempt(() => treat(S, area, wall)) || S.attempt(() => treat(S, area, !wall)); });
  const treat = (S, area, wall) => {
    const m2 = m2Of(area), two = m2 > 14.5; let p = null;
    if (two) for (const g of [0.7, 0.55, 0.42]) p = p || midst(S, area, turned(S, sideBySide(S, area, () => fixture(S, 'massage table'), 'massage table', 0.75)), g);
    p = p || bedIn(S, area, 'massage table', wall); if (!p) return false; const T = S.L.pieces.filter((q) => q.area === area.id && q.role === 'massage table'); T.forEach(stays);
    for (const q of T) if (!stoolBy(S, area, q, 1.1)) return false;
    kits(S, area, 'spa sink', (w) => fixture(S, 'spa sink', null, { w }), [1.0, 0.8, 0.7], [0.6, 0.45]); hookRail(S, area); placed(S, area, single(S, area, () => [fixture(S, 'oil cart'), 'oil cart']), [0.1, 0.03], nearTo(p, 0.9), 10);
    if (m2 > 10.5) kits(S, area, 'towel cabinet', () => S.make('towel cabinet', area), [0], [0.5]); lampBy(S, area); if (S.rnd() < 0.6) greenBy(S, area); prints1(S, area); if (m2 > 12) kits(S, area, 'club chair', () => S.make('club chair', area), [0], 0.5); bare(S, area); return true;
  };
  const facialRoom = antiqueFloor((S, area, layout) => {
    const p = bedIn(S, area, 'facial bed', /from the wall/.test(layout)); if (!p || !stoolBy(S, area, p, 1.05)) return false; stays(p);
    placed(S, area, single(S, area, () => [fixture(S, 'steamer lamp'), 'steamer lamp']), [0.08, 0.03], nearTo(p, 0.95), 10); kits(S, area, 'spa sink', (w) => fixture(S, 'spa sink', null, { w }), [1.0, 0.8, 0.7], [0.6, 0.45]); cartBy(S, area); if (m2Of(area) > 9.5) hookRail(S, area); lampBy(S, area); prints1(S, area); bare(S, area); return true;
  });
  const relaxing = antiqueFloor((S, area, layout) => {
    const want = some(1, area, 5), W = /facing/.test(layout) ? longer(S, area).filter((g) => g.side === longer(S, area)[0].side || g.side === { n: 's', s: 'n', w: 'e', e: 'w' }[longer(S, area)[0].side]) : /round/.test(layout) ? longer(S, area) : longer(S, area).slice(0, 1); let n = 0;
    for (const l of [W, longer(S, area)]) for (const front of [0.7, 0.5]) for (let k = 0; k < 8 && n < want; k++) { const p = tryKit(S, area, l, 'lounger', fixture(S, 'lounger'), { front }); if (!p) break; p.must = !n; n++; const r = placed(S, area, single(S, area, () => [fixture(S, 'tea table'), 'tea table']), [0.04, 0.02], nearTo(p, 0.75), 12); if (r && n === 1) stays(r.p); }
    if (!n) { const p = midst(S, area, turned(S, single(S, area, () => [fixture(S, 'lounger'), 'lounger'])), 0.45); if (!p) return false; stays(p); n = 1; } if (!hasIn(S, area, 'tea table') && !atFloor(S, area, () => [fixture(S, 'tea table'), 'tea table'], [0.4, 0.2, 0.05])) return false;
    lampBy(S, area); greenBy(S, area); if (m2Of(area) > 16) for (let i = 0; i < 2; i++) tryKit(S, area, longer(S, area), 'club chair', S.make('club chair', area), { front: 0.5 }); prints1(S, area, 1.5); bare(S, area); return n;
  });
  const nailStudio = antiqueFloor((S, area, layout) => {
    const feet = footRow(S, area, /side/.test(layout) ? sideways(S, area).concat(longer(S, area)) : longer(S, area), some(1, area, 11)); if (!feet) return false; let n = 0; const want = some(1, area, 11);
    if (/door/.test(layout)) for (let i = 0; i < 2 && n < want; i++) { if (!placed(S, area, nailTable(S, area, 1.05), [0.6, 0.45, 0.32], byStreet(S, area))) break; n++; } for (const [w, g] of [[1.05, 0.7], [1.0, 0.5], [1.0, 0.36]]) if (n < want) n += spread(S, area, nailTable(S, area, w), g, { max: want - n }); if (!n) return false;
    cartBy(S, area); (S.bays = S.bays || {})[area.id] = [nailBays(S), nailWall]; floorOf2(S, area, [upTo(1, nailTable(S, area, 1.0))]); return true;
  });
  const spaChanging = (S, area) => { const ok = changing(S, area); if (ok) { hookRail(S, area); if (m2Of(area) > 9) greenBy(S, area); } return ok; };
  // the heater in a corner by the door, benches on the walls away from it
  const saunaRoom = antiqueFloor((S, area, layout) => {
    const bench = (l, must) => { for (const f of [0.6, 0.45, 0.35]) { const p = kit(S, area, l, 'sauna bench', [2.4, 2.1, 1.8, 1.5, 1.2].map((w) => fixture(S, 'sauna bench', null, { w })), { front: f, must }); if (p) return p; } return null; }, heat = () => kits(S, area, 'sauna stove', () => fixture(S, 'sauna stove'), [0], [0.4, 0.3], true), L = longer(S, area);
    if (!S.attempt(() => bench(L, true) && heat() && passable(S)) && !S.attempt(() => heat() && bench(L, true) && passable(S))) return false; if (/L/.test(layout)) S.attempt(() => !!bench(L, false) && passable(S)); bare(S, area); return true;
  });
  const soaking = antiqueFloor((S, area, layout) => {
    const one = turned(S, single(S, area, () => [fixture(S, 'soaking tub'), 'soaking tub'])); let p = null; if (/corner/.test(layout)) { const r = placed(S, area, one, [0.1, 0.05], corner(area)); p = r && r.p; } for (const g of [0.6, 0.45, 0.3, 0.15]) p = p || midst(S, area, one, g); if (!p) return false; stays(p);
    hookRail(S, area); kits(S, area, 'towel cabinet', () => S.make('towel cabinet', area), [0], [0.5, 0.4]); lampBy(S, area); greenBy(S, area); prints1(S, area); bare(S, area); return true;
  });
  const linens = antiqueFloor((S, area, layout) => {
    const sh = (w) => fixture(S, 'linen shelves', null, { w, h: Math.min(tallH(S), 2.1) }), shelves = () => kits(S, area, 'linen shelves', sh, [1.5, 1.2, 0.9, 0.7], [0.7, 0.55, 0.45], true), warm = () => kits(S, area, 'towel warmer', (w) => fixture(S, 'towel warmer', null, { w }), [1.3, 1.0, 0.8], [0.7, 0.55, 0.45], true); void layout;
    if (!S.attempt(() => shelves() && warm()) && !S.attempt(() => warm() && shelves())) return false; if (m2Of(area) > 5.5) wallSink(S, area); if (m2Of(area) > 6.5) for (const o of ['washer', 'dryer']) kits(S, area, o, () => S.make(o, area), [0], [0.6]);
    (S.bays = S.bays || {})[area.id] = [bays((w) => [sh(w), 'linen shelves'], 0.7, 1.5), {}]; floorOf2(S, area, []); return true;
  });
  // (walls with nothing of their own: creams for sale here and there, a seat under a picture between)
  const creams = (S) => shelf(S, 'skin care shelf', ['beauty'], { max: 1.5 }), calmBays = (S) => (i, room) => { S.calmN = S.calmN || 0; const k = S.calmN++ % 3; if (k === 0 && S.calmN < 8) { const q = creams(S)(i, room); if (q) return q; } const b = S.make('bench', null), c = S.make('club chair', null); return k === 1 && S.wide(b) < room - 0.1 ? [b, 'bench'] : S.wide(c) < room - 0.1 ? [c, 'club chair'] : null; };
  const chairMassage = antiqueFloor((S, area, layout) => {
    const one = single(S, area, () => [fixture(S, 'massage chair'), 'massage chair']), want = some(1, area, 6); let n = 0; const set = /angled/.test(layout) ? turned(S, one) : one;
    for (const g of [0.6, 0.45, 0.3]) if (!n) n += spread(S, area, set, g, { max: want, turns: longways(area) }); if (!n) return false; for (const q of S.L.pieces.filter((v) => v.area === area.id && v.role === 'massage chair')) stoolBy(S, area, q, 0.85);
    (S.bays = S.bays || {})[area.id] = [calmBays(S), nailWall]; floorOf2(S, area, []); return n;
  });
  const footMassage = antiqueFloor((S, area, layout) => { const L = longer(S, area), want = some(1, area, 5), W = /facing/.test(layout) ? L.filter((g) => g.side === L[0].side || g.side === { n: 's', s: 'n', w: 'e', e: 'w' }[L[0].side]) : L.slice(0, 1); let n = footRow(S, area, W, want, 'foot recliner', 'therapist stool'); if (n < want) n += footRow(S, area, L, want - n, 'foot recliner', 'therapist stool'); if (!n) return false; lampBy(S, area); (S.bays = S.bays || {})[area.id] = [calmBays(S), nailWall]; floorOf2(S, area, []); return n; });
  const spaShop = antiqueFloor((S, area, layout) => { const next = creams(S); if (/table/.test(layout)) midst(S, area, single(S, area, giftTable(S, ['beauty'], 1.0)), 0.8); wallsOf(S, area, next); floorOf2(S, area, [upTo(1, single(S, area, giftTable(S, ['beauty'], 0.95)))]); return surely(S, area, 'skin care shelf', (w) => fixture(S, 'skin care shelf', { goods: 'beauty' }, { w, h: tallH(S), d: 0.38 }), [1.4, 1.1, 0.8]); });

  // ---- popcorn ----
  const popUp = (S, obj, lo = 0.78, hi = 1.7) => bays((w) => [fixture(S, obj, null, { w, h: Math.min(tallH(S), 2.1) }), obj], lo, hi), popOf = (S, obj) => (w) => fixture(S, obj, null, { w, h: Math.min(tallH(S), 2.1) }), tinTable = (S, area) => single(S, area, () => [fixture(S, 'tin table'), 'tin table']);
  const popCounter = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'popcorn case', null, { w }), walls = /facing/.test(layout) ? longer(S, area).sort((a, b) => (b.side === 's') - (a.side === 's') || b.len - a.len) : null, o = { obj: 'popcorn case', mk, lo: 0.95, hi: 2.0, lens: lensOf(S, area, 1.0, Math.min(5.2, 2 + (S.W * S.D) / 45)), turn: /corner/.test(layout) ? 1 : 0, walls }, bench = S.rnd() < 0.4;
    const r = (bench && served(S, area, Object.assign({ behind: alongWall(S, area, (w) => S.make('worktable', area, { splash: ['splash'] }, { w, d: 0.61 }), 'worktable', 0.7, 2.0), deep: 0.66 }, o))) || served(S, area, Object.assign({ behind: alongWall(S, area, popOf(S, 'popcorn bags'), 'popcorn bags', 0.72, 1.65), deep: 0.42 }, o));
    if (r && !S.plan.areas.some((a) => a.kind === 'checkout')) tillOn(S, area, 'popcorn case'); wallsOf(S, area, mixBays(popUp(S, 'popcorn bags'), popUp(S, 'tin shelves')), {}); floorOf2(S, area, [upTo(1, tinTable(S, area))]); return r || surely(S, area, 'popcorn case', mk, [1.8, 1.4, 1.0]);
  });
  // a low wall with glass over it along the open sides, the way in by the counter
  const lowWall = (S, area) => {
    const [x0, y0, x1, y1] = area.rect, ct = S.plan.areas.find((a) => a.kind === 'popcorn counter') || { rect: [0, 0, 0, 0] }, c = [(ct.rect[0] + ct.rect[2]) / 2, (ct.rect[1] + ct.rect[3]) / 2], W = S.walls(area, false), open = []; let n = 0;
    for (const [side, ax, base, a, b, s, ang] of [['n', true, y0, x0, x1, 1, 0], ['s', true, y1, x0, x1, -1, PI], ['w', false, x0, y0, y1, 1, -PI / 2], ['e', false, x1, y0, y1, -1, PI / 2]]) {
      if (Math.abs(base - { n: 0, s: S.D, w: 0, e: S.W }[side]) < 0.02) continue; let l = [[a, b]]; for (const g of W.filter((q) => q.side === side)) l = l.flatMap(([p, q]) => (g.b <= p || g.a >= q ? [[p, q]] : [[p, g.a], [g.b, q]])); for (const [p, q] of l) if (q - p > 0.7) open.push({ ax, base, a: p, b: q, s, ang, far: Math.abs(c[ax ? 1 : 0] - base) - (ax ? c[1] < y0 || c[1] > y1 : c[0] < x0 || c[0] > x1) * 9 });
    }
    // (the side its way in is on: the counter's, else the longest)
    const gate = open.slice().sort((p, q) => q.b - q.a - (p.b - p.a))[0];
    for (const o of open) {
      const gap = o === gate ? 0.95 : 0, l = o.b - o.a - gap, near = c[o.ax ? 0 : 1] < (o.a + o.b) / 2; if (l < 0.62) continue;
      for (const lo of near ? [o.a + gap, o.a] : [o.a, o.a + gap]) { const k = Math.ceil((l - 0.04) / 2.38), w = (l - 0.04) / k; if (S.attempt(() => { for (let i = 0; i < k; i++) { const sp = fixture(S, 'half wall', null, { w: w - 0.004 }), u = lo + 0.02 + w * (i + 0.5), v = o.base + o.s * (S.deep(sp) / 2 + 0.012), p = stood(S, area, sp, 'half wall', o.ax ? u : v, o.ax ? v : u, o.ang, { group: 'low wall ' + area.id }); if (!p) return false; p.must = true; } return passable(S); })) { n++; break; } }
    }
    return n;
  };
  const popKitchen = antiqueFloor((S, area, layout) => {
    if (!lowWall(S, area)) { const p = kits(S, area, 'half wall', (w) => fixture(S, 'half wall', null, { w }), [1.2, 0.8], [0.5, 0.4], true); if (!p) return false; }
    const pop = single(S, area, () => [fixture(S, 'corn popper'), 'corn popper']), onWall = () => kits(S, area, 'corn popper', () => fixture(S, 'corn popper'), [0], [0.85, 0.7, 0.55], true), popper = () => { if (/window/.test(layout)) { const r = placed(S, area, pop, [0.55, 0.42], byStreet(S, area)); if (r) { r.p.must = true; return r.p; } } return onWall(); };
    const table = () => { for (const w of [1.7, 1.4, 1.1]) for (const g of [0.75, 0.6, 0.5]) { const r = midst(S, area, single(S, area, () => [fixture(S, 'cooling table', null, { w }), 'cooling table']), g); if (r) { r.must = true; return r; } } return kits(S, area, 'cooling table', (w) => fixture(S, 'cooling table', null, { w }), [1.6, 1.3, 1.08], [0.75, 0.6, 0.45], true); };
    if (!S.attempt(() => popper() && table()) && !S.attempt(() => table() && popper()) && !S.attempt(() => onWall() && table())) return false; const m2 = m2Of(area);
    wallSink(S, area); if (m2 > 9) kits(S, area, 'caramel kettle', (w) => fixture(S, 'caramel kettle', null, { w }), [1.0, 0.85, 0.76], [0.7, 0.55]); if (m2 > 13) onWall(); if (m2 > 11) kits(S, area, 'worktable', (w) => S.make('worktable', area, { splash: ['splash'] }, { w }), [1.5, 1.2, 0.9], 0.65); if (m2 > 20) kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.2, 0.9], 0.6);
    (S.bays = S.bays || {})[area.id] = [popUp(S, 'popcorn bags'), {}]; floorOf2(S, area, m2 > 18 ? [upTo(1, single(S, area, () => [fixture(S, 'cooling table', null, { w: 1.4 }), 'cooling table']))] : []); return true;
  });
  const flavorWall = antiqueFloor((S, area, layout) => { void layout; if (!surely(S, area, 'flavor bins', popOf(S, 'flavor bins'), [1.8, 1.5, 1.2, 0.85])) return false; wallsOf(S, area, popUp(S, 'flavor bins', 0.85, 1.85), { deep: 0.56, what: 'the flavors' }); floorOf2(S, area, [upTo(2, tinTable(S, area))]); return true; });
  const popTins = antiqueFloor((S, area, layout) => { if (/table/.test(layout)) for (const g of [0.85, 0.7]) if (!hasIn(S, area, 'tin table')) midst(S, area, tinTable(S, area), g); if (!surely(S, area, 'tin shelves', popOf(S, 'tin shelves'), [1.6, 1.25, 0.9])) return false; wallsOf(S, area, mixBays(popUp(S, 'tin shelves'), popUp(S, 'popcorn bags')), { what: 'the tins' }); floorOf2(S, area, [upTo(2, tinTable(S, area))]); return true; });
  const seasoning = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'seasoning stand', null, { w }); if (/island/.test(layout)) for (const g of [0.9, 0.75]) if (!hasIn(S, area, 'seasoning stand')) midst(S, area, backs(S, area, () => mk(1.1), 'seasoning stand'), g); if (!surely(S, area, 'seasoning stand', mk, [1.25, 1.0, 0.8])) return false; wallsOf(S, area, mixBays(popUp(S, 'popcorn bags'), popUp(S, 'tin shelves')), {}); floorOf2(S, area, []); return true; });

  // ---- yoga ----
  // are two turned rectangles, [x, y, half width, half depth, angle], nearer than the gap?
  const matsMeet = (A, B, gap) => ![A, B].some((q) => [q[4], q[4] + PI / 2].some((t) => { const c = Math.cos(t), k = Math.sin(t), r = (v) => v[2] * Math.abs(Math.cos(v[4]) * c + Math.sin(v[4]) * k) + v[3] * Math.abs(-Math.sin(v[4]) * c + Math.cos(v[4]) * k); return Math.abs((A[0] - B[0]) * c + (A[1] - B[1]) * k) > r(A) + r(B) + gap; }));
  // shelves of props and what else stands on the walls, then mats on the floor that is left, all to the teacher
  const yogaRoom = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]); (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); const quiet = area.kind === 'quiet studio', [x0, y0, x1, y1] = area.rect, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), at = door ? door.at : [cx, y1], W = S.walls(area), long = x1 - x0 >= y1 - y0, lens = (s) => Math.max(0, ...W.filter((g) => g.side === s).map((g) => g.len));
    const dist = { n: at[1] - y0, s: y1 - at[1], w: at[0] - x0, e: x1 - at[0] }, ends = long ? ['w', 'e'] : ['n', 's'], sides = long ? ['n', 's'] : ['w', 'e'], head = (/side/.test(layout) ? sides : ends).slice().sort((p, q) => dist[q] - dist[p])[0], N = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[head], back = { n: 's', s: 'n', w: 'e', e: 'w' }[head], T0 = [-N[1], N[0]], base = { n: y0, s: y1, w: x0, e: x1 }[head], deep = N[0] ? x1 - x0 : y1 - y0, wide = N[0] ? y1 - y0 : x1 - x0, mid = N[0] ? cy : cx, P = (u, v) => (N[0] ? [base + N[0] * v, mid + T0[1] * u] : [mid + T0[0] * u, base + N[1] * v]);
    // (a mirror wall behind the teacher in some; a low bench with a bowl and candles before it)
    let front = 0; const M = (w) => { const q = fixture(S, 'mirror wall', null, { w, h: Math.min(2.4, S.H - 0.45) }); front = Math.max(front, S.deep(q) + 0.02); return q; }; if (!quiet && S.rnd() < 0.45) for (const g of W.filter((q) => q.side === head)) alongAll(S, area, g, 'mirror wall', M, 0.8, 2.4);
    const props = (w) => fixture(S, 'prop shelves', null, { w }), order = [back, ...(/side/.test(layout) ? ends : sides), head], wl = longer(S, area).sort((p, q) => order.indexOf(p.side) - order.indexOf(q.side)); let sh = null; for (const f of [0.7, 0.55]) sh = sh || kit(S, area, wl, 'prop shelves', [1.8, 1.4, 1.1, 0.85].map(props), { front: f, must: true }); if (!sh) return false; if (!quiet && m2Of(area) > 70) kit(S, area, wl, 'prop shelves', [1.5, 1.1].map(props), { front: 0.7 });
    const lie = (sp, u, v, role, turn = 0, o = {}) => { const [x, y] = P(u, v), w = S.wide(sp) / 2 + 0.06, d = S.deep(sp) / 2 + 0.06, ang = Math.atan2(-N[0], N[1]) + turn, c = Math.abs(Math.cos(ang)), s = Math.abs(Math.sin(ang)), hx = c * w + s * d, hy = s * w + c * d; if (x - hx < x0 + 0.05 || x + hx > x1 - 0.05 || y - hy < y0 + 0.05 || y + hy > y1 - 0.05 || !S.clear([x - hx, y - hy, x + hx, y + hy], null, { in: area.rect }) || (door && Math.hypot(x - at[0], y - at[1]) < 1.35)) return null; const p = S.put(area, sp, x, y, ang, 0, Object.assign({ role, group: 'class ' + area.id, sure: true }, o)); return p; };
    const mt = (i) => fixture(S, 'yoga mat', null, null, 'abcd'[i % 4]), ML = 1.8, MW = 0.66, laid = []; const mat = (sp, u, v, role, turn = 0) => { const q = [...P(u, v), S.wide(sp) / 2, S.deep(sp) / 2, Math.atan2(-N[0], N[1]) + turn]; if (laid.some((o) => matsMeet(o, q, 0.16))) return null; const p = lie(sp, u, v, role, turn); if (p) laid.push(q); return p; }; let n = 0;
    const circle = quiet && /circle/.test(layout), arc = /half circle/.test(layout), bench = fixture(S, 'candle bench', null, { w: 1.2 }), bd = S.deep(bench), set = quiet || S.rnd() < 0.8 ? S.onWall(area, W.filter((g) => g.side === head).sort((p, q) => q.len - p.len)[0] || W[0], ((g) => Math.max(g.a + 0.66, Math.min(g.b - 0.66, N[0] ? cy : cx)))(W.filter((g) => g.side === head).sort((p, q) => q.len - p.len)[0] || W[0]), bench, { role: 'candle bench', off: 0.03 + front }) : null, v0 = front + (set ? bd + 0.12 : 0.1);
    if (circle) { const r = Math.min(wide, deep) / 2 - 1.0, c0 = deep / 2 + v0 / 4, k = Math.max(4, Math.min(12, Math.floor((2 * PI * r) / 1.05))); if (r > 1.05) for (let i = 0; i < k; i++) { const t = (i * 2 * PI) / k; if (mat(mt(i), Math.sin(t) * r, c0 - Math.cos(t) * r, 'yoga mat', t * (N[0] ? 1 : 1))) n++; } }
    if (!circle || n < 3) {
      const tm = mat(fixture(S, "teacher's mat"), 0, v0 + MW / 2 + 0.08, "teacher's mat", PI / 2); if (tm) tm.must = true; const v1 = v0 + MW + 0.55;
      if (arc) { const c0 = v0 + 0.3; for (let r = 2.35; r < deep; r += ML + 0.45) { const k = Math.floor((PI * 0.8 * (r - ML / 2)) / (MW + 0.24)); for (let i = 0; i < k; i++) { const t = ((i + 0.5) / k - 0.5) * PI * 0.8; if (mat(mt(i), Math.sin(t) * r, c0 + Math.cos(t) * r, 'yoga mat', N[0] ? -t : -t)) n++; } } }
      if (!arc || n < 3) { const pu = MW + (m2Of(area) > 60 ? 0.62 : 0.48), nu = Math.max(1, Math.floor((wide - 0.3 + pu - MW) / pu)), pv = ML + 0.4, nv = Math.max(1, Math.floor((deep - v1 - 0.12 + 0.4) / pv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu - (j % 2); i++) { const u = (i - (nu - 1 - (j % 2)) / 2) * pu, v = v1 + ML / 2 + j * pv; if (mat(mt(i + 2 * j), u, v, 'yoga mat')) n++; } }
    }
    if (n < 2) return false; S.L.pieces.filter((p) => p.area === area.id && p.role === 'yoga mat').slice(0, 2).forEach((p) => (p.must = true));
    if (quiet) for (let c = 0; c < 6; c++) { const one = single(S, area, () => [fixture(S, 'meditation cushion', null, null, 'ab'[c % 2]), 'meditation cushion']); if (!placed(S, area, Object.assign({}, one, { put: (x, y, a) => (laid.some((o) => matsMeet(o, [x, y, one.w / 2, one.d / 2, a], 0.08)) ? null : one.put(x, y, a)) }), [0.1], byWall(area))) break; }
    for (let i = 0; i < 1 + m2Of(area) / 60; i++) greenBy(S, area); if (S.rnd() < 0.6) lampBy(S, area); S.aim('the mats', ...P(0, Math.min(deep - 0.4, v0 + MW + 0.5)), null, 0.35); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return true;
  };
  const matShop = antiqueFloor((S, area, layout) => {
    const rk = (w) => fixture(S, 'mat rack', null, { w }), cl = (i, room) => (room > 1.2 ? [S.size(fixture(S, 'yoga clothes rack'), { w: Math.min(1.5, room - 0.08) }), 'yoga clothes rack'] : null); if (/table/.test(layout)) midst(S, area, single(S, area, giftTable(S, ['crafts'], 1.0)), 0.8);
    if (!surely(S, area, 'mat rack', rk, [1.4, 1.1, 0.8])) return false; wallsOf(S, area, mixBays(cl, bays((w) => [rk(w), 'mat rack'], 0.78, 1.45)), { deep: 0.62, what: 'the mats' }); floorOf2(S, area, []); return true;
  });
  const teaCorner = antiqueFloor((S, area, layout) => {
    if (!surely(S, area, 'tea corner counter', (w) => fixture(S, 'tea corner counter', null, { w }), [1.5, 1.2, 0.95])) return false; if (/low table/.test(layout)) { const t = midst(S, area, single(S, area, () => [S.make('low table', area), 'low table']), 0.5); void t; } let n = 0; for (let i = 0; i < some(2, area, 4); i++) { const p = tryKit(S, area, longer(S, area), 'club chair', S.make('club chair', area), { front: 0.5 }); if (p) n++; }
    if (!n) for (const g of [0.4, 0.2]) if (!n && atFloor(S, area, () => [S.make('club chair', area), 'club chair'], [g])) n++; greenBy(S, area); (S.bays = S.bays || {})[area.id] = [studioBays(S), { deep: 0.48 }]; floorOf2(S, area, []); return true;
  });

  // ---- art supplies ----
  const tubeIsle = (S, area, k, w = 1.5) => endOn(S, area, k, () => fixture(S, 'paint tube gondola', null, { w, h: S.islandH = S.islandH || 1.5, d: 0.76 }), 'paint tube gondola'), artUp = (S, obj, lo = 0.92, hi = 1.65) => bays((w) => [fixture(S, obj, null, { w, h: tallH(S) }), obj], lo, hi), artOf = (S, obj) => (w) => fixture(S, obj, null, { w, h: tallH(S) });
  const paintAisles = antiqueFloor((S, area, layout) => {
    const t = longways(area)[0], turns = [/across/.test(layout) ? 1 - t : t]; if (/groups/.test(layout)) spread(S, area, tubeIsle(S, area, 1, 1.5), 1.05, { stag: true }); else for (const k of [4, 3, 2]) for (const g of [1.05, 0.95]) if (!hasIn(S, area, 'paint tube gondola')) spread(S, area, tubeIsle(S, area, k), g, { turns });
    for (const w of [1.5, 1.12]) for (const g of [0.9, 0.75, 0.6, 0.5]) if (!hasIn(S, area, 'paint tube gondola')) spread(S, area, tubeIsle(S, area, 1, w), g); if (!hasIn(S, area, 'paint tube gondola')) return false; wallsOf(S, area, mixBays(tubeBay(S), artBay(S)), { what: 'the paints' }); floorOf2(S, area, [upTo(4, tubeIsle(S, area, 1, 1.5)), upTo(3, tubeIsle(S, area, 1, 1.12))]); return true;
  });
  const artWall = (obj, o = {}) => antiqueFloor((S, area, layout) => { const isle = backs(S, area, () => S.size(fixture(S, obj, null, { w: 1.3 }), { h: 1.4 }), obj); if (/island/.test(layout) && m2Of(area) > 7) S.attempt(() => midst(S, area, isle, 0.85) && surely(S, area, obj, artOf(S, obj), o.ws || [1.6, 1.25, 0.92])); if (!surely(S, area, obj, artOf(S, obj), o.ws || [1.6, 1.25, 0.92])) return false; if (o.table && /table/.test(layout)) for (const g of [0.85, 0.7]) if (!hasIn(S, area, 'gift table')) midst(S, area, single(S, area, giftTable(S, ['crafts'], 1.1)), g); wallsOf(S, area, artUp(S, obj), { what: o.what || 'the shelves' }); floorOf2(S, area, o.table ? [upTo(1, single(S, area, giftTable(S, ['crafts'], 1.0)))] : []); return true; });
  const fineFiles = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'flat files', null, { w }), isle = backs(S, area, () => mk(1.2), 'flat files'); if (/island/.test(layout)) for (const g of [0.9, 0.75]) if (!hasIn(S, area, 'flat files')) midst(S, area, isle, g); if (!surely(S, area, 'flat files', mk, [1.3, 1.0, 0.8])) return false; hangArt(S, area, longer(S, area).filter((g) => S.clear(S.rect(g, g.a + 0.05, g.b - 0.05, 0.03, 0.3))), { small: true }); wallsOf(S, area, artUp(S, 'paper shelves'), { front: 0.7, what: 'the papers' }); floorOf2(S, area, []); return true; });
  const canvasRacks = antiqueFloor((S, area, layout) => { let n = 0; const bin = stock(S, 'canvas bin', { d: 0.64 }, 0.92, 1.4); if (/rows/.test(layout)) n = spread(S, area, canvasBin(S, area), 0.9, { max: some(2, area, 5) }); wallsOf(S, area, bin, { deep: 0.72, what: 'the canvases' }); if (!hasIn(S, area, 'canvas bin')) for (const g of [0.75, 0.6, 0.45]) if (!hasIn(S, area, 'canvas bin')) midst(S, area, canvasBin(S, area), g); void n; floorOf2(S, area, [upTo(2, canvasBin(S, area))]); return hasIn(S, area, 'canvas bin'); });
  const showEasel = (S) => () => { const q = fixture(S, 'display easel', { art: deal(S, 'on easels', ['coast', 'country', 'modern', 'country']) }, { w: 0.72, d: 0.66 }, deal(S, 'easel kinds', ['1', '2', '3'])); return [q, 'display easel']; };
  const easelsOut = antiqueFloor((S, area, layout) => { const one = single(S, area, showEasel(S)), want = some(2, area, 3.4); let n = 0; for (let i = 0; i < want; i++) { if (!placed(S, area, one, [0.55, 0.4], /window/.test(layout) ? byStreet(S, area) : (x, y) => Math.hypot(x - (area.rect[0] + area.rect[2]) / 2, y - (area.rect[1] + area.rect[3]) / 2))) break; n++; } if (!n && atFloor(S, area, showEasel(S), [0.5, 0.35])) n = 1; wallsOf(S, area, bays((w) => [fixture(S, 'canvas bin', null, { w, d: 0.64 }), 'canvas bin'], 0.92, 1.4), { deep: 0.72 }); floorOf2(S, area, []); return n; });

  // ---- cell phones, physical therapy, a black box theater, comics ----
  const fitOf = (S, obj, dims) => (w) => fixture(S, obj, null, Object.assign({ w, h: tallH(S) }, dims)), fitUp = (S, obj, lo, hi, dims) => bays((w) => [fitOf(S, obj, dims)(w), obj], lo, hi), oneOf = (S, area, obj, dims, over) => single(S, area, () => [fixture(S, obj, over || null, dims), obj]);
  // shelves of one kind along an area's walls; o.floor: [obj, dims, most, layout it goes with] on the floor before them
  const fitWall = (obj, lo, hi, o = {}) => antiqueFloor((S, area, layout) => {
    const ws = [hi, (hi + lo) / 2, lo + 0.02].map((w) => +w.toFixed(2)), f = o.floor, mid = f && (!f[3] || f[3].test(layout)); if (mid && m2Of(area) > (f[4] || 5)) S.attempt(() => midst(S, area, oneOf(S, area, f[0], f[1]), 0.85) && surely(S, area, obj, fitOf(S, obj, o.dims), ws));
    if (!surely(S, area, obj, fitOf(S, obj, o.dims), ws)) return false; wallsOf(S, area, fitUp(S, obj, lo, hi, o.dims), { what: o.what || 'the shelves', deep: o.deep || 0.5 }); floorOf2(S, area, f ? [upTo(f[2] || 2, oneOf(S, area, f[0], f[1]))] : []); return true;
  });
  // things hung on an area's walls at a height, `most` of them
  const hungOnQ = (S, area, obj, ws, z, most, over) => { let n = 0; for (const g of longer(S, area)) { let last = -9; for (const w of ws) for (const u of [(g.a + g.b) / 2, ...range(g.a + w / 2 + 0.08, g.b - w / 2 - 0.08, 0.3)]) { if (n >= most || w > g.len - 0.1 || Math.abs(u - last) < w + 0.4) continue; const sp = fixture(S, obj, over ? over(n) : null, { w }), p = S.onWall(area, g, u, sp, { role: obj, z: Math.min(z, S.H - 0.1 - S.L.fp(sp).mx[2]), off: 0.004, hung: true, free: true }); if (p) { p.must = true; n++; last = u; } } } return n; };
  const begun = (S, area) => { area.layout = V.layoutsOf(S, area)[0]; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); return area.layout; }, plainWalls = (S, area) => ((S.bays = S.bays || {})[area.id] = [() => null, {}]);

  // (desks on a wall, a chair drawn up to each: whoever sits there is who gets to it)
  const seatedWall = (S, area, obj, mk, ws, st, role, pitch, most) => {
    const c = S.L.fp(st), out = c.mx[1] - c.mn[1]; let n = 0;
    for (const f of [out + 0.5, out + 0.3, out + 0.12]) for (const w of ws) for (let i = 0; i < 3; i++) if (n < most) S.attempt(() => {
      const p = kit(S, area, longer(S, area), obj, mk(w), { front: f }); if (!p) return false; const t = S.plan.targets[S.plan.targets.length - 1], W = S.wide(p.spec), d = S.deep(p.spec), v = [Math.sin(p.a), -Math.cos(p.a)], k = Math.max(1, Math.floor(W / pitch)), q = d / 2 + 0.02 - c.mn[1]; p.group = p.group || `sat ${area.id} ${setNo(S)}`; t.r = 0.9; t.group = p.group;
      for (let j = 0; j < k; j++) { const e = ((j - (k - 1) / 2) * W) / k; if (!S.put(area, st, p.x + v[0] * q + Math.cos(p.a) * e, p.y + v[1] * q + Math.sin(p.a) * e, p.a + PI, 0, { role, group: p.group, atWindow: true })) return false; } if (!passable(S)) return false; p.must = true; n++; return true;
    });
    return n;
  };
  // phones to pick up on tables out on the floor, cases and chargers on the walls round them
  const kept = (p) => { p.must = true; p.set = false; return p; };
  const caseBay = (S) => fitUp(S, 'phone case wall', 0.82, 1.7, { d: 0.36 }), demoTable = (S, area, w) => oneOf(S, area, 'phone demo table', { w });
  const phonesOut = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area); let n = 0; if (/one long/.test(layout)) for (const [k, w] of [[3, 2.1], [2, 2.2], [2, 1.7]]) if (!n) n = spread(S, area, endOn(S, area, k, () => fixture(S, 'phone demo table', null, { w }), 'phone demo table'), 1.0, { max: 1 + Math.floor(m2 / 38), turns: longways(area) });
    for (const [w, g] of [[2.2, 1.2], [1.8, 1.05], [1.8, 0.9], [1.4, 0.8], [1.3, 0.65]]) if (n < some(1, area, 16)) n += spread(S, area, demoTable(S, area, w), g, { stag: /stag/.test(layout), max: some(1, area, 9) - n }); for (const g of [0.55, 0.45]) if (!n && atFloor(S, area, () => [fixture(S, 'phone demo table', null, { w: 1.3 }), 'phone demo table'], [g])) n = 1; if (!n) return false;
    if (m2 > 14) for (let i = 0; i < some(1, area, 30); i++) if (!placed(S, area, oneOf(S, area, 'phone pedestal', {}), [0.8, 0.65], byWall(area))) break; wallsOf(S, area, caseBay(S), { what: 'the cases' }); floorOf2(S, area, [upTo(3, demoTable(S, area, 1.5)), upTo(2, oneOf(S, area, 'phone pedestal', {}))]); return n;
  });
  const signUps = antiqueFloor((S, area, layout) => {
    const set = (w) => across2(S, area, () => fixture(S, 'sign-up desk', null, { w }), 'sign-up desk', S.make('client chair', area), 'client chair', S.make('desk chair', area), 'desk chair'), want = some(1, area, 7); let n = 0;
    if (/walls/.test(layout)) for (const w of [1.5, 1.28]) for (let i = 0; i < want && n < want; i++) { if (!placed(S, area, set(w), [0.6, 0.45], byWall(area))) break; n++; }
    const t = longways(area)[0]; for (const [w, g] of [[1.5, 0.8], [1.28, 0.65], [1.28, 0.5], [1.26, 0.35]]) if (n < want) n += spread(S, area, set(w), g, { max: want - n, turns: /row/.test(layout) ? [t] : /across/.test(layout) ? [1 - t, t] : undefined }); wallsOf(S, area, caseBay(S), { front: 0.65 }); floorOf2(S, area, []); return n;
  });
  const tabletsOut = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'tablet and watch table', null, { w }), wall = () => { for (const f of [0.8, 0.65]) for (const w of [1.8, 1.5, 1.22]) if (!hasIn(S, area, 'tablet and watch table')) onWallKit(S, area, 'tablet and watch table', mk(w), { front: f, must: true }); }; if (/wall/.test(layout)) wall(); for (const g of [0.95, 0.75, 0.6]) for (const w of [1.8, 1.4, 1.22]) if (!hasIn(S, area, 'tablet and watch table')) midst(S, area, oneOf(S, area, 'tablet and watch table', { w }), g); wall(); wallsOf(S, area, caseBay(S), { front: 0.65 }); floorOf2(S, area, [upTo(1, oneOf(S, area, 'tablet and watch table', { w: 1.3 }))]); return hasIn(S, area, 'tablet and watch table'); });
  const netHome = antiqueFloor((S, area, layout) => {
    if (!surely(S, area, 'home internet display', fitOf(S, 'home internet display', { d: 0.38 }), [1.8, 1.4, 1.12])) return false; if (/sofa/.test(layout)) { const ch = single(S, area, () => [S.make('club chair', area), 'club chair']); for (let i = 0; i < some(1, area, 6); i++) if (!placed(S, area, ch, [0.45, 0.3], byWall(area))) break; } wallsOf(S, area, mixBays(caseBay(S), fitUp(S, 'home internet display', 1.12, 1.85, { d: 0.38 })), { front: 0.65 }); floorOf2(S, area, []); return true;
  });
  const phoneFix = (S, area) => { begun(S, area); const mk = (w) => fixture(S, 'phone repair counter', null, { w }); return !!served(S, area, { obj: 'phone repair counter', mk, lo: 1.32, hi: 2.15, lens: lensOf(S, area, 1.32, 3.2), behind: alongWall(S, area, fitOf(S, 'phone case wall', { d: 0.34 }), 'phone case wall', 0.82, 1.7), deep: 0.37 }); };
  const phoneBenches = (S, area) => { const layout = begun(S, area), ch = S.make('desk chair', area); const n = seatedWall(S, area, 'phone repair bench', (w) => fixture(S, 'phone repair bench', null, { w }), [1.75, 1.45, 1.12], ch, 'desk chair', 1.1, /two/.test(layout) ? some(2, area, 9) : some(1, area, 9)); if (n) kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.2, 0.9], 0.6); return n; };

  // a gym to get well in: the bars and the padded tables out on its floor, machines looking out of a window or at a
  // wall, what is reached for on the walls, a reformer or two
  const aside = (S, area, items, gap) => { const l = items.map((mk) => mk()), ws = l.map(([sp]) => S.wide(sp)), W = ws.reduce((a, b) => a + b, 0) + gap * (l.length - 1), D = Math.max(...l.map(([sp]) => S.deep(sp))); return { w: W + 0.02, d: D + 0.02, seats: l.length, put: (x, y, t) => S.attempt(() => { const g = { group: `row ${area.id} ${setNo(S)}` }; let u = -W / 2, first = null; for (const [i, [sp, role]] of l.entries()) { const v = (D - S.deep(sp)) / 2, c = u + ws[i] / 2; u += ws[i] + gap; const p = stood(S, area, sp, role, x + Math.cos(t) * c - Math.sin(t) * v, y + Math.sin(t) * c + Math.cos(t) * v, t, g); if (!p) return null; first = first || p; } first.set = true; return first; }) }; };
  const gymBays = (S) => { const l = [['balance tools', 1.12, 1.65], ['exercise ball rack', 1.22, 1.85], ['stretch band rail', 0.82, 1.45], ['brace shelves', 0.92, 1.75]]; return (i, room) => { S.gymN = S.gymN || 0; if (S.gymN > 3 + (S.W * S.D) / 70) return null; for (let k = 0; k < 4; k++) { const [o, lo, hi] = l[(S.gymN + k) % 4], q = bays((w) => [fixture(S, o, null, { w }), o], lo, hi)(i, room); if (q && (o !== 'exercise ball rack' || room > 2)) { S.gymN += k + 1; return q; } } return null; }; };
  const therapyGym = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), one = (o, dims) => oneOf(S, area, o, dims), mk = (o) => () => [fixture(S, o), o], K = Math.min(5, some(1, area, 40)), B = Math.min(4, some(1, area, 48)), bars = [3.3, 2.9, 2.45], c0 = (o) => S.L.pieces.filter((p) => p.area === area.id && p.role === o).length;
    const W0 = S.walls(area, false), front = (g) => S.plan.windows.some((w) => w.wall === { n: 'front', s: 'back', w: 'left', e: 'right' }[g.side] && g.outer && Math.min(w.b, g.b) - Math.max(w.a, g.a) > 0.8), wl = /windows/.test(layout) ? W0.sort((a, b) => front(b) - front(a) || b.len - a.len) : longer(S, area), glass = /windows/.test(layout);
    const machine = (o, fr, gap = 0.3) => { const sp = fixture(S, o), w = S.wide(sp); for (const g of wl) for (const u of range(g.a + w / 2 + 0.05, g.b - w / 2 - 0.05, 0.12)) { if (S.L.pieces.some((q) => q.area === area.id && (q.role === 'treadmill' || q.role === 'exercise bike') && over(q.rect, S.rect(g, u - w / 2 - gap, u + w / 2 + gap, 0, 1)))) continue; const p = S.attempt(() => { const q = S.onWall(area, g, u, sp, { role: o, off: glass ? 0.25 : 0.12, atWindow: true, group: 'machines ' + area.id }); if (!q || !S.clear(S.rect(g, u - w / 2, u + w / 2, S.deep(sp) + 0.3, S.deep(sp) + 0.3 + fr), null, { ways: false })) return false; S.aim('the ' + o, ...S.at(g, u, S.deep(sp) + 0.6), q, 0.3); return passable(S) && q; }); if (p) return p; } return null; };
    const steps = { bars: (g) => { for (const w of bars) { const s = one('parallel bars', { w }), p = /middle/.test(layout) && /bars/.test(layout) ? midst(S, area, s, g) : placed(S, area, s, [g], byWall(area)); if (p) { S.L.pieces.filter((q) => q.role === 'parallel bars').forEach((q) => (q.must = true)); return true; } } return false; }, mat: (g) => { for (const w of [2.1, 1.92]) { const p = placed(S, area, one('therapy mat table', { w, d: w > 2 ? 1.4 : 1.22 }), [g], byWall(area)); if (p) { p.p.must = true; return true; } } return false; }, run: (g) => { if (/down the middle/.test(layout)) for (const l of [[...Array(K).fill('treadmill'), ...Array(B).fill('exercise bike')], ['treadmill', 'treadmill', 'exercise bike'], ['treadmill', 'exercise bike']]) if (midst(S, area, aside(S, area, l.map(mk), 0.42), g + 0.1)) return true; let ok = true; for (const o of ['treadmill', 'exercise bike']) { const p = machine(o, Math.min(0.5, g)); if (p) p.must = true; else ok = false; } return ok; } };
    let done = false; for (const g of [0.85, 0.7, 0.55, 0.45]) for (const l of [['run', 'bars', 'mat'], ['bars', 'run', 'mat'], ['mat', 'bars', 'run']]) if (!done) done = S.attempt(() => l.every((k) => steps[k](g))); if (!done) return false;
    // (more machines beside the first, the floor's own things, then what stands on walls)
    if (!/down the middle/.test(layout)) { while (c0('treadmill') < K && machine('treadmill', 0.5)); while (c0('exercise bike') < B && machine('exercise bike', 0.5)); }
    const lots = [['pilates reformer', {}, m2 > 34 ? Math.min(3, 1 + Math.floor(m2 / 75)) : 0, 0.8], ['practice stairs', {}, m2 > 36 ? 1 : 0, 0.9], ['therapy mat table', { w: 2.0, d: 1.3 }, Math.min(4, Math.floor(m2 / 34)), 1]]; for (const [o, dims, k, odds] of lots) if (S.rnd() < odds) for (let i = 0; i < k; i++) if (!placed(S, area, one(o, dims), [0.8, 0.65], byWall(area), 60)) break;
    const L = longer(S, area); if (m2 > 30) kits(S, area, 'cable machine', (w) => fixture(S, 'cable machine', null, { w }), [1.1, 0.96], [0.9, 0.7]); if (m2 > 44) kits(S, area, 'dumbbell rack', (w) => S.size(fixture(S, 'dumbbell rack'), { w }), [1.5, 1.2, 0.95], 0.75);
    if (S.rnd() < 0.6) for (const g of L.slice(0, 2)) if (g.len > 2.2 && S.attempt(() => { let k = 0; const c = (g.a + g.b) / 2; for (const e of [-0.6, 0.6]) if (S.onWall(area, g, c + e, fixture(S, 'mirror wall', null, { w: 1.18, h: Math.min(2.1, S.H - 0.5) }), { role: 'mirror wall' })) k++; return k === 2; })) break;
    wallsOf(S, area, gymBays(S), { deep: 0.75, front: 0.7, what: 'the wall' }); floorOf2(S, area, [upTo(2, one('therapy mat table', { w: 2.0, d: 1.3 }))]); return true;
  });
  // a table's head to the wall, a stool by its side; curtains to draw between them
  const treatBay = (S, area, g, u, side, curtain) => S.attempt(() => {
    const t = fixture(S, 'treatment table'), st = fixture(S, 'therapist stool'), group = `bay ${area.id} ${setNo(S)}`, w = S.wide(t), d = S.deep(t), p = S.onWall(area, g, u, t, { role: 'treatment table', off: 0.08, group, atWindow: true }); if (!p) return false; p.set = true;
    if (!S.put(area, st, ...S.at(g, u + side * (w / 2 + S.wide(st) / 2 + 0.12), 0.95), g.ang, 0, { role: 'therapist stool', group, atWindow: true })) return false; if (!S.clear(S.rect(g, u - w / 2 - 0.1, u + w / 2 + 0.1, d + 0.1, d + 0.75))) return false; S.aim('the treatment table', ...S.at(g, u, d + 0.45), p, 0.35);
    if (curtain) for (const e of curtain) { const L = d + 0.15, sp = fixture(S, 'curtain track', null, { w: L, h: S.H - 0.03 }), h = S.L.fp(sp).mx[2]; S.put(area, sp, ...S.at(g, u + e, S.wide(sp) / 2 + 0.02), Math.atan2(-g.n[1], -g.n[0]), S.H - h, { role: 'curtain track', group, ceil: true, atWindow: true }); } return passable(S) && p;
  });
  const treatTables = antiqueFloor((S, area, layout) => {
    const W = S.walls(area, false).filter((g) => (g.ax ? area.rect[3] - area.rect[1] : area.rect[2] - area.rect[0]) > 2.6).sort((a, b) => b.len - a.len), use = /two walls/.test(layout) ? W.slice(0, 2) : W.slice(0, 1), cur = /curtain/.test(layout), pitch = S.region === 'jp' ? 1.75 : 2.05; let n = 0;
    const row = (g, side) => { const k = Math.max(1, Math.floor((g.len - 0.1) / pitch)), c = g.len / k; for (let i = 0; i < k; i++) { const u = g.a + c * (i + 0.5); if (treatBay(S, area, g, u - side * 0.22, side, cur && k > 1 ? (i < k - 1 ? [c / 2 + side * 0.22] : []) : null)) n++; } };
    const want = Math.floor(m2Of(area) / 8.5); for (const g of use) row(g, 1); for (const g of W.filter((q) => !use.includes(q))) if (n < want) row(g, -1);
    if (n < want) n += spread(S, area, aside(S, area, [() => [fixture(S, 'treatment table'), 'treatment table'], () => [fixture(S, 'therapist stool'), 'therapist stool']], 0.14), 0.8, { max: want - n }); for (const g of W) for (const s of [1, -1]) for (const e of [0.5, 0.35, 0.65]) if (!n && treatBay(S, area, g, g.a + g.len * e, s)) n++;
    if (!n) for (const g of [0.6, 0.45, 0.3]) if (!n && atFloor(S, area, () => [fixture(S, 'treatment table'), 'treatment table'], [g])) n = placed(S, area, oneOf(S, area, 'therapist stool', {}), [0.08, 0.02], byWall(area)) ? 1 : 0; if (!n) return false;
    S.L.pieces.filter((p) => p.area === area.id && /treatment table|therapist stool/.test(p.role)).slice(0, 2).forEach((p) => (p.must = true)); hungOnQ(S, area, 'anatomy chart', [0.6], 1.2, some(1, area, 24)); (S.bays = S.bays || {})[area.id] = [gymBays(S), { deep: 0.75, front: 0.6 }]; floorOf2(S, area, []); return n;
  });
  const examRoom = (S, area) => {
    const layout = begun(S, area), W = longer(S, area), tab = () => { const t = fixture(S, 'treatment table'); if (/middle/.test(layout)) for (const g of [0.75, 0.6]) { const p = midst(S, area, single(S, area, () => [t, 'treatment table']), g); if (p) return kept(p); } for (const g of W) for (const e of [0.5, 0.3, 0.7, 0.2, 0.8]) for (const f of [0.6, 0.45]) { const p = S.attempt(() => { const q = S.onWall(area, g, g.a + g.len * e, t, { role: 'treatment table', off: 0.08 }); return q && S.clear(S.rect(g, g.a + g.len * e - 0.3, g.a + g.len * e + 0.3, S.deep(t) + 0.1, S.deep(t) + 0.1 + f)) && passable(S) && q; }); if (p) return kept(p); } const p = placed(S, area, single(S, area, () => [t, 'treatment table']), [0.5, 0.3, 0.1], byWall(area)); return p && kept(p.p); };
    const stool = () => { const t = S.L.pieces.find((p) => p.area === area.id && p.role === 'treatment table'), q = placed(S, area, oneOf(S, area, 'therapist stool', {}), [0.12, 0.03], (x, y) => Math.abs(Math.hypot(x - t.x, y - t.y) - 0.8)); return q && kept(q.p); }, chair = () => { for (const f of [0.5, 0.35]) { const p = tryKit(S, area, W, 'client chair', S.make('client chair', area), { front: f, must: true }); if (p) return true; } return false; };
    if (!S.attempt(() => tab() && chair() && stool()) && !S.attempt(() => chair() && tab() && stool())) return false; hungOnQ(S, area, 'anatomy chart', [0.6], 1.2, 1); if (m2Of(area) > 8.6) wallSink(S, area); if (S.rnd() < 0.35) placed(S, area, single(S, area, () => [fixture(S, 'model skeleton'), 'model skeleton']), [0.1, 0.03], corner(area), 8); plainWalls(S, area); return true;
  };
  const handTherapy = antiqueFloor((S, area, layout) => { const set = (w) => across2(S, area, () => fixture(S, 'hand therapy table', null, { w }), 'hand therapy table', S.make('client chair', area), 'client chair', S.make('client chair', area), 'client chair'); let n = 0; for (const [w, g] of [[1.45, 0.75], [1.22, 0.6], [1.22, 0.45], [1.22, 0.3]]) if (!n) n = spread(S, area, set(w), g, { max: some(1, area, 11) }); if (!n) return false; if (/shelves/.test(layout)) kits(S, area, 'hand therapy shelf', fitOf(S, 'hand therapy shelf', { d: 0.36 }), [1.5, 1.1, 0.82], [0.65, 0.5]); wallsOf(S, area, fitUp(S, 'hand therapy shelf', 0.82, 1.55, { d: 0.36 }), { front: 0.6 }); floorOf2(S, area, []); return n; });
  const packCorner = antiqueFloor((S, area, layout) => { void layout; if (!S.attempt(() => surely(S, area, 'hot pack heater', () => fixture(S, 'hot pack heater'), [0.7]) && surely(S, area, 'cold pack freezer', () => fixture(S, 'cold pack freezer'), [0.7]))) return false; wallSink(S, area); kits(S, area, 'towel cabinet', (w) => S.size(fixture(S, 'towel cabinet'), { w }), [1.0, 0.8, 0.6], 0.6); (S.bays = S.bays || {})[area.id] = [gymBays(S), { deep: 0.6 }]; floorOf2(S, area, []); return true; });
  const chartDesks = antiqueFloor((S, area, layout) => { const ch = S.make('desk chair', area), mk = (w) => fixture(S, 'charting desk', null, { w }), most = some(1, area, 5); let n = 0; if (/island/.test(layout)) for (const g of [0.7, 0.55]) if (!n) n = spread(S, area, satAt(S, area, () => mk(1.4), 'charting desk', ch, 'desk chair', 1, 0, { gap: -0.1 }), g, { max: most }); if (!n) n = seatedWall(S, area, 'charting desk', mk, [1.55, 1.3, 1.12], ch, 'desk chair', 1.6, most); if (n && n < most) n += spread(S, area, satAt(S, area, () => mk(1.4), 'charting desk', ch, 'desk chair', 1, 0, { gap: -0.1 }), 0.8, { max: most - n }); for (const g of [0.5, 0.35]) if (!n) n = spread(S, area, satAt(S, area, () => mk(1.12), 'charting desk', ch, 'desk chair', 1, 0, { gap: -0.1 }), g, { max: 1 }); if (!n) return false; kits(S, area, 'filing cabinet', () => S.make('filing cabinet', area), [1], 0.6); (S.bays = S.bays || {})[area.id] = [gymBays(S), { deep: 0.6, front: 0.65 }]; floorOf2(S, area, []); return n; });
  const kidsTherapy = antiqueFloor((S, area, layout) => {
    const climb = () => { const md = 1.12; for (const w of [2.1, 1.7, 1.25]) for (const f of [0.55, 0.4]) for (const g of longer(S, area)) for (const u of [(g.a + g.b) / 2, ...range(g.a + w / 2 + 0.04, g.b - w / 2 - 0.04, 0.25)]) { if (w > g.len - 0.06) continue; const p = S.attempt(() => { const group = `climb ${area.id}`, sp = fixture(S, 'little climbing wall', null, { w }), q = S.onWall(area, g, u, sp, { role: 'little climbing wall', group }); if (!q) return false; q.must = true; const mt = fixture(S, 'crash mat', null, { w: Math.max(1.42, Math.min(1.9, w)), d: md }), v = S.deep(sp) + 0.05, on = S.wide(mt) <= g.len && S.put(area, mt, ...S.at(g, u, v + S.deep(mt) / 2), g.ang, 0, { role: 'crash mat', group }), far = v + (on ? S.deep(mt) : 0.3); if (!S.clear(S.rect(g, u - 0.4, u + 0.4, far, far + f))) return false; S.aim('the climbing wall', ...S.at(g, u, far + 0.35), q, 0.3); return passable(S) && q; }); if (p) return p; } return null; };
    const swing = () => { const s = oneOf(S, area, 'therapy swing', { w: 1.75, d: 1.32 }); for (const g of [0.8, 0.65, 0.5, 0.35]) { const p = /corner/.test(layout) ? (placed(S, area, s, [g], byWall(area)) || {}).p : midst(S, area, s, g); if (p) return (p.must = true); } return false; };
    if (!S.attempt(() => climb() && swing()) && !S.attempt(() => swing() && climb())) return false; (S.bays = S.bays || {})[area.id] = [gymBays(S), { deep: 0.75, front: 0.65 }]; floorOf2(S, area, []); return true;
  });
  const poolRoom = (S, area) => { const layout = begun(S, area); let p = null; for (const w of [2.9, 2.6, 2.42]) for (const g of [0.8, 0.65, 0.5]) if (!p) { const s = oneOf(S, area, 'therapy pool', { w, d: w > 2.8 ? 2.0 : 1.72 }); p = /middle/.test(layout) ? midst(S, area, s, g) : (placed(S, area, s, [g, 0.02], byWall(area)) || {}).p; } if (!p) return false; p.must = true; kits(S, area, 'shower stall', () => S.make('shower stall', area), [1], [0.7, 0.55]); kits(S, area, 'bench', () => S.make('bench', area), [1], 0.5); plainWalls(S, area); return true; };

  // the lobby of a little theater: benches under pictures of its shows
  // (no wall left to stand before, the way to the bar along it: the counter out on the floor)
  const boxOffice = (S, area) => { if (!ticketDesk(S, area)) { const p = atFloor(S, area, () => [fixture(S, 'ticket counter', null, { w: 1.5 }), 'ticket counter'], [0.9, 0.75, 0.6]); if (!p) return false; kept(p); } tryKit(S, area, longer(S, area), 'brochure stand', S.make('brochure stand', area), { front: 0.5 }); return true; };
  const theaterLobby = antiqueFloor((S, area, layout) => {
    const bench = (w) => S.size(S.make('lobby bench', area), { w }); if (!hungOnQ(S, area, 'show photo wall', [2.4, 1.8, 1.3, 1.02], 1.15, some(1, area, 16))) return false;
    let ok = false; for (const f of [0.7, 0.55, 0.4]) for (const w of [1.6, 1.3, 1.0]) if (!ok) ok = !!tryKit(S, area, longer(S, area), 'lobby bench', bench(w), { front: f, must: true }); for (const g of [0.6, 0.4]) if (!ok) ok = !!atFloor(S, area, () => [bench(1.2), 'lobby bench'], [g]); if (!ok) return false;
    if (/sofas/.test(layout) && m2Of(area) > 9) sofaSet(S, area); if (/stand/.test(layout) || m2Of(area) > 22) { const t = single(S, area, () => [S.make('high table', area), 'high table']); spread(S, area, t, 1.0, { max: some(1, area, 11), stag: true }); }
    (S.bays = S.bays || {})[area.id] = [studioBays(S), { deep: 0.5, front: 0.7 }]; floorOf2(S, area, []); return true;
  });
  const lobbyBar = (S, area) => { begun(S, area); const mk = (w) => fixture(S, 'concession bar', null, { w }), r = served(S, area, { obj: 'concession bar', mk, lo: 1.42, hi: 2.55, lens: lensOf(S, area, 1.42, 4.2) }); if (!r) return false; const u = (r.u0 + r.u1) / 2, sp = fixture(S, 'show photo wall', null, { w: Math.max(1.02, Math.min(2.2, r.u1 - r.u0 - 0.3)) }); S.onWall(area, r.g, u, sp, { role: 'show photo wall', z: 1.3, off: 0.004, hung: true, free: true }); plainWalls(S, area); return true; };
  // the black box: a floor to act on, seats on steps along one wall or more, black curtains, a grid of lamps over all of it
  const blackBox = (S, area) => {
    const layout = begun(S, area), [x0, y0, x1, y1] = area.rect, RD = 0.96, RISE = 0.2, chair = fixture(S, 'theater chair'), cw = S.wide(chair) + 0.05, cd = S.deep(chair), inner = S.plan.doors.filter((d) => d.wall === 'inner' && (roomBeyond(S, d) === area.room || d.from === area.id || roomPast(S, d) === area.room)), into = (d) => { const q = S.plan.areas.find((a) => a.kind === 'backstage'); return q && d.at[0] > q.rect[0] - 0.35 && d.at[0] < q.rect[2] + 0.35 && d.at[1] > q.rect[1] - 0.35 && d.at[1] < q.rect[3] + 0.35; }, wings = inner.find(into), way = inner.find((d) => d !== wings) || inner[0], from = (d, s) => (d ? { n: d.at[1] - y0, s: y1 - d.at[1], w: d.at[0] - x0, e: x1 - d.at[0] }[s] : 0);
    const most = Math.max(1, Math.min(6, 1 + Math.floor((S.H - 0.55 - 1.85) / RISE))), OPP = { n: 's', s: 'n', w: 'e', e: 'w' }, SIDE = { n: ['w', 'e'], s: ['w', 'e'], w: ['n', 's'], e: ['n', 's'] }, deepOf = (s) => (s === 'n' || s === 's' ? y1 - y0 : x1 - x0), wideOf = (s) => deepOf(SIDE[s][0]);
    // (the longest clear run along a wall, so deep: doors and the floor before them left out)
    const runOn = (s, deep) => { const hits = S.walls(area, false).filter((g) => g.side === s); if (!hits.length) return null; const g0 = hits[0], lo = g0.ax ? x0 : y0, hi = g0.ax ? x1 : y1; let best = null, a = null; const g = Object.assign({}, g0, { a: lo, b: hi }); for (const u of [...range(lo + 0.03, hi - 0.13, 0.1), 1e9]) { const ok = u < 1e8 && S.clear(S.rect(g, u, u + 0.1, 0.03, deep), null, { ways: true, in: area.rect }); if (ok && a == null) a = u; if (!ok && a != null) { const b = Math.min(hi - 0.03, u < 1e8 ? u : hi - 0.03); if (!best || b - a > best.b - best.a) best = { g, a, b }; a = null; } } return best; };
    // rows of seats up from the floor, their backs to the wall; trim: floor left at either end to get by; booth: the desk at the top
    const bank = (s, rows, trim, booth) => {
      const r = runOn(s, rows * RD + 0.06 + 0.5); if (!r) return 0; const a = r.a + trim[0], b = r.b - trim[1], g = r.g, w = b - a; if (w < 1.3) return 0; const group = 'house ' + area.id; const flat = Math.max(0, rows - most); let n = 0; const bw = booth && !hasIn(S, area, 'control desk') && rows > 2 && w > 4.4 ? 2.2 : 0;
      for (let j = 0; j < rows; j++) {
        const v0 = 0.04 + (rows - 1 - j) * RD, h = j <= flat ? (rows === 1 ? 0.15 : 0) : (j - flat) * RISE, B1 = bw && j >= rows - 2 ? b - bw : b, W = B1 - a, k = Math.max(1, Math.ceil((W - 0.001) / 4.2)), z = [];
        if (h > 0) for (let i = 0; i < k; i++) { const p = S.put(area, fixture(S, 'seating riser', null, { w: W / k - 0.004, d: RD, h }), ...S.at(g, a + (W * (i + 0.5)) / k, v0 + RD / 2), g.ang, 0, { role: 'seating riser', group, atWindow: true }); if (!p) return 0; p.must = true; z.push(p); }
        // (steps up between the seats: at one end, or down the middle of a long row)
        const gate = W > 7.5 ? [(a + B1) / 2 - 0.45, (a + B1) / 2 + 0.45] : [a, a + 0.85], bits = gate[0] > a + 0.1 ? [[a, gate[0]], [gate[1], B1]] : [[gate[1], B1]];
        for (const [p, q] of bits) { const m = Math.floor((q - p - 0.06) / cw); for (let i = 0; i < m; i++) { const u = (p + q) / 2 + (i - (m - 1) / 2) * cw, on = z.find((o) => { const c = g.ax ? [o.rect[0], o.rect[2]] : [o.rect[1], o.rect[3]]; return u > c[0] && u < c[1]; }); const c = S.put(area, chair, ...S.at(g, u, v0 + cd / 2 + 0.06), g.ang, on ? on.spec.topH || on.spec.h : 0, Object.assign({ role: 'theater chair', group, atWindow: true, sure: true }, on ? { on } : {})); if (c) { c.must = true; n++; } } }
      }
      if (bw) { const h = (rows - 1 - flat) * RISE, d = 2 * RD, u = b - bw / 2, p = S.put(area, fixture(S, 'seating riser', null, { w: bw - 0.004, d, h }), ...S.at(g, u, 0.04 + d / 2), g.ang, 0, { role: 'seating riser', group, atWindow: true }), q = p && S.put(area, fixture(S, 'control desk', null, { w: 1.8 }), ...S.at(g, u, 0.04 + d - 0.5), g.ang, p.spec.topH || h, { role: 'control desk', group, on: p, sure: true, atWindow: true }), ch = q && S.put(area, S.make('desk chair', area), ...S.at(g, u, 0.55), g.ang, p.spec.topH || h, { role: 'desk chair', group, on: p, sure: true, atWindow: true }); if (!ch) return 0; p.must = q.must = true; }
      S.aim('the front row', ...S.at(g, (a + b) / 2, 0.04 + rows * RD + 0.35), S.L.pieces.find((p) => p.group === group), 0.3); return n;
    };
    const floorDesk = () => { if (hasIn(S, area, 'control desk')) return true; for (const [back, fr] of [[0.85, 0.5], [0.75, 0.3]]) for (const w of [1.8, 1.42]) for (const g of S.walls(area, false).sort((p, q) => q.len - p.len)) for (const u of range(g.a + w / 2 + 0.06, g.b - w / 2 - 0.06, 0.25)) { const p = S.attempt(() => { const group = 'desk ' + area.id, sp = fixture(S, 'control desk', null, { w }), q = S.onWall(area, g, u, sp, { role: 'control desk', off: back, group, atWindow: true }); if (!q || !S.clear(S.rect(g, u - w / 2, u + w / 2, back + S.deep(sp), back + S.deep(sp) + fr), group)) return false; q.must = true; const c = S.make('desk chair', area); if (!S.put(area, c, ...S.at(g, u, back / 2 - 0.02), g.ang, 0, { role: 'desk chair', group, atWindow: true })) return false; return passable(S) && q; }); if (p) return true; } return false; };
    const scene = (tall) => deal(S, 'the show', tall ? ['parlor', 'doors', 'forest', 'dock', 'diner'] : ['table', 'boat', 'lamppost']);
    const drape = (g, lo = g.a, hi = g.b) => { const w = hi - lo; if (w < 0.85) return 0; const k = Math.ceil(w / 3.15), h = Math.min(3.35, S.H - 0.08); let n = 0; for (let i = 0; i < k; i++) { const p = S.onWall(area, g, lo + (w * (i + 0.5)) / k, fixture(S, 'black curtain', null, { w: w / k - 0.01, h }), { role: 'black curtain', off: 0.02, atWindow: true }); if (p) { p.must = true; n++; } } return n; };
    const setAt = (x, y, turn, name, ws, ok) => { for (const [w, d] of ws) for (const [e, f] of [[0, 0], [0.4, 0], [-0.4, 0], [0.8, 0], [-0.8, 0]]) { const c = Math.cos(turn), s = Math.sin(turn), p = S.attempt(() => { const q = S.put(area, fixture(S, 'stage set', { scene: name }, { w, d }), x + c * e - s * f, y + s * e + c * f, turn, 0, { role: 'stage set', atWindow: true }); return q && (!ok || ok(q)) && q; }); if (p) return (p.must = true), p; } return null; };
    // seats at one end, or on three sides: the stage at the wall the wings open by, farthest from the way in
    const ended = (head, sides) => {
      const H = deepOf(head), Wd = wideOf(head), gs = S.walls(area, false).filter((g) => g.side === head), base = OPP[head]; if (!gs.length) return 0; const stage = Math.max(2.5, Math.min(5.4, H * (sides ? 0.5 : 0.42))), rows = Math.max(2, Math.min(most + 2, Math.floor((H - stage) / RD))); if (H < stage + 2 * RD) return 0;
      const N = gs[0].n, ang = gs[0].ang, mid = gs[0].ax ? (x0 + x1) / 2 : (y0 + y1) / 2, at = (v) => S.at(Object.assign({}, gs[0]), mid, v); let hung = 0; for (const g of gs) hung += drape(g); if (!hung) return 0; void N;
      const w0 = Math.min(3.9, Wd * (sides ? 0.45 : 0.6)), d0 = Math.min(2.2, stage * 0.5), st = setAt(...at(0.28 + d0 / 2), ang, scene(true), [[w0, d0], [Math.max(2.25, w0 - 0.6), Math.min(d0, 1.5)], [2.25, 1.32]]); if (!st) return 0;
      let n = 0; for (const [t, r] of [[[0, 0], rows], [[1.05, 0], rows], [[0, 1.05], rows], [[1.05, 1.05], rows], [[1.05, 0], 2], [[0, 1.05], 2]]) if (!n) S.attempt(() => { n = bank(base, r, t, true); return n > 3 && passable(S) ? true : ((n = 0), false); }); if (!n) return 0;
      if (sides) { let m = 0; for (const s of SIDE[head]) for (const r of [2, 1]) { let k = 0; if (S.attempt(() => { const q = runOn(s, r * RD + 0.56); if (!q || q.b - q.a < 2) return false; const near = q.g.ax ? (head === 'w') : (head === 'n'), t = [near ? 1.3 : 0.9, near ? 0.9 : 1.3]; k = bank(s, r, t); return k > 1 && passable(S) ? true : ((k = 0), false); })) { m += k; break; } } if (!m) return 0; n += m; }
      if (!floorDesk()) return 0; const p = at(0.28 + d0 + 0.9); S.aim('the stage', p[0], p[1], st, 0.4); if (!passable(S)) return 0; for (const g of S.walls(area, false).filter((q) => SIDE[head].includes(q.side))) { const nearLow = head === 'n' || head === 'w', e = g.ax ? [x0, x1] : [y0, y1], lo = nearLow ? e[0] : e[1] - stage, hi = nearLow ? e[0] + stage : e[1]; drape(g, Math.max(g.a, lo), Math.min(g.b, hi)); } return n;
    };
    // seats either side of the floor, facing over it, or all round it: a low set in the middle, seen from everywhere
    const middle = (sides) => {
      const st = setAt((x0 + x1) / 2, (y0 + y1) / 2, wideOf('n') >= deepOf('n') ? 0 : PI / 2, scene(false), [[2.6, 1.6], [2.25, 1.32]]); if (!st) return 0; let n = 0, done = 0;
      for (const s of sides) for (const r of [Math.min(most, 3), 2, 1]) { let k = 0; const room = (deepOf(s) - 2.2) / 2 - 0.9; if (r * RD > room) continue; if (S.attempt(() => { for (const t of sides.length > 2 ? [[1.95, 1.95], [1.2, 1.2]] : [[0.95, 0], [0, 0.95], [0.95, 0.95]]) if (!k) S.attempt(() => { k = bank(s, r, t, r === 3); return k > 1 && passable(S) ? true : ((k = 0), false); }); return k > 0; })) { n += k; done++; break; } }
      if (done < (sides.length > 2 ? 3 : 2) || !hasIn(S, area, 'seating riser') || !floorDesk()) return 0; const c = Math.cos(st.a), s = Math.sin(st.a); S.aim('the stage', st.x - s * -(S.deep(st.spec) / 2 + 0.5), st.y + c * -(S.deep(st.spec) / 2 + 0.5), st, 0.35); if (!passable(S)) return 0; let hung = 0; for (const g of S.walls(area, false)) for (const f of [1, 0.6, 0.35]) if (!hung || f === 1) hung += drape(g, g.a + (g.len * (1 - f)) / 2, g.b - (g.len * (1 - f)) / 2) ? 1 : 0; return hung ? n : 0;
    };
    const heads = ['n', 's', 'w', 'e'].sort((p, q) => from(wings, p) - from(way, p) * 0.7 - deepOf(p) * 0.5 - (from(wings, q) - from(way, q) * 0.7 - deepOf(q) * 0.5)), long = wideOf('n') >= deepOf('n') ? ['n', 's'] : ['w', 'e'];
    const least = Math.max(6, m2Of(area) / 6.5), plans = [...(/three/.test(layout) ? heads.map((h) => () => ended(h, true)) : /facing/.test(layout) ? [long, SIDE[long[0]]].map((l) => () => middle(l)) : /all round/.test(layout) ? [() => middle([...long, ...SIDE[long[0]]])] : []), ...heads.map((h) => () => ended(h, false))];
    let n = 0; for (const k of [least, 6]) for (const f of plans) if (!n) S.attempt(() => { const q = f(); if (q >= k) n = q; return q >= k; }); if (!n) return false;
    // (the grid, all over it)
    const gx = Math.max(1, Math.round((x1 - x0) / 3.6)), gy = Math.max(1, Math.round((y1 - y0) / 2.9)), cx = (x1 - x0 - 0.3) / gx, cy = (y1 - y0 - 0.3) / gy; for (let i = 0; i < gx; i++) for (let j = 0; j < gy; j++) { const p = S0.hang(S, area, fixture(S, 'stage lighting grid', null, { w: cx - 0.09, d: cy - 0.09, h: 0.52 }), x0 + 0.15 + cx * (i + 0.5), y0 + 0.15 + cy * (j + 0.5), 0, 'stage lighting grid'); if (p) p.must = true; }
    const sk = S.make('stage speakers', area), st = S.L.pieces.find((p) => p.area === area.id && p.role === 'stage set'); for (let i = 0; i < 2; i++) placed(S, area, single(S, area, () => [sk, 'stage speakers']), [0.25], (x, y, t, w, d) => byWall(area)(x, y, t, w, d) * 3 + Math.abs(Math.hypot(x - st.x, y - st.y) - 2.8), 6); plainWalls(S, area); floorOf2(S, area, []); return hasIn(S, area, 'stage lighting grid');
  };
  const costumesOf = (S, area, ws = [1.8, 1.4, 1.02], fr = [0.7, 0.55, 0.42]) => { for (const f of fr) { const p = kits(S, area, 'costume rail', (w) => fixture(S, 'costume rail', null, { w }), ws, f, true); if (p && passable(S)) return p; } return null; };
  const backstage = (S, area) => {
    begun(S, area); let n = 0; for (const g of longer(S, area)) { const w = Math.min(3.1, g.len - 0.1); if (n < 1 + m2Of(area) / 8 && w > 0.82 && S.attempt(() => { const p = S.onWall(area, g, (g.a + g.b) / 2, fixture(S, 'black curtain', null, { w, h: Math.min(3.0, S.H - 0.1) }), { role: 'black curtain', off: 0.02 }); return p && passable(S) && kept(p); })) n++; } if (!n) return false;
    for (let i = 0; i < 1 + (m2Of(area) > 9); i++) for (const w of [1.8, 1.4, 1.02]) { let p = null; for (const f of [0.75, 0.6]) p = p || tryKit(S, area, longer(S, area).reverse(), 'costume rail', fixture(S, 'costume rail', null, { w }), { front: f }); if (p) break; } plainWalls(S, area); return true;
  };
  const rehearsal = (S, area) => {
    const layout = begun(S, area), L = longer(S, area); if (!L.length) return false; alongAll(S, area, L[0], 'mirror wall', (w) => fixture(S, 'mirror wall', null, { w, h: Math.min(2.1, S.H - 0.45) }), 0.8, 2.4); if (!hasIn(S, area, 'mirror wall')) return false;
    let k = 0; for (let i = 0; i < some(2, area, 18); i++) if (tryKit(S, area, longer(S, area).slice(1), 'rehearsal chairs', fixture(S, 'rehearsal chairs'), { front: 0.5, must: !i })) k++; if (!k) return false; const cb = oneOf(S, area, 'rehearsal cubes', {}); let c = 0; for (const g of [0.4, 0.2, 0.05]) if (!c && placed(S, area, cb, [g], corner(area))) c = 1; if (!c) return false;
    kits(S, area, 'piano', () => S.make('piano', area), [1], 0.8); kits(S, area, 'classroom whiteboard', () => S.make('classroom whiteboard', area), [1], 0.6);
    if (/circle/.test(layout)) { const ch = fixture(S, 'theater chair'), cx = (area.rect[0] + area.rect[2]) / 2, cy = (area.rect[1] + area.rect[3]) / 2, r = Math.min(1.7, Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) / 2 - 1.1); if (r > 0.9) S.attempt(() => { const m = Math.floor((2 * PI * r) / 0.85), group = 'circle ' + area.id; for (let i = 0; i < m; i++) { const t = (i * 2 * PI) / m; if (!S.put(area, ch, cx + Math.sin(t) * r, cy - Math.cos(t) * r, t + PI, 0, { role: 'theater chair', group })) return false; } return passable(S); }); }
    plainWalls(S, area); return true;
  };
  const actorsRoom = (S, area) => {
    const layout = begun(S, area), va = () => kits(S, area, 'vanity', (w) => fixture(S, 'vanity', null, { w }), [1.7, 1.35, 1.02], [0.8, 0.65, 0.5], true), all = (n) => { for (let i = 0; i < n; i++) if (!va()) break; };
    if (!S.attempt(() => va() && costumesOf(S, area)) && !S.attempt(() => costumesOf(S, area) && va())) return false; const more = Math.floor(m2Of(area) / 5) + (/two/.test(layout) ? 1 : 0); all(Math.min(4, more)); if (m2Of(area) > 11) tryKit(S, area, longer(S, area), 'sofa', S.make('sofa', area), { front: 0.55 }); tryKit(S, area, longer(S, area), 'tall mirror', S.make('tall mirror', area), { front: 0.5 }); plainWalls(S, area); return true;
  };
  const propRoom = (S, area) => {
    const layout = begun(S, area), sh = fitOf(S, 'stage prop shelves', { d: 0.4 }), rack = () => { for (const f of [0.7, 0.55, 0.42]) { const p = kits(S, area, 'stage prop shelves', sh, [1.8, 1.4, 0.95], f, true); if (p) return p; } return null; }; if (!S.attempt(() => rack() && costumesOf(S, area)) && !S.attempt(() => costumesOf(S, area) && rack())) return false;
    if (/aisle/.test(layout) && m2Of(area) > 9) for (const w of [1.8, 1.3]) for (const g of [0.75, 0.62]) if (S.L.pieces.filter((p) => p.area === area.id && p.role === 'stage prop shelves').length < 2) midst(S, area, backs(S, area, () => sh(w), 'stage prop shelves'), g); furnitureWalls(S, area, longer(S, area), { next: mixBays(fitUp(S, 'stage prop shelves', 0.92, 1.8, { d: 0.4 }), fitUp(S, 'costume rail', 1.02, 1.8)), deep: 0.6, front: 0.65, hang: false, what: 'the shelves' }); plainWalls(S, area); return true;
  };
  const sceneShop = (S, area) => {
    const layout = begun(S, area), bench = () => { const mk = (w) => fixture(S, 'scenery workbench', null, { w }); if (/middle/.test(layout)) for (const w of [2.2, 1.8, 1.52]) for (const g of [0.9, 0.7]) { const p = midst(S, area, oneOf(S, area, 'scenery workbench', { w }), g); if (p) return (p.must = true); } return kits(S, area, 'scenery workbench', mk, [2.2, 1.8, 1.52], [0.8, 0.6, 0.5], true); }, flat = () => kits(S, area, 'scenery flats', (w) => fixture(S, 'scenery flats', null, { w }), [2.5, 1.9, 1.25], [0.8, 0.6, 0.45], true), paint = () => kits(S, area, 'paint shelves', (w) => S.size(fixture(S, 'paint shelves'), { w, h: Math.min(2, tallH(S)) }), [1.4, 1.1, 0.85], [0.7, 0.55, 0.45], true);
    if (!S.attempt(() => bench() && flat() && paint()) && !S.attempt(() => flat() && paint() && bench())) return false; if (m2Of(area) > 16) flat(); kits(S, area, 'stage prop shelves', fitOf(S, 'stage prop shelves', { d: 0.4 }), [1.4, 0.95], 0.6); plainWalls(S, area); return true;
  };

  // comics: this week's on a wall by the way in, long boxes of old ones to dig through down the floor
  const comicBay = (S) => mixBays(fitUp(S, 'graphic novel shelves', 0.82, 1.75, { d: 0.35 }), fitUp(S, 'action figure wall', 0.82, 1.75, { d: 0.38 }), fitUp(S, 'graphic novel shelves', 0.82, 1.75, { d: 0.35 })), longBins = (S, area, k, w) => endOn(S, area, k, () => fixture(S, 'back issue bin', null, { w }), 'back issue bin'), twoBins = (S, area, w) => backs(S, area, () => fixture(S, 'back issue bin', null, { w }), 'back issue bin');
  const newComics = fitWall('new comic wall', 0.82, 1.85, { dims: { d: 0.37 }, floor: ['comic island', { w: 1.3 }, 2, /island/, 7], what: 'the new comics' });
  const backIssues = antiqueFloor((S, area, layout) => {
    const t = longways(area)[0]; let n = 0; const wall = () => wallsOf(S, area, fitUp(S, 'back issue bin', 0.72, 1.85), { deep: 0.84, front: 0.8, what: 'the bins' });
    if (/walls/.test(layout)) { wall(); n = hasIn(S, area, 'back issue bin') ? 1 : 0; for (const w of [1.8, 1.4]) for (const g of [1.0, 0.85]) if (n < 2) n += 2 * spread(S, area, twoBins(S, area, w), g, { max: some(1, area, 16) }); } else if (/across/.test(layout)) for (const [w, g] of [[1.8, 1.05], [1.4, 0.9], [1.1, 0.8]]) { if (!n) n = spread(S, area, twoBins(S, area, w), g, { turns: [1 - t] }) || spread(S, area, twoBins(S, area, w), g); } else for (const [k, w, g] of [[3, 1.5, 1.0], [2, 1.7, 1.0], [2, 1.2, 0.9]]) if (!n) n = spread(S, area, longBins(S, area, k, w), g, { turns: [t] });
    for (const [w, g] of [[1.7, 0.9], [1.2, 0.75], [0.9, 0.6], [0.72, 0.45]]) if (!n) n = spread(S, area, longBins(S, area, 1, w), g); if (!n && !hasIn(S, area, 'back issue bin')) { for (const w of [1.6, 1.2, 0.85]) if (!hasIn(S, area, 'back issue bin')) onWallKit(S, area, 'back issue bin', fixture(S, 'back issue bin', null, { w }), { front: 0.6, must: true }); if (!hasIn(S, area, 'back issue bin')) return false; }
    wallsOf(S, area, /walls/.test(layout) ? fitUp(S, 'back issue bin', 0.72, 1.85) : comicBay(S), /walls/.test(layout) ? { deep: 0.84, front: 0.75, what: 'the bins' } : { what: 'the comics' }); floorOf2(S, area, [upTo(3, twoBins(S, area, 1.4)), upTo(2, longBins(S, area, 1, 1.4))]); return true;
  });
  const graphicNovels = antiqueFloor((S, area, layout) => { if (/table/.test(layout)) for (const g of [0.9, 0.75]) if (!hasIn(S, area, 'display table') && m2Of(area) > 7) midst(S, area, single(S, area, giftTable(S, ['games'], 1.2, 'display table')), g); if (!surely(S, area, 'graphic novel shelves', fitOf(S, 'graphic novel shelves', { d: 0.35 }), [1.8, 1.4, 0.85])) return false; wallsOf(S, area, fitUp(S, 'graphic novel shelves', 0.82, 1.85, { d: 0.35 }), { what: 'the books' }); if (/alcove/.test(layout)) for (const g of [0.95, 0.8]) if (S.L.pieces.filter((p) => p.area === area.id && !p.wallAt).length < 1) midst(S, area, backs(S, area, () => fixture(S, 'graphic novel shelves', null, { w: 1.5, h: 2.0, d: 0.34 }), 'graphic novel shelves'), g); floorOf2(S, area, [upTo(1, single(S, area, giftTable(S, ['games'], 1.1, 'display table')))]); return true; });
  const rareComics = antiqueFloor((S, area, layout) => {
    void layout; let up = 0; if (!surely(S, area, 'rare comic case', (w) => fixture(S, 'rare comic case', null, { w }), [1.8, 1.4, 1.02])) return false; for (const p of S.L.pieces.filter((q) => q.area === area.id && q.role === 'rare comic case' && q.wallAt)) for (const w of [2.1, 1.6, 1.2, 0.92]) if (!up && w <= Math.max(0.95, S.wide(p.spec) + 0.2) && S.onWall(area, p.wallAt, p.u, fixture(S, 'rare comic wall', null, { w, h: Math.min(1.0, S.H - 1.6) }), { role: 'rare comic wall', z: 1.18, off: 0.004, hung: true, free: true })) up = 1;
    if (!up) up = hungOnQ(S, area, 'rare comic wall', [1.8, 1.4, 0.92], 1.15, 1); (S.bays = S.bays || {})[area.id] = [comicBay(S), {}]; wallsOf(S, area, bays((w) => [fixture(S, 'rare comic case', null, { w }), 'rare comic case'], 1.02, 1.85), { deep: 0.66 }); floorOf2(S, area, []); return true;
  });
  const statuesOut = antiqueFloor((S, area, layout) => { void layout; const st = fitOf(S, 'statue case', { d: 0.46 }), fg = fitOf(S, 'action figure wall', { d: 0.38 }); if (!S.attempt(() => surely(S, area, 'statue case', st, [1.6, 1.2, 0.82]) && surely(S, area, 'action figure wall', fg, [1.8, 1.4, 0.82])) && !S.attempt(() => surely(S, area, 'action figure wall', fg, [1.2, 0.82]) && surely(S, area, 'statue case', st, [1.2, 0.82])) && !surely(S, area, 'statue case', st, [1.2, 0.82])) return false; wallsOf(S, area, mixBays(fitUp(S, 'action figure wall', 0.82, 1.8, { d: 0.38 }), fitUp(S, 'statue case', 0.82, 1.6, { d: 0.46 })), { deep: 0.56, what: 'the figures' }); floorOf2(S, area, []); return true; });
  const kidsComics = antiqueFloor((S, area, layout) => { const rk = (w) => fixture(S, "kids' comic rack", null, { w }); if (/table/.test(layout)) for (const g of [0.75, 0.6]) if (!hasIn(S, area, "children's table") && m2Of(area) > 5) S.attempt(() => midst(S, area, single(S, area, () => [S.make("children's table", area), "children's table"]), g) && surely(S, area, "kids' comic rack", rk, [1.45, 1.2, 0.92])); if (!surely(S, area, "kids' comic rack", rk, [1.45, 1.2, 0.92])) return false; wallsOf(S, area, bays((w) => [rk(w), "kids' comic rack"], 0.92, 1.48), { what: "the kids' comics" }); floorOf2(S, area, []); return true; });
  const dollarBoxes = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'dollar box table', null, { w }); let n = 0; if (/wall/.test(layout)) for (const w of [1.9, 1.5, 1.22]) for (let i = 0; i < 2; i++) if (n < some(1, area, 7) && onWallKit(S, area, 'dollar box table', mk(w), { front: 0.75, must: true })) n++; for (const w of [1.9, 1.5, 1.22]) for (const g of [0.85, 0.65, 0.5]) if (!n) n = spread(S, area, oneOf(S, area, 'dollar box table', { w }), g, { max: some(1, area, 8) }); wallsOf(S, area, comicBay(S), { front: 0.65 }); floorOf2(S, area, []); return n; });
  const postersOut = antiqueFloor((S, area, layout) => { if (/bin/.test(layout)) for (const g of [0.75, 0.6]) if (m2Of(area) > 5 && !hasIn(S, area, 'print bin')) S.attempt(() => midst(S, area, single(S, area, () => [rack(S), 'print bin']), g) && surely(S, area, 'poster flip rack', (w) => fixture(S, 'poster flip rack', null, { w }), [1.25, 0.95])); if (!surely(S, area, 'poster flip rack', (w) => fixture(S, 'poster flip rack', null, { w }), [1.25, 1.05, 0.92])) return false; wallsOf(S, area, mixBays(bays((w) => [fixture(S, 'poster flip rack', null, { w }), 'poster flip rack'], 0.92, 1.28), comicBay(S)), { deep: 0.76 }); floorOf2(S, area, []); return true; });
  const comicShirts = antiqueFloor((S, area, layout) => { void layout; const mk = (w) => fixture(S, 'shirt wall', null, { w }); if (!surely(S, area, 'shirt wall', mk, [1.8, 1.4, 0.95])) return false; if (m2Of(area) > 4) placed(S, area, oneOf(S, area, 'comic hat stand', {}), [0.75, 0.55], byWall(area)); wallsOf(S, area, bays((w) => [mk(w), 'shirt wall'], 0.95, 1.8), { what: 'the shirts' }); floorOf2(S, area, []); return true; });
  const signings = antiqueFloor((S, area, layout) => { const ch = S.make('chair', area), set = (w) => satAt(S, area, () => fixture(S, 'signing table', null, { w }), 'signing table', ch, 'chair', 0, w > 1.7 ? 2 : 1, {}); let n = 0; for (const w of [1.85, 1.52]) for (const g of [0.85, 0.7, 0.55, 0.4]) if (!n) n = (/wall/.test(layout) ? placed(S, area, set(w), [g], byWall(area)) : central(S, area, set(w), g)) ? 1 : 0; if (!n) return false; placed(S, area, oneOf(S, area, 'creator banner', {}), [0.3, 0.12], byWall(area), 20); wallsOf(S, area, comicBay(S), { front: 0.65 }); floorOf2(S, area, []); return n; });
  // a window dressed for the street: a hero, monster or robot or two up on a platform, what they stand before, boxes
  const comicWindow = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), [x0, y0, x1, y1] = area.rect, W = x1 - x0, D = y1 - y0, cx = (x0 + x1) / 2, group = 'window ' + area.id, o = { atWindow: true, free: true }, w = Math.min(5.2, W - 0.02), d = Math.min(0.8, D - 0.08); if (w < 0.72) return false;
    const pl = S.put(area, fixture(S, 'window platform', null, { w, d, h: 0.36 }), cx, y0 + 0.06 + d / 2, 0, 0, Object.assign({ role: 'window platform', group }, o)); if (!pl) return false; pl.must = true; const z = pl.spec.topH || pl.spec.h, on = (obj, over, dims, u, v) => { const sp = fixture(S, obj, over, dims, over && over.hero ? 'h' : ''), hw = S.wide(sp) / 2; if (Math.abs(u) + hw > w / 2 - 0.02) return null; const f = S.L.fp(sp), p = S.put(area, sp, cx + u, y0 + 0.06 + (v < 0 ? 0.03 - f.mn[1] : d - 0.02 - f.mx[1]), 0, z, { role: obj, on: pl, group, sure: true, atWindow: true, free: true }); if (p) p.must = true; return p; }, hero = () => ({ hero: deal(S, 'heroes', ['caped', 'robot', 'monster', 'rocket']) }), tall = Math.min(1.35, S.H - 0.75);
    if (/one big/.test(layout)) { if (w > 0.9) on('window backdrop', null, { w: Math.min(2.6, w - 0.16), h: Math.min(1.5, S.H - 0.65) }, 0, 1); const off = w > 2.2 ? S.pick([-0.3, 0, 0.3]) : 0; if (!on('window figure', hero(), { h: tall, d: 0.48 }, off, -1)) return false; if (w > 2.1) on('window long box stack', null, {}, w / 2 - 0.4, -1); if (w > 2.9) on('window long box stack', null, {}, -w / 2 + 0.4, -1); if (w > 4.2) on('window figure', hero(), { h: 1.0, d: 0.48 }, off > 0 ? -1.35 : 1.35, -1); } else { const k = Math.max(1, Math.min(4, Math.floor(w / 1.15))); let n = 0; for (let i = 0; i < k; i++) { const u = ((i + 0.5) / k - 0.5) * w; if (i % 2 && k > 2) on('window long box stack', null, {}, u, -1); else if (on('window figure', hero(), { h: i ? 1.05 : tall, d: 0.48 }, u, -1)) n++; } if (!n) return false; }
    return true;
  };
  const comicNook = antiqueFloor((S, area, layout) => { void layout; let n = 0; for (let i = 0; i < some(2, area, 5); i++) if (tryKit(S, area, longer(S, area), 'club chair', S.make('club chair', area), { front: 0.5, must: !i })) n++; for (const g of [0.4, 0.2]) if (!n && atFloor(S, area, () => [S.make('club chair', area), 'club chair'], [g])) n++; wallsOf(S, area, comicBay(S), { front: 0.65 }); floorOf2(S, area, []); return n; });

  // ---- a stage, the floor before it ----
  const openStage = (S, area) => {
    const fl = S.plan.areas.find((a) => a.kind === 'standing floor') || { rect: [0, 0, S.W, 0.1] }, a = area.rect, f = fl.rect, gap = [['s', a[1] - f[3]], ['n', f[1] - a[3]], ['e', a[0] - f[2]], ['w', f[0] - a[2]]].sort((p, q) => q[1] - p[1])[0][0]; area.layout = V.layoutsOf(S, area)[0]; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S);
    for (const g of S.walls(area, false).filter((q) => q.side === gap && q.len > 2.3).sort((p, q) => q.len - p.len)) {
      const deep = g.ax ? a[3] - a[1] : a[2] - a[0], drum = fixture(S, 'drum kit'), amp = (h) => fixture(S, 'guitar amp', null, { h }), sk = S.make('stage speakers', area), mic = S.make('microphone', area), H = S.H > 3.6 ? 0.6 : 0.46, tries = [];
      for (const w of range(2.4, Math.min(8.8, g.len - 0.04), 0.3)) for (const d of range(1.9, Math.min(5, deep - 0.04), 0.3)) tries.push([w, d]); tries.sort((p, q) => q[0] * q[1] - p[0] * p[1]);
      for (const [w, d] of tries) for (const u of [(g.a + g.b) / 2, g.a + w / 2 + 0.02, g.b - w / 2 - 0.02]) if (S.attempt(() => {
        const dk = S.onWall(area, g, u, fixture(S, 'stage deck', null, { w, d, h: H }), { role: 'stage deck', off: 0.01 }); if (!dk) return false; dk.must = true; const z = dk.spec.topH || dk.spec.h, on = (role, sp, du, v, turn = 0) => { const q = S.L.fp(sp), hw = (q.mx[0] - q.mn[0]) / 2, side = du * g.sgn; if (Math.abs(du) + hw > w / 2 - 0.03 || (v > d - 0.75 && side + hw > w / 2 - Math.min(0.9, w * 0.3) - 0.03)) return null; return S.put(area, sp, ...S.at(g, u + du, v), g.ang + turn, z, { role, on: dk }); };
        const dd = S.deep(drum), dw = S.wide(drum), big = w > 3.4, off = big ? 0 : S.rnd() < 0.5 ? 0.3 : -0.3, dr = on('drum kit', drum, off, 0.1 + dd / 2); if (!dr) return false; dr.must = true;
        // (amps either side of the drums, whoever plays before each, the singer in the middle)
        const A = amp(big ? 1.1 : 0.7), aw = S.wide(A); let n = 0; for (const e of [-1, 1]) for (const k of w > 6 ? [0, 1] : [0]) { const p = on('guitar amp', k ? amp(0.7) : A, off + e * (dw / 2 + 0.18 + aw / 2 + k * (aw + 0.3)), 0.12 + S.deep(A) / 2); if (p) { p.must = !n; n++; } } if (!n) for (const e of [-1, 1]) if (!n && on('guitar amp', amp(0.6), e * (w / 2 - aw / 2 - 0.06), 0.12 + S.deep(A) / 2)) n++; if (!n) return false;
        const vf = d - (d > 2.7 ? 0.95 : 0.42); let mics = 0; for (const du of big ? [0, -Math.min(2, w * 0.28), Math.min(2, w * 0.28)] : [0, -0.6]) if (on('microphone', mic, du, vf + (du ? 0 : 0.12))) { mics++; if (d > 2.7) on('floor monitor', fixture(S, 'floor monitor'), du, d - 0.3); } if (!mics) return false;
        if (w > 4.2 && d > 2.5) for (const e of S.shuffle([-1, 1])) if (on('stage piano', fixture(S, 'stage piano'), e * (w / 2 - 0.85), d * 0.58, PI - e * g.sgn * 0.3)) break;
        // (a speaker either side of it on the floor, or up at its ends)
        let s = 0; for (const e of [-1, 1]) { const du = w / 2 + 0.06 + S.wide(sk) / 2, q = S.put(area, sk, ...S.at(g, u + e * du, d - S.deep(sk) / 2 - 0.04), g.ang, 0, { role: 'stage speakers' }) || on('stage speakers', sk, e * (w / 2 - S.wide(sk) / 2 - 0.05), d - S.deep(sk) / 2 - 0.06) || on('stage speakers', sk, e * (w / 2 - S.wide(sk) / 2 - 0.05), 1.0); if (q) { s++; q.must = s < 2; } } if (!s) return false;
        S.aim('the stage', ...S.at(g, u, d + 0.4), dk, 0.35); if (!passable(S)) return false;
        const lamps = [S.make('stage lights', area, { kind: ['bar'] }, null, 'a'), S.make('stage lights', area, { kind: ['head'] }, null, 'b')], k = Math.max(2, Math.round(w / 1.5)); for (const [v, l] of [[d * 0.92, 0], [d * 0.35, 1]]) for (let i = 0; i < k; i++) S0.hang(S, area, lamps[(i + l) % 2], ...S.at(g, u - w / 2 + (w * (i + 0.5)) / k, v), g.ang, 'stage lights');
        return true;
      })) return true;
    }
    return false;
  };
  const crowdFloor = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), [x0, y0, x1, y1] = area.rect; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); const rail = bays((w) => [fixture(S, 'drink rail', null, { w }), 'drink rail'], 0.92, 1.85), L = longer(S, area);
    furnitureWalls(S, area, /rail/.test(layout) ? L : L.slice(0, 1), { next: rail, deep: 0.36, front: 0.7, hang: false, off: 0.01, what: 'the rail' }); if (/tables/.test(layout)) { const tb = single(S, area, () => [S.make('high table', area), 'high table']); for (let i = 0; i < some(1, area, 22); i++) if (!placed(S, area, tb, [0.6, 0.45], byWall(area))) break; }
    const A = S.make('stage lights', area, { kind: ['bar'] }, null, 'a'), B = S.make('stage lights', area, { kind: ['cluster'] }, null, 'c'), nx = Math.max(1, Math.round((x1 - x0) / 3)), ny = Math.max(1, Math.round((y1 - y0) / 3)); let k = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const e of [0, 0.5, -0.5]) if (S0.hang(S, area, (i + j) % 2 ? B : A, x0 + ((x1 - x0) * (i + 0.5)) / nx + e, y0 + ((y1 - y0) * (j + 0.5)) / ny, x1 - x0 < y1 - y0 ? 0 : PI / 2, 'stage lights')) { k++; break; }
    S.aim('the floor', (x0 + x1) / 2, (y0 + y1) / 2, null, 0.5); return k > 0;
  };
  // (whoever mixes has their back to the wall and looks over the desk at the stage)
  const soundDesk = (S, area) => { const q = insetWall(S, area); if (!q) return false; area.layout = V.layoutsOf(S, area)[0]; for (const w of [Math.min(2.2, q.len - 0.1), 1.6, 1.3, 1.1]) { const sp = fixture(S, 'mixing desk', null, { w }), f = S.L.fp(sp); if (S.wide(sp) > q.len) continue; const p = S.put(area, sp, ...S.at(q.g, q.u, q.deep - 0.05 - f.mx[1]), q.g.ang + PI, 0, { role: 'mixing desk' }); if (p) { p.must = true; return true; } } return false; };
  const ticketDesk = (S, area) => { area.layout = V.layoutsOf(S, area)[0]; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); const mk = (w) => fixture(S, 'ticket counter', null, { w }), D = S.plan.doors[0], by = (g, u) => { const p = S.at(g, u, 1); return Math.hypot(p[0] - D.x, p[1] - 0.6); }; return !!served(S, area, { obj: 'ticket counter', mk, lo: 1.1, hi: 1.8, lens: [1.8, 1.5, 1.2], by }); };
  const merchTable = (S, area) => { area.layout = V.layoutsOf(S, area)[0]; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); const mk = (w) => fixture(S, 'merch table', null, { w }), wall = (w) => fixture(S, 'shirt wall', null, { w }); return !!served(S, area, { obj: 'merch table', mk, lo: 1.3, hi: 1.85, lens: lensOf(S, area, 1.3, 3.7), behind: alongWall(S, area, wall, 'shirt wall', 0.9, 1.85), deep: 0.4 }) && hasIn(S, area, 'shirt wall') || (S.attempt(() => surely(S, area, 'shirt wall', wall, [1.4, 0.95]) && surely(S, area, 'merch table', mk, [1.5, 1.3]))); };
  const greenRoom = (S, area) => { area.layout = V.layoutsOf(S, area)[0]; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); const so = () => { for (const f of [0.7, 0.55, 0.45]) { const p = kit(S, area, longer(S, area), 'sofa', S.make('sofa', area), { front: f, must: true }); if (p) return p; } return null; }, va = () => kits(S, area, 'vanity', (w) => fixture(S, 'vanity', null, { w }), [1.7, 1.35, 1.02], [0.8, 0.65, 0.5], true); if (!S.attempt(() => so() && va()) && !S.attempt(() => va() && so())) return false; if (m2Of(area) > 11) so(); for (let i = 0; i < 2; i++) tryKit(S, area, longer(S, area), 'club chair', S.make('club chair', area), { front: 0.5 }); prints1(S, area); return true; };
  const gearRoom = (S, area) => { const layout = (area.layout = V.layoutsOf(S, area)[0]); (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); let n = 0; const mk = (w) => fixture(S, 'road case', null, { w }, String(1 + (n % 3))), W = longer(S, area); for (let i = 0; i < 2 + m2Of(area) / 2.2; i++) { let p = null; for (const w of [1.2, 0.8, 0.6]) p = p || tryKit(S, area, /both/.test(layout) && i % 2 ? W.slice(1).concat(W[0]) : W, 'road case', mk(w), { front: 0.6 }); if (!p) break; p.must = !n; n++; if (i === 3) kits(S, area, 'storage rack', (w) => S.make('storage rack', area, null, { w }), [1.2, 0.9], 0.6); } return n; };
  const TABLED = { gas: ['sweets'], cards: ['games'], comics: ['games', 'playthings'], spa: ['beauty'], popcorn: ['sweets', 'jars'], artstore: ['crafts'], tabletop: ['games', 'playthings'], pets: ['pettoys'], jewels: ['silver'], candy: ['sweets', 'jars'], flowers: ['vases', 'bouquets', 'vases'], toys: ['playthings', 'games', 'toys', 'plush', 'crafts'], cheese: ['pantry'], yarn: ['yarn', 'quarters'], tea: ['teapots', 'teas', 'aroma'], barber: ['grooming'], bakery: ['bread', 'cakes'], hardware: ['housewares', 'pots'], pharmacy: ['beauty', 'remedies'], bait: ['lurebins'], chain: ['beauty', 'remedies'], deli: ['sweets', 'jars'] };
  const SOLD = {
    cards: { usual: (S) => [mixBays(packBays(S), suppliesUp(S), packBays(S)), {}], own: (S, area) => [upTo(2, boxTable(S, area)), upTo(2, boxTable(S, area, 1.22))], gap: 0.4, show: (S) => [giftTable(S, ['games'], 0.95), giftTable(S, ['games'], 1.1)] },
    phones: { usual: (S) => [caseBay(S), {}], own: (S, area) => [upTo(1, demoTable(S, area, 1.5)), upTo(1, oneOf(S, area, 'phone case spinner', {}))], gap: 0.5, show: (S) => [() => [fixture(S, 'phone pedestal'), 'phone pedestal']] },
    rehab: { usual: (S) => [gymBays(S), { deep: 0.75 }], own: () => [], gap: 0.6, show: null },
    theater: { usual: (S) => [studioBays(S), { deep: 0.5 }], own: () => [], gap: 0.6, show: null },
    comics: { usual: (S) => [comicBay(S), {}], own: (S, area) => [upTo(2, twoBins(S, area, 1.3)), upTo(1, longBins(S, area, 1, 1.3))], gap: 0.4, show: null },
    nails: { usual: (S) => [nailBays(S), nailWall], own: () => [], gap: 0.6, show: null },
    spa: { usual: (S) => [calmBays(S), nailWall], own: () => [], gap: 0.6, show: null },
    popcorn: { usual: (S) => [mixBays(popUp(S, 'popcorn bags'), popUp(S, 'tin shelves')), {}], own: (S, area) => [upTo(2, tinTable(S, area)), upTo(1, candyTable(S, area, 1.1))], gap: 0.35, show: (S) => [() => [fixture(S, 'tin table'), 'tin table'], () => barrelSpec(S), () => [fixture(S, 'tin table'), 'tin table']] },
    golf: { usual: (S) => [golfWalls(S), { deep: 0.62, front: 0.75 }], own: (S, area) => [upTo(2, single(S, area, shirtTable(S))), upTo(1, single(S, area, putters1(S)))], gap: 0.5, show: (S) => [figure(S), shirtTable(S, 1.1), figure(S), putters1(S)] },
    yacht: { usual: (S) => [mixBays(hatsUp(S), jacketsUp(S), shoesUp(S)), { deep: 0.62, front: 0.75 }], own: (S, area) => [upTo(2, single(S, area, shirtTable(S)))], gap: 0.5, show: (S) => [figure(S), shirtTable(S, 1.1), figure(S)] },
    museum: { usual: () => [() => null, {}], own: () => [], gap: 0.6, show: null },
    police: { usual: () => [() => null, {}], own: () => [], gap: 0.6, show: null },
    school: { usual: () => [() => null, {}], own: () => [], gap: 0.6, show: null },
    club: { usual: (S) => [clubBays(S), { deep: 0.55 }], own: () => [], gap: 0.6, show: null },
    yoga: { usual: (S) => [studioBays(S), { deep: 0.48 }], own: () => [], gap: 0.5, show: null },
    artstore: { usual: (S) => [mixBays(artBay(S), artUp(S, 'paper shelves'), artUp(S, 'sculpting shelves')), {}], own: (S, area) => [upTo(3, tubeIsle(S, area, 1, 1.5)), upTo(2, canvasBin(S, area)), upTo(3, tubeIsle(S, area, 1, 1.12))], gap: 0.6, show: (S) => [showEasel(S), giftTable(S, ['crafts'], 0.95), showEasel(S)] },
    tabletop: { usual: (S) => [mixBays(boxed(S), booksUp(S, 'rulebook shelves'), boxed(S)), {}], own: (S, area) => [upTo(4, gondolas(S, area, 1.2)), upTo(3, gondolas(S, area, 0.85))], gap: 0.4, show: (S) => [giftTable(S, ['games'], 0.95), giftTable(S, ['playthings'], 1.1), giftTable(S, ['games'], 1.1)] },
    paintclass: { usual: (S) => [mixBays(artBay(S), dryBay(S), brushBay(S)), { deep: 0.62 }], own: (S, area) => [upTo(1, canvasBin(S, area))], gap: 1.5, show: (S) => [() => [fixture(S, 'teaching easel', { subject: S.subject = S.subject || S.pick(['boats', 'sunset', 'vase', 'tree', 'hills']) }), 'teaching easel'], () => [fixture(S, 'still life table'), 'still life table']] },
    pottery: { usual: (S) => [mixBays(bisqueBay(S), firedBay(S)), {}], own: (S, area) => [upTo(2, bisqueTable(S, area)), upTo(2, bisqueTable(S, area, 1.1))], gap: 0.45, show: (S) => [() => [fixture(S, 'bisque table', null, { w: 1.1, d: 0.72 }), 'bisque table']] },
    deli: { usual: (S) => [mixBays(chips(S), jars(S)), { deep: 0.56 }], own: (S, area) => [upTo(1, pickles(S, area)), upTo(1, barrel(S, area)), upTo(1, candyTable(S, area, 1.1))], gap: 0.3, show: (S) => [() => [fixture(S, 'candy table', { goods: 'jars' }, { w: 0.95, d: 0.7 }), 'candy table'], () => [fixture(S, 'pickle barrel'), 'pickle barrel'], () => barrelSpec(S)] },
    dance: { usual: (S) => [studioBays(S), { deep: 0.48 }], own: () => [], gap: 0.5, show: null },
    ink: { usual: (S) => [flashBay(S), { deep: 0.44, front: 0.6, what: 'the flash' }], own: (S, area) => [upTo(1, single(S, area, () => [fixture(S, 'flash rack'), 'flash rack']))], gap: 0.6, show: null },
    coin: { usual: (S) => [benchBays(S), { deep: 0.95 }], own: (S, area) => [backs(S, area, () => coinOf(S, 'washer'), 'washer'), upTo(1, single(S, area, () => [fixture(S, 'laundry table', null, { w: 1.4, d: 0.84 }), 'laundry table'])), upTo(1, cartOf(S, area))], gap: 0.75, show: null },
    pets: { usual: (S) => [mixBays(kibble(S), petBeds(S), leashBays(S)), {}], own: (S, area) => [twin(S, area, 'pet food shelves', KIBBLE, 1.2, S.islandH || 1.35), twin(S, area, 'pet food shelves', KIBBLE, 0.9, S.islandH || 1.35), upTo(1, treeSet(S, area)), upTo(1, toyBins(S, area, 1.0))], gap: 0.4, show: (S) => [() => catTree(S), () => [fixture(S, 'pet toy bins', { goods: 'pettoys' }, { w: 0.95, d: 0.7 }), 'pet toy bins'], () => catTree(S)] },
    bikes: { usual: (S) => [mixBays(bikeUp(S), partBays(S)), { deep: upDeep(S), what: 'the bikes' }], own: (S, area) => [bikeRow1(S, area, 'bike row', 1.9), upTo(1, starBike(S, area))], gap: 0.5, show: (S) => [() => [fixture(S, 'featured bike', { kind: bikeKinds(S, 'star', ['road', 'mountain', 'electric', 'city']) }), 'featured bike']] },
    dojo: { usual: (S) => [studioBays(S), { deep: 0.48 }], own: () => [], gap: 0.5, show: null },
    jewels: { usual: (S) => [wallCases(S), { what: 'the cases' }], own: (S, area) => [upTo(1, caseTwin(S, area, 1.4)), upTo(2, silverTable(S, area, 1.0))], gap: 0.35, show: (S) => [() => [S.size(fixture(S, 'accessory stand', { look: 'jewelry' }, null, 'jewelry'), { w: 0.76, d: 0.7 }), 'accessory stand'], giftTable(S, ['silver'], 0.95), () => [Object.assign({}, showcase(S)(1.05), { goods: 'rings' }), 'showcase']] },
    candy: { usual: (S) => [mixBays(jars(S), candyBays(S)), { deep: 0.56 }], own: (S, area) => [upTo(4, candyTable(S, area, 1.1)), upTo(2, barrel(S, area))], gap: 0.3, show: (S) => [() => barrelSpec(S), () => [fixture(S, 'candy table', { goods: 'sweets' }, { w: 0.95, d: 0.7 }), 'candy table'], () => barrelSpec(S), () => [fixture(S, 'candy table', { goods: 'jars' }, { w: 0.95, d: 0.7 }), 'candy table']] },
    flowers: { usual: (S) => [mixBays(bucketBays(S), shelf(S, 'vase shelves', ['vases']), bucketBays(S)), { deep: 0.62, what: 'the flowers' }], own: (S, area) => [upTo(2, flowerStand(S, area, 1.0)), upTo(2, plants(S, area, 0.95)), upTo(2, bouquets(S, area, 1.0))], gap: 0.25, show: (S) => [() => [fixture(S, 'plant stand', null, { w: 0.92, d: 0.62 }), 'plant stand'], () => [fixture(S, 'flower stand', null, { w: 1.0, d: 0.72 }), 'flower stand'], () => [fixture(S, 'bouquet table', { goods: 'bouquets' }, { w: 0.95, d: 0.7 }), 'bouquet table']] },
    toys: { usual: (S) => [toyShelf(S), {}], own: (S, area) => [lowTwin(S, area, 1.2, 1.3), lowTwin(S, area, 0.9, 1.3), upTo(1, toyBin(S, area))], gap: 0.3, show: (S) => [() => [S.make('rocking horse', null, { look: ['horse'] }, null, 'horse'), 'rocking horse'], () => [fixture(S, 'doll house'), 'doll house'], () => [S.make('toy castle', null, { look: ['castle'] }, null, 'castle'), 'toy castle'], () => [S.size(fixture(S, 'toy bin', { goods: 'bears' }), { w: 0.6 }), 'toy bin'], () => [S.make('rocking horse', null, { look: ['giraffe'] }, null, 'giraffe'), 'rocking horse'], () => [S.make('rocking horse', null, { look: ['car'] }, null, 'car'), 'rocking horse']] },
    cheese: { usual: (S) => [mixBays(wineBays(S), pantryBays(S), wineBays(S)), {}], own: (S, area) => [upTo(2, single(S, area, () => [wineRack(S, 1.2)(), 'wine rack'])), upTo(2, pantryTable(S, area, 1.0)), upTo(1, wineCask(S, area))], gap: 0.35, show: (S) => [() => [fixture(S, 'wine barrel'), 'wine barrel'], giftTable(S, ['pantry'], 0.95), () => [fixture(S, 'wine barrel'), 'wine barrel']] },
    barber: { usual: (S) => [barberBays(S), { deep: 0.8, hang: 'prints', what: 'the wall' }], own: (S, area) => [upTo(1, ringOf(S, area, 'chair', 2))], gap: 0.5, show: null },
    yarn: { usual: (S) => [mixBays(yarnBays(S), boltBays(S)), {}], own: (S, area) => [boltTwin(S, area, 1.2), upTo(2, ware(S, area, 'fat quarter bins', 1.1)), upTo(2, ware(S, area, 'yarn table', 1.0, 0.7))], gap: 0.3, show: (S) => [() => [stocked(inHouse(S, S.make('quilt rack', null, { look: ['ladder'] }, null, 'ladder')), nth(S)), 'quilt rack'], () => [fixture(S, 'yarn table', null, { w: 0.95, d: 0.68 }), 'yarn table'], () => [fixture(S, 'spinning wheel'), 'spinning wheel']] },
    tea: { usual: (S) => [mixBays(spiceBays(S), teaBays(S), potBays(S)), {}], own: (S, area) => [upTo(2, aroma(S, area, 1.1)), upTo(2, pots(S, area, 1.0)), upTo(1, cask(S, area))], gap: 0.3, show: (S) => [giftTable(S, ['teapots'], 0.95), () => [S.size(fixture(S, 'spice barrel'), { w: 0.6 }), 'spice barrel'], () => [fixture(S, 'aroma table', null, { w: 0.95, d: 0.68 }), 'aroma table']] },
    bakery: { usual: (S) => [breadBays(S), {}], own: (S, area) => [upTo(2, loaves(S, area, 1.1)), upTo(2, cakesOut(S, area, 0.95))], gap: 0.35, show: (S) => [() => [fixture(S, 'cake table', null, { w: 0.95, d: 0.7 }), 'cake table'], () => [fixture(S, 'bread table', null, { w: 0.95, d: 0.7 }), 'bread table']] },
    hardware: { usual: (S) => [shelf(S, 'hardware wall', IRONWARE, { d: 0.38 }), {}], own: (S, area) => [twin(S, area, 'hardware shelves', IRONWARE, 1.2, S.islandH || 1.35), twin(S, area, 'hardware shelves', IRONWARE, 0.9, S.islandH || 1.35), upTo(1, single(S, area, giftTable(S, ['housewares'], 1.0)))], gap: 0.4, show: (S) => [() => stove(S, 'iron'), giftTable(S, ['pots'], 0.95), () => stove(S, 'kettle'), giftTable(S, ['housewares'], 0.95), () => stove(S, 'enamel')] },
    pharmacy: { usual: (S) => [remedies(S), {}], own: (S, area) => [twin(S, area, 'medicine aisle', REMEDY, 1.2, S.islandH || 1.35), twin(S, area, 'medicine aisle', REMEDY, 0.9, S.islandH || 1.35), upTo(1, single(S, area, giftTable(S, ['beauty'], 1.0)))], gap: 0.4, show: (S) => [giftTable(S, ['beauty'], 0.95), giftTable(S, ['remedies'], 0.95), () => [care(S, 'chair'), 'care aids']] },
    gas: { usual: (S) => [snackBays(S), {}], own: (S, area) => [twin(S, area, 'snack shelves', SNACKS, 1.2, S.islandH || 1.35), twin(S, area, 'snack shelves', SNACKS, 0.9, S.islandH || 1.35), upTo(1, endOut(S, area))], gap: 0.4, show: (S) => [() => [fixture(S, 'end display', { goods: 'snacks' }, { w: 0.95, h: 1.3, d: 0.42 }), 'end display'], () => [fixture(S, 'end display', { goods: 'seasonal' }, { w: 0.95, h: 1.3, d: 0.42 }), 'end display']] },
    chain: { usual: (S) => [foods(S), {}], own: (S, area) => [twin(S, area, 'store shelves', FOOD, 1.8, S.islandH || 1.35), twin(S, area, 'store shelves', FOOD, 1.2, S.islandH || 1.35), twin(S, area, 'store shelves', FOOD, 0.9, S.islandH || 1.35), upTo(1, endOut(S, area))], gap: 0.4, show: (S) => [() => [fixture(S, 'end display', { goods: 'seasonal' }, { w: 0.95, h: 1.3, d: 0.42 }), 'end display'], () => [fixture(S, 'end display', { goods: 'snacks' }, { w: 0.95, h: 1.3, d: 0.42 }), 'end display']] },
    bait: { usual: (S) => [mixBays(lureBays(S), tackleBays(S)), {}], own: (S, area) => [twin(S, area, 'tackle shelves', LURES, 1.2, S.islandH || 1.35), upTo(2, binsOf(S, area, 1.0)), twin(S, area, 'tackle shelves', LURES, 0.9, S.islandH || 1.35)], gap: 0.4, show: (S) => [() => trapOf(S), () => [fixture(S, 'lure bins', null, { w: 0.95, d: 0.7 }), 'lure bins'], () => [S.size(fixture(S, 'fishing rods', { look: 'barrel' }, null, 'barrel'), { w: 0.66, d: 0.66 }), 'fishing rods']] },
  };
  const barrelSpec = (S) => [S.size(fixture(S, 'candy barrel', { goods: 'candy' }), { w: 0.6 }), 'candy barrel'];

  // ---- offices -----------------------------------------------------------------------------------------------
  // An office the public calls on (a type with `office`): homes for sale in every front window; the desk by
  // the door; agents' desks, one model through the place, each agent behind theirs and clients before it.
  const tinted = (S, q) => { const wood = F.STAIN[S.wood], c = Object.assign({}, q.colors); if (q.finish === undefined || q.finish === 'wood' || q.family === 'reception' || q.family === 'meeting') c.wood = wood; if (q.family === 'reception') c.body = shopPaint(S); return Object.assign({}, q, q.species ? { species: SPECIES[S.wood] || 'oak' } : {}, { colors: c }); };
  const homePic = (S, dims) => { const q = S.make('home picture', null, null, Object.assign({ w: 0.8 }, dims)), n = (S.pics = (S.pics || Math.floor(S.rnd() * 997)) + 1); return Object.assign({}, q, { colors: Object.assign({}, q.colors, { stock: n * 7 + (n % 5) }) }); };
  // the cards in the front windows, from a little over the sill to eye level and higher, facing the street
  const CARDTOP = 2.3, CARDLOW = 0.94;
  const windowCards = (S) => {
    const M = S.make('window listings', null), [cw, ch, gx, gz] = F.HOMECARDS(M.look, M.card), more = M.look === 'board' ? 0.15 : M.look === 'rail' ? 0.126 : 0.1, brand = M.colors.brand, most = 2 + Math.floor(S.rnd() * 2);
    let n = 0;
    for (const w of S.plan.windows.filter((q) => q.wall === 'front')) {
      const top = Math.min(w.head - 0.06, CARDTOP, S.H - 0.15), low = Math.max(w.sill + 0.06, CARDLOW), wide = w.b - w.a - 0.16, rows = Math.min(M.look === 'board' ? 4 : most, Math.floor((top - low - more + gz) / (ch + gz)));
      if (wide < 0.4 || rows < 1) continue;
      const k = Math.ceil(wide / (M.look === 'board' ? 1.5 : 3.3)), L = wide / k, h = rows * (ch + gz) - gz + more, area = S.plan.areas.find((a) => !a.inset && a.rect[1] < 0.12 && (w.a + w.b) / 2 > a.rect[0] && (w.a + w.b) / 2 < a.rect[2]) || null;
      for (let i = 0; i < k; i++) {
        const sp = S.size(Object.assign({}, M, { colors: Object.assign({}, M.colors, { brand, stock: (M.colors.seed + ++n * 7919) % 1000000007 }) }), { w: L - (k > 1 ? 0.12 : 0), h });
        S.put(area, sp, w.a + 0.08 + L * (i + 0.5), 0.085, 0, top - h, { role: 'window listings', atWindow: true, free: true, hung: true, sure: true }).must = true;
      }
    }
    return n;
  };
  // the street windows, less what a display behind the glass fills
  const clearPanes = (plan) => plan.windows.filter((q) => q.wall === 'front').flatMap((w) => { const D = dressed({ plan }), n = Math.max(1, Math.ceil((w.b - w.a) / 1.5)), p = (w.b - w.a) / n; let l = D.some((a) => a.rect[2] >= w.a && a.rect[0] <= w.b) ? Array.from({ length: n }, (_, i) => Object.assign({}, w, { a: w.a + p * i, b: w.a + p * (i + 1) })) : [w]; for (const a of D) l = l.flatMap((p) => (a.rect[2] < p.a || a.rect[0] > p.b ? [p] : [Object.assign({}, p, { b: Math.min(p.b, a.rect[0] - 0.02) }), Object.assign({}, p, { a: Math.max(p.a, a.rect[2] + 0.02) })].filter((s) => s.b - s.a > 0.3))); return l; });
  // (one big poster in a window or two)
  const windowPoster = (S, role) => { let n = 0; for (const w of S.shuffle(S.plan.windows.filter((q) => q.wall === 'front' && q.b - q.a > 1))) { if (n > 1) break; const top = Math.min(w.head - 0.1, 2.2, S.H - 0.15), low = Math.max(w.sill + 0.1, 0.55), h = Math.min(1.36, top - low), panes = Math.max(1, Math.ceil((w.b - w.a) / 1.5)), pw = (w.b - w.a) / panes; if (h < 0.84) continue; const sp = fixture(S, role, null, { w: Math.min(0.9, h * 0.66, pw - 0.16), h }), x = w.a + pw * (Math.floor(S.rnd() * panes) + 0.5), a = S.plan.areas.find((q) => !q.inset && q.rect[1] < 0.12 && x > q.rect[0] && x < q.rect[2]) || null; if (S.wide(sp) > pw - 0.1) continue; S.put(a, sp, x, 0.085, 0, top - S.L.fp(sp).mx[2], { role, atWindow: true, free: true, hung: true, sure: true }).must = true; n++; } return n; };
  // (shows to come: five posters taped up here and there in the street windows, no two alike, each within a pane)
  const POSTERS = 5, FLIERS = { 'theater window fliers': 'art', 'comic window fliers': 'book' }, dressed = (S) => S.plan.areas.concat(S.plan.insets || []).filter((a) => a.kind === 'comic window display'), showPosters = (S, role = 'show posters', slot = 'art') => {
    const M = S.make(role, null), arts = S.shuffle(F.families[M.family].slots[slot]), seed = Math.floor(S.rnd() * 4), up = [];
    const W = S.shuffle(clearPanes(S.plan)).map((w) => ({ w, top: Math.min(w.head - 0.08, 2.2, S.H - 0.15), low: Math.max(w.sill + 0.08, CARDLOW) })).filter((q) => q.w.b - q.w.a >= 0.6 && q.top - q.low > 0.45);
    if (!W.length) return 0;
    // (one in each window first, then anywhere)
    for (let i = 0; i < 400 && up.length < POSTERS; i++) {
      const q = up.length < W.length ? W[up.length] : W[Math.floor(S.rnd() * W.length)], n = Math.max(1, Math.ceil((q.w.b - q.w.a) / 1.5)), pane = (q.w.b - q.w.a) / n, k = Math.floor(S.rnd() * n), most = Math.min(0.5, pane - 0.16, (q.top - q.low) / 1.42), w = Math.min(most, [0.3, 0.36, 0.42, 0.48][Math.floor(S.rnd() * 4)]), h = w * 1.42; if (w < 0.3) { if (up.length < W.length) W.splice(up.length, 1); if (!W.length) break; continue; }
      const x0 = q.w.a + pane * k + 0.08, x = x0 + w / 2 + S.rnd() * (pane - 0.16 - w), z = q.low + S.rnd() * (q.top - q.low - h); if (up.some((o) => Math.abs(o.x - x) < (o.w + w) / 2 + 0.06 && z < o.z + o.h + 0.06 && o.z < z + h + 0.06)) continue;
      const area = S.plan.areas.find((a) => !a.inset && a.rect[1] < 0.12 && x > a.rect[0] && x < a.rect[2]) || null, m = up.length, sp = S.size(Object.assign({}, M, { [slot]: arts[m % arts.length], colors: Object.assign({}, M.colors, { stock: seed + m + 4 * Math.floor(S.rnd() * 1e6) }) }), { w, h });
      up.push({ x, z, w, h }); S.put(area, sp, x, 0.085, 0, z, { role, atWindow: true, free: true, hung: true, sure: true }).must = true;
    }
    return up.length;
  };
  // the front windows with none in them
  V.bareWindows = (plan, role = 'window listings') => plan.windows.filter((w) => w.wall === 'front' && w.b - w.a >= 0.6 && w.head - Math.max(w.sill, CARDLOW) > 0.7 && !plan.pieces.some((p) => p.role === role && p.x > w.a && p.x < w.b));

  // an agent's desk and who sits at it: the agent at its front (-y), clients past it (+y)
  const station = (S, o = {}) => {
    const { L } = S, desk = tinted(S, S.make('agent desk', null, null, { w: o.w || 1.45, d: 0.68 })), ch = S.make('desk chair', null), cl = S.make('client chair', null), fd = L.fp(desk), a = L.fp(ch), c = L.fp(cl), dw = fd.mx[0] - fd.mn[0], dd = fd.mx[1] - fd.mn[1], cw = c.mx[0] - c.mn[0];
    const ya = -dd / 2 + 0.14 + a.mn[1], yb = dd / 2 + 0.09 - c.mn[1], lo = ya - a.mx[1], hi = o.end ? dd / 2 : yb + c.mx[1], n = o.clients || (dw >= 2 * cw + 0.06 ? 2 : 1), w = Math.max(dw, n * (cw + 0.05)) + 0.02, my = (lo + hi) / 2;
    // (x, y: the middle of all of it; t: the desk's turn; end: the client at its end, +1 or -1, not before it)
    const lay = (area, x, y, t, grp) => {
      const cs = Math.cos(t), sn = Math.sin(t), P = (u, v) => [x + cs * u - sn * (v - my), y + sn * u + cs * (v - my)], g = { group: grp, atWindow: true, in: area.room ? area.rect : null };
      const d = S.put(area, desk, ...P(-(fd.mn[0] + fd.mx[0]) / 2, -(fd.mn[1] + fd.mx[1]) / 2), t, 0, Object.assign({ role: 'agent desk' }, g)); if (!d) return null;
      if (!S.put(area, ch, ...P(0, ya), t + PI, 0, Object.assign({ role: 'desk chair' }, g))) return null;
      if (o.end) { if (!S.put(area, cl, ...P(o.end * (dw / 2 + 0.09 - c.mn[1]), 0.05), t - (o.end * PI) / 2, 0, Object.assign({ role: 'client chair' }, g))) return null; }
      else for (let i = 0; i < n; i++) if (!S.put(area, cl, ...P((i - (n - 1) / 2) * (cw + 0.08 + (dw - 2 * cw > 0.2 ? 0.08 : 0)), yb), t, 0, Object.assign({ role: 'client chair' }, g))) return null;
      // on it: what the agent works at, papers, pencils
      const z = d.spec.h + 0.002, side = S.rnd() < 0.5 ? 1 : -1, k = (S.gear = S.gear || S.pick(['monitor', 'monitor', 'laptop'])), on = (kind, u, more) => { const q = L.roll('homeoffice', 'modern', { kind: [kind], ...more }); S.put(area, q, ...P(u, dd / 2 - 0.03 - S.deep(q) / 2), t, z, { role: 'on the desk', on: d, sure: true, group: grp }); };
      on(k, side * dw * 0.14, { body: ['black'] }); on('papers', -side * (dw / 2 - 0.2)); on('pencils', side * (dw / 2 - 0.1));
      S.aim('an agent', ...P(0, ya), d, 0.85); S.aim('a client', ...P(o.end ? o.end * (dw / 2 + 0.4) : 0, o.end ? 0.05 : yb), d, 0.85);
      return d;
    };
    return { w: o.end ? dw + 2 * (0.09 + c.mx[1] - c.mn[1]) : w, d: hi - lo + 0.02, dd, dw, lo, hi, lay, seats: 1 };
  };
  const nextId = (S) => (S.sets.n = (S.sets.n || 0) + 1);
  // the sets of desks: one; two side by side with a screen between; two back to back, clients at the ends
  const oneDesk = (S, area, t0, o) => { const u = station(S, o); return { w: u.w, d: u.d, seats: 1, put: (x, y, turn) => S.attempt(() => { const d = u.lay(area, x, y, turn + t0, `agent ${area.id} ${nextId(S)}`); if (d) d.set = true; return !!d && passable(S); }) }; };
  const screened = (S, area, t0) => {
    const u = station(S, { w: 1.4 }), sc = S.make('desk screen', null, null, { w: Math.min(2, u.d * 0.82), h: 1.2 }), sd = S.deep(sc), W = 2 * u.w + sd + 0.06, dx = (u.w + sd) / 2 + 0.03;
    const spec = Object.assign({}, sc, { colors: Object.assign({}, sc.colors, { paint: shopPaint(S), wood: F.STAIN[S.wood] }) });
    return { w: W, d: u.d, seats: 2.2, put: (x, y, turn) => S.attempt(() => { const t = turn + t0, c = Math.cos(t), s = Math.sin(t), g = `agent ${area.id} ${nextId(S)}`; const a = u.lay(area, x - c * dx, y - s * dx, t, g), b = a && u.lay(area, x + c * dx, y + s * dx, t, g); if (!b || !S.put(area, spec, x, y, t + PI / 2, 0, { role: 'desk screen', group: g, atWindow: true })) return false; a.set = true; return passable(S); }) };
  };
  const paired = (S, area) => {
    const u = station(S, { end: 1 }), dy = u.d / 2 + 0.003;
    return { w: u.w, d: 2 * u.d + 0.01, seats: 2.2, put: (x, y, turn) => S.attempt(() => { const c = Math.cos(turn), s = Math.sin(turn), g = `agent ${area.id} ${nextId(S)}`, a = u.lay(area, x + s * dy, y - c * dy, turn, g), b = a && u.lay(area, x - s * dy, y + c * dy, turn + PI, g); if (!b) return false; a.set = true; return passable(S); }) };
  };
  const inner = (a, m = 0.06) => [a.rect[0] + m, a.rect[1] + m, a.rect[2] - m, a.rect[3] - m];
  // is it all still got to with what stands now: whatever is to be reached, every door off the floor, and
  // the areas not furnished yet? (asked as each thing is set down, so nothing has to be taken out after)
  // (what was cut off already, S.lost, is not held against what comes next: prune sees to it)
  const cutOff = (S) => {
    const reach = I.flood(I.grid(S.plan), S.plan.doors[0]), no = (l, f) => l.filter((q) => !f(q)).length;
    return no(S.plan.targets, (t) => reach(t.p[0], t.p[1], t.r || 0.2)) + no(S.plan.doors, (d) => d.wall !== 'inner' || reach(d.at[0], d.at[1], 0.55)) + no(S.plan.areas, (a) => a.inset || a.room || S.laid.has(a.id) || reach((a.rect[0] + a.rect[2]) / 2, (a.rect[1] + a.rect[3]) / 2, 0.5));
  };
  const passable = (S) => cutOff(S) <= (S.lost || 0);
  const tryKit = (S, ...q) => { let p = null; S.attempt(() => { p = kit(S, ...q); return !!p && passable(S); }) || (p = null); return p; };
  const officeFloor = (fn) => (S, area) => {
    S.ways = []; const ls = V.layoutsOf(S, area); (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); let r = null;
    for (const l of [ls, ls.slice().reverse(), ls]) if (S.attempt(() => { area.layout = l[0]; r = fn(S, area, l); return r && passable(S); })) return r;
    return false;
  };
  const desksBy = {
    'rows facing the door': (S, area) => rowsOf(S, area, oneDesk(S, area, PI)),
    'screens between': (S, area) => { const n = rowsOf(S, area, screened(S, area, PI)); return n && n + rowsOf(S, area, oneDesk(S, area, PI)); },
    'back to back': (S, area) => { const s = paired(S, area), g = gridOf(S, inner(area), s, 0.9, false, s); let n = 0; if (g) for (const [x, y] of g.spots) if (s.put(x, y, g.turn)) n++; return n && n + rowsOf(S, area, oneDesk(S, area, PI)); },
    'along the walls': (S, area) => {
      const u = station(S); let n = 0;
      for (const g of S.walls(area, false).filter((q) => q.side !== 'n' && q.len > u.w + 0.1).sort((p, q) => (p.side === 's') - (q.side === 's') || q.len - p.len)) for (const at = u.w / 2 + 0.05, k = Math.max(1, Math.floor((g.len - 0.1 + 0.55) / (u.w + 0.55))), step = (g.len - u.w - 0.1) / Math.max(1, k - 1), i = { v: 0 }; i.v < k; i.v++) {
        const x = k === 1 ? (g.a + g.b) / 2 : g.a + at + step * i.v, r = S.rect(g, x - u.w / 2, x + u.w / 2, 0.04, 0.04 + u.d);
        if (!shopFree(S, r, 0.35) || !S.clear(S.rect(g, x - u.w / 2, x + u.w / 2, 0.04 + u.d, 0.6 + u.d))) continue;
        if (S.attempt(() => { const d = u.lay(area, ...S.at(g, x, 0.05 + u.d / 2), g.ang + PI, `agent ${area.id} ${nextId(S)}`); if (d) d.set = true; return !!d && passable(S); })) n++;
      }
      return n && n + rowsOf(S, area, oneDesk(S, area, PI));
    },
  };
  desksBy['along the wall'] = desksBy['along the walls']; desksBy['one behind another'] = desksBy['rows facing the door'];
  const rowsOf = (S, area, s, gap = 0.85) => { const g = gridOf(S, inner(area), s, gap, false, s, [0]); let n = 0; if (g) for (const [x, y] of g.spots) if (s.put(x, y, 0)) n++; return n; };
  const copies = (S, areas) => { if (!S.L.pieces.some((p) => p.role === 'copier')) for (const a of areas) if (tryKit(S, a, S.shuffle(S.walls(a)).sort((p, q) => (p.side === 'n') - (q.side === 'n')), 'copier', [S.make('copier', null), S.make('copier', null, { look: ['tower', 'cabinet'] })], { front: 0.6 })) break; };
  const agentDesks = officeFloor((S, area, ls) => {
    // (a place with no corner for copying: the copier has its wall before the desks take the floor)
    if (!S.plan.areas.some((a) => a.kind === 'copy corner')) copies(S, [area]);
    let n = 0;
    for (const l of ls) if ((n = desksBy[l](S, area))) { area.layout = l; break; }
    // (no floor for two clients and a wide desk: one, turned as it fits)
    if (!n) for (const o of [{ clients: 1, w: 1.25 }, { clients: 1, w: 1.1 }]) for (const gap of [0.7, 0.3]) for (const t of [PI, 0, PI / 2, -PI / 2]) if (!n) { const s = oneDesk(S, area, t, o), q = Math.abs(Math.abs(t) - PI / 2) < 0.1 ? { w: s.d, d: s.w } : s; for (const [x, y, turn] of pairs(S, inner(area, 0.03), q, gap, [])) if (!turn && s.put(x, y, 0)) n++; if (n) area.layout = ls.find((l) => /rows|behind/.test(l)) || ls[0]; }
    // files along what wall is left
    if (n) for (let i = 0; i < Math.min(4, Math.ceil(n / 2)); i++) tryKit(S, area, S.walls(area).sort((p, q) => p.len - q.len), 'filing cabinet', filer(S), { front: 0.6 });
    return n;
  });
  // banks: the tellers' own side shut off, the vault behind it
  const agency = (S) => !!(S.def.extras || {})['window listings'];
  const tellers = officeFloor((S, area, [layout]) => {
    area.layout = layout; const pods = /pods/.test(layout), mk = (w) => fixture(S, 'teller counter', null, { w: Math.max(1.5, w), d: 0.88 }), o = { obj: 'teller counter', mk, lo: 1.55, most: Math.min(7.2, 2.4 + (S.W * S.D) / 38), doors: ['cash room', 'hall', 'break room'], shut: true, window: 'bank' };
    const r = (pods && staffLine(S, area, Object.assign({ unit: 1.6, gap: 0.42 }, o))) || staffLine(S, area, o); if (!r) return false;
    // (velvet rope or belts to wait between, a metre and more before the line; doubled where the hall is deep)
    for (const v of [1.25, 2.35]) for (const w of [Math.min(3, (r.u1 - r.u0) * 0.6), 1.3]) { const sp = fixture(S, 'queue ropes', null, { w }); if (S.wide(sp) > r.u1 - r.u0 + 0.6) continue; const c = S.at(r.g, (r.u0 + r.u1) / 2 + (v > 2 ? 0.5 : 0), r.v1 + v), own = S.plan.areas.find((q) => !q.inset && !q.room && c[0] > q.rect[0] && c[0] < q.rect[2] && c[1] > q.rect[1] && c[1] < q.rect[3]); if (own && S.attempt(() => S.put(own, sp, c[0], c[1], r.g.ang, 0, { role: 'queue ropes', gap: 0.7 }) && passable(S))) break; }
    return true;
  });
  const boxes = (S) => (w) => fixture(S, 'deposit boxes', null, { w, d: 0.5, h: Math.min(2.3, S.H - 0.3) });
  const bankVault = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), d = S.plan.doors.find((q) => q.vault && q.into === area.id); if (!d) return false;
    const v = d.vault, metal = S.mood.metal === 'brass' ? 'brass' : 'steel', sp = S.make('vault door', null, { metal: [metal] }, { w: v.w, d: v.d, h: v.h }), b = S.L.fp(sp).mx[1], p = S.put(area, sp, v.at[0] + v.out[0] * b, v.at[1] + v.out[1] * b, v.turn, 0, { role: 'vault door', sure: true }); p.must = true; for (const q of S.plan.doors) if (q.leaf && q.into === area.id) q.leaf = Object.assign({}, q.leaf, { metal });
    S.aim('the vault door', ...[0, 1].map((i) => v.at[i] + v.out[i] * (F.VAULT_WALL + 0.6)), null, 0.4);
    const shelves = (n) => { for (let i = 0; i < n; i++) if (!kits(S, area, 'vault shelves', (w) => S.make('vault shelves', area, null, { w }), [1.2, 0.95], [0.6, 0.45])) break; }; let n = 0;
    const put = (most) => { for (; n < most; n++) if (!kits(S, area, 'deposit boxes', boxes(S), [2.4, 2.0, 1.6, 1.3, 1.1, 0.9], [0.75, 0.6], !n)) break; };
    if (/shelves/.test(layout)) { put(1); shelves(2); } put(5); if (!n) return false; if (m2Of(area) > 9) { const t2 = S.make('vault table', area), c = central(S, area, single(S, area, () => [t2, 'vault table']), 0.75); void c; } shelves(1); return true;
  };
  const cashRoom = shopRoom('cash bench', (S, area) => { for (let i = 0; i < 2; i++) kits(S, area, 'filing cabinet', () => filer(S), [0], 0.5); kits(S, area, 'copier', () => S.make('copier', null), [0], 0.55); kits(S, area, 'cash bench', (w) => fixture(S, 'cash bench', null, { w }), [1.5, 1.25], 0.7); });
  const cashMachines = officeFloor((S, area, [layout]) => {
    const mk = () => fixture(S, 'cash machine'), most = 1 + (S.W * S.D > 90) + (S.W * S.D > 170); let n = 0; const W = /corner/.test(layout) ? S.walls(area).sort((p, q) => p.len - q.len) : longer(S, area);
    for (const f of [0.95, 0.75, 0.6]) for (let i = n; i < most; i++) if (tryKit(S, area, W, 'cash machine', mk(), { front: f, must: true, step: 0.2 })) n++; if (!n) for (const g of [0.8, 0.6]) n = n || (placed(S, area, single(S, area, () => [mk(), 'cash machine']), [g], byWall(area)) ? 1 : 0); return n;
  });
  const bankingHall = officeFloor((S, area, [layout]) => {
    const mk = () => [fixture(S, 'check desk'), 'check desk'], s = single(S, area, mk), side = /side/.test(layout); let r = null; for (const g of [1.1, 0.9, 0.7, 0.55]) r = r || (side ? placed(S, area, s, [g], (x, y, a, w, d) => Math.min(x - w - area.rect[0], area.rect[2] - x - w) + Math.abs(y - (area.rect[1] + area.rect[3]) / 2) * 0.3) : central(S, area, s, g)); if (!r) return false;
    if ((S.def.extras || {}).rug && S.rnd() < 0.5) under(S, area, r.x, r.y, r.t ? PI / 2 : 0, 2.8, 2.0); if (m2Of(area) > 45) spread(S, area, s, 2.6, { max: Math.floor(m2Of(area) / 45) }); return true;
  });
  // (the floor left in a bank: somewhere to wait, a rug, a screen, who works there's files)
  const bankRest = (S) => {
    const X = S.def.extras || {}, open = S.plan.areas.filter((a) => !a.inset && !a.room); S.ways = []; S.lost = cutOff(S);
    for (const a of open) { if (['reception', 'sitting area'].includes(a.kind)) across(S, a); else if (a.kind === "bankers' desks") { const s = oneDesk(S, a, PI, { w: 1.3 }); for (const [x, y, t2] of pairs(S, inner(a), s, 0.8, [])) if (!t2) s.put(x, y, 0); } }
    // (a big hall has more of its people out on the floor, by its walls, a client's two chairs before each)
    for (const a of open.filter((q) => q.kind === 'banking hall')) { let k = Math.round(m2Of(a) / 17); const s = oneDesk(S, a, PI, { w: 1.4 }), one = Object.assign({}, s, { put: (...q) => { if (k <= 0) return null; const p = s.put(...q); if (p && passable(S)) { k--; return p; } return null; } }); for (const g of [1.1, 0.85]) for (let i = 0; i < 6 && k > 0; i++) if (!placed(S, a, one, [g], byWall(a))) break; }
    copies(S, open.filter((a) => a.kind === "bankers' desks" || a.kind === 'reception'));
    for (const a of open.filter((q) => q.kind === 'banking hall' || q.kind === 'teller line')) { let k = Math.floor(m2Of(a) / 22); const c = clubs(S, a); for (const [x, y, t2] of pairs(S, within(a, 0.1), c, 1.0, [])) if (k > 0 && S.attempt(() => c.put(x, y, t2) && passable(S))) k--; for (let i = 0; i < 1 + m2Of(a) / 40; i++) tryKit(S, a, S.walls(a, false).filter((g) => g.len > 1.6), 'bench', S.make('bench', a), { front: 0.8, atWindow: true }); }
    for (const [role, sp] of [['wall bookcase', () => [2, 1].map((n) => caseOf(S, 'wall', { bays: n + 0.01, bayW: 0.85, height: Math.min(S.caseH || 2.1, 2.1) }))], ['sideboard', () => [1.6, 1.2].map((w) => tinted(S, S.make('sideboard', null, null, { w })))], ['filing cabinet', () => filer(S)]]) for (const a of open.filter((q) => ["bankers' desks", 'sitting area', 'reception'].includes(q.kind))) { caseOf(S, 'wall'); tryKit(S, a, longer(S, a), role, sp(), { front: 0.55 }); }
    if (X.screen && S.rnd() < X.screen) for (const a of open) if (oneGame.screen(S, a)) break; S.ways = reroute(S) || [];
  };
  const filer = (S) => S.make('filing cabinet', null, { drawers: S.filer || (S.filer = [S.pick(['lateral2', 'lateral3', 'three', 'four'])]) });
  const reception = (S, area) => {
    (S.laid = S.laid || new Set()).add(area.id);
    if (!desk(S, area, false)) return false;
    const c = S.L.pieces.find((p) => p.role === 'front desk' && p.area === area.id), cs = Math.cos(c.a), sn = Math.sin(c.a), P = (u, v) => [c.x + cs * u - sn * v, c.y + sn * u + cs * v], len = S.wide(c.spec), dep = c.spec.depth, on = (kind, u, v, z, a) => S.put(area, S.L.roll('homeoffice', 'modern', { kind: [kind], body: ['black'] }), ...P(u, v), a, z, { role: 'on the desk', on: c, sure: true });
    on('laptop', -len * 0.12, 0.09, F.RECEPTION_TOP + 0.002, c.a + PI); on('papers', len * 0.26, 0.17, F.RECEPTION_TOP + 0.002, c.a + PI); on('pencils', len * 0.32, -dep / 2 + 0.16, c.spec.height + 0.002, c.a);
    // its chair, if there is still a way in behind
    const ch = S.make('desk chair', null), f = S.L.fp(ch), back = S.plan.targets.find((t) => t.of === c && /behind/.test(t.what)), was = [back.p, back.r];
    if (!S.attempt(() => { const y = dep / 2 - 0.1 - f.mn[1], q = S.put(area, ch, ...P(-len * 0.12, y), c.a, 0, { role: 'desk chair', group: c.group = 'front desk ' + area.id, sure: true }); if (!q) return false; back.p = P(-len * 0.12, y); back.r = 0.85; return S.L.pieces.every((o) => o === q || o === c || o.on === c || o.z0 > 1.2 || o.flat || !over(o.rect, q.rect)) && reached(S, [[...back.p, back.r]]); })) [back.p, back.r] = was;
    return true;
  };
  // where clients wait: chairs by the wall with a table and lamp; a sofa with its table; or two chairs
  // across a table
  const sofaSet = (S, area) => {
    const so = S.make('sofa', area), tb = S.make('low table', area, { shape: ['rectangle'] }), sw = S.wide(so), sd = S.deep(so), td = S.deep(tb), W = Math.max(sw, S.wide(tb));
    for (const g of S.shuffle(S.walls(area, false))) for (const u of [(g.a + g.b) / 2, ...range(g.a + W / 2 + 0.04, g.b - W / 2 - 0.04, 0.2)]) if (u - W / 2 >= g.a && u + W / 2 <= g.b && S.attempt(() => {
      const v = 0.08 + sd + 0.34 + td; if (!shopFree(S, S.rect(g, u - W / 2, u + W / 2, 0.03, v)) || !S.clear(S.rect(g, u - W / 2, u + W / 2, v, v + 0.45))) return false;
      const o = { group: 'wait ' + area.id, atWindow: true }, a = S.onWall(area, g, u, so, Object.assign({ role: 'sofa', off: 0.07 }, o)), f = S.L.fp(tb), t = a && S.put(area, tb, ...S.at(g, u, v - td / 2), g.ang, 0, Object.assign({ role: 'low table' }, o));
      if (!t) return false;
      a.must = true; S.aim('the sofa', ...S.at(g, u, 0.08 + sd + 0.17), a, 0.9); void f;
      const rg = S.make('rug', area, { kind: ['medium'] }, { w: Math.min(2.4, sw + 0.3), d: 1.5 }), p = S.at(g, u, 0.4 + sd), hx = (g.ax ? S.wide(rg) : S.deep(rg)) / 2, hy = (g.ax ? S.deep(rg) : S.wide(rg)) / 2;
      if (inside([p[0] - hx, p[1] - hy, p[0] + hx, p[1] + hy], area.rect)) S.put(area, rg, p[0], p[1], g.ang, 0.002, { role: 'rug', group: o.group, sure: true });
      return true;
    })) return 1;
    return 0;
  };
  const across = (S, area, max = 1) => { const s = clubs(S, area); let n = 0; for (const [x, y, turn] of pairs(S, inner(area), s, 0.55, [])) if (n < max && S.attempt(() => s.put(x, y, turn) && passable(S))) n++; return n; };
  const sitting = officeFloor((S, area, [l]) => {
    const m2 = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]), sofa = m2 > 7 && S.rnd() < 0.6;
    const by = { 'by the window': () => (sofa && sofaSet(S, area)) || seat(S, area, 2), 'round a table': () => across(S, area) };
    const n = by[l]() || by[l === 'round a table' ? 'by the window' : 'round a table']();
    if (n && m2 > 9) across(S, area);
    return n;
  });
  // a stretch of wall to stand and look at: the map of the town, a pin at every home, and pictures of homes
  // in two rows beside it
  const listingsWall = officeFloor((S, area, [l]) => {
    const T0 = 1.56, walls = S.walls(area).filter((g) => g.len > 1.15).sort((a, b) => b.len - a.len);
    for (const g of walls) for (const mw of [1.6, 1.3, 1.02]) if (mw < g.len - 0.1 && S.attempt(() => {
      const map = S.make('listings map', null, null, { w: mw, h: mw * 0.68 }), W = S.wide(map), end = /end/.test(l), s = S.rnd() < 0.5 ? 1 : -1, u = end && g.len > mw + 0.3 ? (s > 0 ? g.a + W / 2 + 0.12 : g.b - W / 2 - 0.12) : (g.a + g.b) / 2;
      const p = S.onWall(area, g, u, map, { role: 'listings map', z: T0 - map.h / 2, off: 0, hung: true, free: true }); if (!p) return false;
      p.must = true; const fr = S.rect(g, u - W / 2, u + W / 2, 0.08, 0.75); if (!S.clear(fr)) return false; S.keep.push(fr); S.aim('the map', ...S.at(g, u, 0.5), p, 0.4);
      const pw = 0.56; let n = 0;
      for (const [g2, a, b] of [[g, g.a + 0.06, u - W / 2 - 0.1], [g, u + W / 2 + 0.1, g.b - 0.06], ...S.walls(area).filter((q) => q !== g).map((q) => [q, q.a + 0.1, q.b - 0.1])]) { const k = Math.min(3, Math.floor((b - a + 0.1) / (pw + 0.1))); for (let i = 0; i < k; i++) for (const z of [T0 + 0.27, T0 - 0.27]) { const q = homePic(S, { w: pw, h: 0.46 }); if (S.onWall(area, g2, a + ((b - a) * (i + 0.5)) / k, q, { role: 'home picture', z: z - q.h / 2, off: 0, hung: true, free: true })) n++; } }
      return n >= 2;
    })) { brochures(S, area); return true; }
    return false;
  });
  const brochures = (S, area) => { if (S.leaflets || S.rnd() >= ((S.def.extras || {})['brochure stand'] || 0)) return; const p = tryKit(S, area, S.walls(area), 'brochure stand', S.make('brochure stand', null), { front: 0.6 }); if (p) { S.leaflets = true; S.keep.push(p.front); } };
  // a table to meet round, as long as its floor takes, its chairs round it
  const wallScreen = (S, area, o = {}) => { const sp = S.make('listings screen', null, null, { w: 1.2 }), g = S.walls(area).filter((q) => q.len > S.wide(sp) + 0.1 && (!o.ax || (q.ax ? 'x' : 'y') !== o.ax)).concat(S.walls(area).filter((q) => q.len > S.wide(sp) + 0.1)); for (const w of g) for (const d of [0, 0.3, -0.3]) if (S.onWall(area, w, (w.a + w.b) / 2 + d, sp, { role: 'listings screen', z: 1.2, off: 0, hung: true, free: true })) return true; return false; };
  const meetAt = (S, area, ls) => {
    const [X0, Y0, X1, Y1] = area.rect, w = X1 - X0, d = Y1 - Y0, long = w >= d, len = long ? w : d, wid = long ? d : w, ch = S.make('meeting chair', area), f = S.L.fp(ch), out = f.mx[1] - f.mn[1] - 0.16, cw = f.mx[0] - f.mn[0], reach = area.room ? reachIn(S, area) : null;
    const lay = (sp, chairs, W, D) => { for (const m of [0.55, 0.42, 0.3]) for (const [e, h] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) if (S.attempt(() => {
      const c = [(X0 + X1) / 2 + (long ? e : h), (Y0 + Y1) / 2 + (long ? h : e)], t = long ? 0 : PI / 2, g = { group: 'meet ' + area.id, atWindow: true }, hx = (long ? W : D) / 2 + out + 0, hy = (long ? D : W) / 2 + out, r = [c[0] - hx, c[1] - hy, c[0] + hx, c[1] + hy];
      if (!inside(r, area.rect) || !shopFree(S, r, m)) return false;
      const tb = S.put(area, sp, c[0], c[1], t, 0, Object.assign({ role: 'meeting table' }, g)); if (!tb) return false;
      let n = 0; for (const [u, v, a] of chairs) if (S.put(area, ch, c[0] + Math.cos(t) * u - Math.sin(t) * v, c[1] + Math.sin(t) * u + Math.cos(t) * v, a + t, 0, Object.assign({ role: 'meeting chair' }, g))) n++;
      if (n < chairs.length) return false;
      S.put(area, S.L.roll('homeoffice', 'modern', { kind: ['papers'] }), c[0], c[1], t + 0.3, sp.h + 0.002, { role: 'on the desk', on: tb, sure: true, group: g.group });
      if (!area.room) { tb.set = true; return true; }
      tb.must = true; S.aim('the meeting table', c[0], c[1], tb, Math.hypot(hx, hy) + 0.35);
      return reach(boxOf([[c[0] - 0.1, c[1] - 0.1, c[0] + 0.1, c[1] + 0.1]])) || S.plan.targets.length > 0;
    })) return true; return false; };
    const round = () => { for (const W of [1.35, 1.2, 1.05]) { if (W + 2 * out > wid - 0.5) continue; const sp = tinted(S, S.make('meeting table', area, { look: ['round'] }, { w: W, d: W })), k = W > 1.3 ? 6 : 4, r = W / 2 + 0.0 - f.mn[1] - 0.16, cs = Array.from({ length: k }, (_, i) => { const q = (i / k) * 2 * PI + (k === 4 ? PI / 4 : 0); return [Math.cos(q) * r, Math.sin(q) * r, q - PI / 2]; }); if (lay(sp, cs, W, W)) return true; } return false; };
    const table = () => { for (const D of [1.15, 1.0, 0.9]) for (const ends of [1, 0]) for (let W = Math.min(3.2, Math.floor((len - 1.0 - ends * 2 * out) * 10) / 10); W >= 1.5; W -= 0.3) { if (D + 2 * out > wid - 0.4) continue; const sp = tinted(S, S.make('meeting table', area, { look: S.mood.long || ['racetrack', 'boat', 'legs'] }, { w: W, d: D })), k = Math.max(2, Math.floor((W - 0.3) / (cw + 0.14))), v = D / 2 - f.mn[1] - 0.16, cs = []; for (let i = 0; i < k; i++) for (const s of [-1, 1]) cs.push([(i - (k - 1) / 2) * ((W - 0.3) / k), s * v, s < 0 ? PI : 0]); if (ends) for (const s of [-1, 1]) cs.push([s * (W / 2 - f.mn[1] - 0.16), 0, s < 0 ? PI / 2 : -PI / 2]); if (lay(sp, cs, ends ? W : W - 2 * out, D)) return true; } return false; };
    for (const l of ls) if (/round/.test(l) ? round() : table()) { area.layout = l; return long ? 'y' : 'x'; }
    return null;
  };
  const meetingTable = officeFloor((S, area, ls) => { const m = meetAt(S, area, ls); if (m && agency(S) && S.rnd() < 0.5) wallScreen(S, area); return !!m; });
  const meetingRoom = (S, area) => {
    const ax = meetAt(S, area, V.layoutsOf(S, area)); if (!ax) return false;
    if (agency(S) && S.rnd() < 0.8) wallScreen(S, area, { ax: ax === 'y' ? 'x' : 'y' });
    kit(S, area, S.shuffle(S.walls(area)), 'sideboard', [1.5, 1.2].map((w) => { const q = S.make('sideboard', null, null, { w }); return tinted(S, q); }), { front: 0.4 });
    return true;
  };
  // an agent's own room: the desk out from a wall, the agent's back to it, clients by the door
  const privateOffice = (S, area) => {
    const ls = V.layoutsOf(S, area), door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), reach = reachIn(S, area), wide = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]);
    const toDoor = (g) => { const m = S.at(g, (g.a + g.b) / 2, 0); return door ? (m[0] - door.at[0]) * -g.n[0] + (m[1] - door.at[1]) * -g.n[1] : 0; };
    for (const l of ls) for (const o of [{ w: 1.45 }, { w: 1.3 }, { w: 1.2, clients: 1 }, { w: 1.1, clients: 1 }]) {
      const u = station(S, o), walls = S.walls(area, false).filter((g) => g.len > 1).sort((a, b) => (/facing/.test(l) ? toDoor(b) - toDoor(a) : Math.abs(toDoor(a)) - Math.abs(toDoor(b)))).slice(0, 2);
      for (const g of walls) for (const v of [0.35, 0.2, 0.06]) { const lo = area.rect[g.ax ? 0 : 1] + u.w / 2 + 0.03, hi = area.rect[g.ax ? 2 : 3] - u.w / 2 - 0.03, c = (lo + hi) / 2; for (const x of [c, lo, hi, ...range(lo, hi, 0.2)]) if (hi >= lo && S.attempt(() => {
        const d = u.lay(area, ...S.at(g, x, v + u.d / 2), g.ang + PI, 'agent ' + area.id); if (!d) return false; d.must = true;
        const p = S.at(g, x, v + u.d + 0.3); return reach([p[0] - 0.05, p[1] - 0.05, p[0] + 0.05, p[1] + 0.05]);
      })) {
        area.layout = l; const W = S.walls(area).sort((a, b) => a.len - b.len);
        if (wide > 8.5 && S.rnd() < 0.7) { caseOf(S, 'wall'); kit(S, area, W, 'wall bookcase', [2, 1].map((n) => caseOf(S, 'wall', { bays: n + 0.01, bayW: 0.85, height: Math.min(S.caseH, 2.1) })), { front: 0.5 }); }
        kit(S, area, W, 'filing cabinet', filer(S), { front: 0.5 });
        return true;
      } }
    }
    return false;
  };
  const copyCorner = officeFloor((S, area) => {
    const W = S.walls(area).sort((a, b) => b.len - a.len), at = area.layout === 'corner' ? W.slice().reverse() : W;
    const p = kit(S, area, at, 'copier', [S.make('copier', null), S.make('copier', null, { look: ['tower', 'cabinet'] })], { must: true }); if (!p) return false;
    S.keep.push(p.front); for (let i = 0; i < 4; i++) if (!tryKit(S, area, W, 'filing cabinet', filer(S), { front: 0.55 })) break;
    return true;
  });
  const breakRoom = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const W = wallOrder(S, area, area.layout), k = kit(S, area, W, 'kitchenette', sizes(S, 'kitchenette', null, null, [2.4, 1.8, 1.5, 1.2]), { must: true }) || kit(S, area, W, 'kitchenette', sizes(S, 'kitchenette', null, null, [1.5, 1.2]), { must: true, front: 0.65 });
    if (!k) return false;
    kit(S, area, W, 'mini fridge', S.L.roll('office', 'breakroom', { kind: ['minifridge'] }), { front: 0.5 });
    S.keep.push(k.front); floorSets(S, area, area.rect, { order: ['four', 'round four', 'two'], gaps: [0.5, 0.4] });
    return true;
  };
  // the floor no area took up: another desk, chairs to wait on; a fireplace now and then; the ways through
  const officeRest = (S) => {
    const open = S.plan.areas.filter((a) => !a.inset && !a.room);
    for (const a of S.shuffle(open.filter((q) => ['sitting area', 'reception', 'agent desks'].includes(q.kind)))) S.attempt(() => { hearth(S, a); return passable(S); });
    for (const a of open) { if (a.kind === 'agent desks') { const s = oneDesk(S, a, PI, { w: 1.3 }); for (const [x, y, t] of pairs(S, inner(a), s, 0.8, [])) if (!t) s.put(x, y, 0); } else if (a.kind === 'reception' && !S.plan.areas.some((q) => q.kind === 'sitting area')) S.attempt(() => seat(S, a, 2) && passable(S)) || across(S, a); else if (['reception', 'sitting area'].includes(a.kind)) across(S, a); }
    // (floor left big enough for a desk and its clients is one more agent's, whatever area it was)
    S.lost = cutOff(S);
    // (no lanes held for it: each set stands only if all is still got to, passable)
    S.ways = [];
    // (every office copies)
    copies(S, open.slice().sort((p, q) => (p.kind === 'reception') - (q.kind === 'reception')));
    const desks = open.find((a) => a.kind === 'agent desks');
    if (desks) for (const [o, gap] of [[{}, 0.8], [{ w: 1.3 }, 0.62], [{ w: 1.2, clients: 1 }, 0.62]]) { const s = oneDesk(S, desks, PI, o), all = [Math.min(...open.map((a) => a.rect[0])) + 0.06, Math.min(...open.map((a) => a.rect[1])) + 0.06, Math.max(...open.map((a) => a.rect[2])) - 0.06, Math.max(...open.map((a) => a.rect[3])) - 0.06]; for (const [x, y, t] of pairs(S, all, s, gap, [])) if (open.some((a) => inside([x - 0.1, y - 0.1, x + 0.1, y + 0.1], a.rect))) s.put(x, y, t && x > S.W / 2 ? -t : t); }
    for (const a of open) brochures(S, a);
    // (its long bare walls hold shelves, a sideboard, more files)
    caseOf(S, 'wall');
    const store = S.shuffle([['wall bookcase', () => [2, 1].map((n) => caseOf(S, 'wall', { bays: n + 0.01, bayW: 0.85, height: Math.min(S.caseH, 2.1) }))], ['sideboard', () => [1.6, 1.2].map((w) => tinted(S, S.make('sideboard', null, null, { w })))], ['filing cabinet', () => filer(S)]]);
    let most = Math.ceil((S.W * S.D) / 28);
    for (const [role, sp] of store) for (const a of S.shuffle(open.filter((q) => ['agent desks', 'sitting area', 'meeting table'].includes(q.kind)))) if (most > 0 && tryKit(S, a, S.walls(a).filter((g) => g.side !== 'n').sort((p, q) => q.len - p.len), role, sp(), { front: 0.55 })) most--;
    if (!S.L.pieces.some((p) => p.role === 'filing cabinet' || p.role === 'copier')) for (const a of open) if (tryKit(S, a, S.walls(a), 'filing cabinet', filer(S), { front: 0.55 })) break;
    S.ways = reroute(S) || [];
  };

  // which layout an area takes: rolled, the type's own list where it has one, never the last same area's
  // ---- boat yards and garages: boat repair, boat builder, boat storage, auto garage ---------------------------------------
  // (what rolls in, a boat or a car, is never drawn here: its room is, in plan.stands [{what, rect, a, z: how high it stands}])
  // (one model of a thing in a place, what is on it or in it its own each time)
  const nthOf = (S, obj, fix, key) => (w) => { const q = stocked(S.make(obj, null, fix || null, w ? { w } : null, key || ''), nth(S)); return q.colors && q.colors.seed != null ? Object.assign({}, q, { colors: Object.assign({}, q.colors, { seed: (q.colors.seed * 31 + nth(S) * 7919) % 1000000007 }) }) : q; };
  const yardArea = (fn) => (S, area) => { S.windowed = true; S.ways = []; (S.laid = S.laid || new Set()).add(area.id); S.lost = cutOff(S); area.layout = V.layoutsOf(S, area)[0]; return fn(S, area, area.layout, m2Of(area)); };
  const PIPED = ['shop sink', 'lockers', 'eyewash', 'exhaust wall', 'flammables cabinet', 'air compressor']; // (never out on the floor)
  // one of a thing on a wall, else out on the floor: ws its widths to try, the widest first
  const stick = (S, area, obj, ws = [0], o = {}) => {
    const mk = o.mk || nthOf(S, obj, o.fix, o.key), low = S.L.fp(mk(ws[0])).mx[2] < 1.15 ? S.walls(area, false).sort((a, b) => b.len - a.len) : null, W = low ? (o.end ? low.slice().reverse() : low) : o.end ? longer(S, area).reverse() : longer(S, area); // (a bench goes under the windows)
    for (const front of [].concat(o.front || [0.9, 0.7, 0.55])) for (const w of ws) { const p = tryKit(S, area, W, obj, mk(w), Object.assign({ front, must: !!o.must }, o.put)); if (p) return p; }
    if ((o.floor || o.must) && !PIPED.includes(obj)) { const p = atFloor(S, area, () => [mk(ws[ws.length - 1]), obj], o.gaps || [0.8, 0.65, 0.5, 0.35]); if (p) { p.must = !!o.must; return p; } }
    return null;
  };
  const some2 = (S, area, l) => { for (const [obj, ws, o] of l) stick(S, area, obj, ws, Object.assign({ front: [0.8, 0.6] }, o)); };
  // what is left of its walls, full: l [[object, least wide, most wide]], turn and turn about
  const walled2 = (S, area, l, deep = 0.8, front = 0.75) => wallsOf(S, area, mixBays(...l.map(([obj, lo, hi]) => bays((w) => [nthOf(S, obj)(w), obj], lo, hi))), { deep, front, what: 'the racks' });
  const across1 = (area) => Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]);
  const isles = (S, area, obj, w, gap, max) => spread(S, area, backs(S, area, () => nthOf(S, obj)(w), obj), gap, { max });
  const inBay = (S, area) => S.plan.doors.filter((d) => d.kind === 'bay' && d.x > area.rect[0] && d.x < area.rect[2]);
  // room kept for what rolls in: turned a, the floor of it held
  const roomFor = (S, what, x, y, w, d, z = 0, on = null, a = 0) => { const rect = [x - w / 2, y - d / 2, x + w / 2, y + d / 2].map((v) => +v.toFixed(3)); if (!on && !S.clear(rect, null, { gap: 0.4 })) return null; (S.plan.stands = S.plan.stands || []).push({ what, rect, a, z }); if (!on) S.keep.push(rect); return rect; };
  // a bay's lanes: the first in line with its door, others beside it, as many as w wide ones go
  const bayLanes = (S, area, w, gap = 0.95) => { const [x0, , x1] = area.rect, d = inBay(S, area)[0], n = Math.max(1, Math.min(3, Math.floor((x1 - x0 - 0.9) / (w + gap)))), c = d ? d.x : (x0 + x1) / 2; if (n === 1) return [Math.max(x0 + w / 2 + 0.75, Math.min(x1 - w / 2 - 0.75, c))]; const p = Math.min((x1 - x0) / n, w + 1.05), m = (x0 + x1) / 2, l = Array.from({ length: n }, (_, i) => m + p * (i - (n - 1) / 2)); // (side by side down the middle: the walls their racks')
     return l.sort((a, b) => Math.abs(a - c) - Math.abs(b - c)); };
  // what stands lengthwise in a bay: spec made for a length, put with its middle at x, y
  const along2 = (S, area, sp, role, x, y, turn, o) => S.attempt(() => { const p = stood(S, area, sp, role, x, y, turn, Object.assign({ in: area.rect, gap: 0.5 }, o)); return p && passable(S) ? p : null; });
  const bayRest = (S, area, l) => { for (let i = 0; i < 3; i++) for (const [obj, ws, o] of l) if (!stick(S, area, obj, ws, Object.assign({ front: [0.8] }, o)) && !i) continue; };

  const hullBay = yardArea((S, area, layout, m2) => {
    const [x0, y0, x1, y1] = area.rect, top = y1 - 0.85, low = y0 + 1.5, run = top - low, xs = bayLanes(S, area, 2.5); let n = 0;
    const hull = (x, y, d) => { for (const e of [0, 0.15, -0.15, 0.35, -0.35]) for (const l of [d, d - 0.6, d - 1.2]) { if (l < 4.2) continue; const sp = S.make('boat on stands', null, null, { d: l, w: 2.4 }), p = along2(S, area, sp, 'boat on stands', x + e, y, 0); if (p) { p.must = !n++; const f = S.L.fp(sp); roomFor(S, 'boat', x + e, y, 2.5, l + 0.6, f.mx[2], p); return p; } } return null; };
    const two = /two/.test(layout) && run >= 9.6;
    xs.forEach((x, i) => {
      if (two || (i && run > 9.6)) { const d = Math.min(7.6, (run - 1.1) / 2); hull(x, top - d / 2, d); hull(x, low + d / 2, d); return; }
      const d = Math.min(7.6, run), left = run - d; hull(x, top - d / 2, d);
      // (a boat on its trailer just inside the door, where there is floor for one)
      if (left > 5.2) roomFor(S, 'boat on a trailer', x, low + (left - 0.9) / 2, 2.4, Math.min(6.6, left - 0.9)); else if (left > 2.6) atFloor(S, area, () => [nthOf(S, 'shop crane')(0), 'shop crane'], [0.7]);
    });
    if (!n) return false;
    if (m2 > 60) stick(S, area, 'shop crane', [0], { front: 0.7, floor: true, gaps: [0.6] });
    const h = S.L.pieces.find((p) => p.role === 'boat on stands' && p.area === area.id); if (h) for (const e of [0.6, 0.3, 0.1]) if (S0.hang(S, area, nthOf(S, 'overhead hoist')(0), h.x, h.y + (h.rect[3] - h.rect[1]) * (e - 0.35), 0, 'overhead hoist')) break;
    panel(S, area); bayRest(S, area, [['work staging', [0]], ['tool cabinet', [0]]]); walled2(S, area, [['storage rack', 0.9, 1.4], ['tool board', 0.85, 1.6]], 0.75, 0.7); return true;
  });
  const buildBay = yardArea((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, low = y0 + 1.5, top = y1 - 0.8, mk = { hull: (d) => S.make('hull in frame', null, null, { w: d }), strongback: (d) => S.make('strongback', null, null, { w: d }) }, role = { hull: 'hull in frame', strongback: 'strongback' }, n = {}, xs = bayLanes(S, area, 1.75, 1.0);
    const one = (k, x, y, room) => { for (const l of [Math.min(room, k === 'hull' ? 5.6 : 5.0), Math.min(room, 4.2), 3.7, 3.3]) for (const e of [0, 0.25, -0.25, 0.5, -0.5]) { if (l > room + 0.01) continue; const p = along2(S, area, mk[k](l), role[k], x + e, y, PI / 2); if (p) { p.must = !n[k]; n[k] = (n[k] || 0) + 1; return p; } } return null; };
    const run = top - low, rows = Math.max(1, Math.floor((run + 1) / 5.6)), step = run / rows, order = /strongback/.test(layout) ? ['strongback', 'hull'] : ['hull', 'strongback'];
    // (one lane and one row: the frame over by one wall, the strongback at the end of it)
    let i = 0; for (const x of xs) for (let r = rows - 1; r >= 0; r--) one(order[i++ % 2], x, low + step * (r + 0.5), step - 0.9);
    for (const k of order) if (!n[k]) for (const len of [4.6, 3.8, 3.3]) { if (n[k]) break; const set = { w: len + 0.02, d: (k === 'hull' ? 1.7 : 0.75), seats: 1, put: (x, y, t) => { const p = stood(S, area, mk[k](len), role[k], x, y, t, { in: area.rect }); if (p) { p.must = true; n[k] = 1; } return p; } }; for (const g of [0.7, 0.5]) if (!n[k]) placed(S, area, set, [g], byWall(area)); }
    if (!n.hull || !n.strongback) return false;
    const h = S.L.pieces.find((p) => p.role === 'hull in frame' && p.area === area.id); for (const e of [0, 0.8, -0.8]) if (S0.hang(S, area, nthOf(S, 'overhead hoist')(0), h.x, h.y + e, 0, 'overhead hoist')) break;
    panel(S, area); bayRest(S, area, [['work staging', [0]], ['clamp rack', [1.6, 1.0]]]); walled2(S, area, [['tool board', 0.85, 1.8], ['storage rack', 0.9, 1.4]], 0.75, 0.7); spread(S, area, single(S, area, () => [nthOf(S, 'joiner bench')(0), 'joiner bench']), 0.8, { max: 2, loose: true }); return true;
  });
  const gearBay = yardArea((S, area, layout, m2) => {
    const [x0, y0, x1, y1] = area.rect, d = inBay(S, area)[0], cx = d ? Math.max(x0 + 1.6, Math.min(x1 - 1.6, d.x)) : (x0 + x1) / 2, run = y1 - y0;
    // (the yard's tractor, or its forklift, straight in from the door)
    for (const len of [4.6, 4.0, 3.4]) if (run > len + 2.2 && roomFor(S, /tractor/.test(layout) ? 'yard tractor' : 'boat on a trailer', cx, y0 + 1.4 + len / 2, 2.1, len)) break;
    if (!stick(S, area, 'stand stack', [2.2, 1.7, 1.3], { must: true })) return false;
    some2(S, area, [['pressure washer', [0]], ['blocking pile', [2.0, 1.4]], ['shop crane', [0], { floor: true, gaps: [0.6] }], ['stand stack', [1.8, 1.4]]]);
    panel(S, area); walled2(S, area, [['stand stack', 1.35, 2.2], ['storage rack', 0.9, 1.5], ['blocking pile', 1.35, 2.2]], 0.98, 0.7); if (m2 > 40) spread(S, area, single(S, area, () => [nthOf(S, 'blocking pile')(1.6), 'blocking pile']), 0.85, { max: 2, loose: true }); return true;
  });
  const serviceBays = yardArea((S, area, layout, m2) => {
    const [x0, y0, x1, y1] = area.rect, ds = S.shuffle(inBay(S, area)).sort((a, b) => a.x - b.x), other = ds.length > 1 && !/side by side/.test(layout) ? (S.rnd() < 0.5 ? ds[0] : ds[ds.length - 1]) : null, flat = /flat/.test(layout); let n = 0;
    const lift = S.make('vehicle lift', null, /alignment/.test(layout) ? { look: ['twopost', 'scissor', 'inground'] } : null), rack = S.make('vehicle lift', null, { look: ['fourpost'] }, null, 'rack'), all = ds.length ? ds.map((d) => d.x) : [(x0 + x1) / 2];
    // (a car's width and more beside the doors: another lift there, a car swung in to it)
    for (const x of range(x0 + 1.75, x1 - 1.75, 0.2).sort((p, q) => Math.min(...all.map((v) => Math.abs(v - q))) - Math.min(...all.map((v) => Math.abs(v - p))))) if (all.length < 5 && all.every((v) => Math.abs(v - x) > 3.45)) all.push(x);
    for (const [i, c] of all.entries()) {
      const d = ds[i] || (ds.length === 1 && i === 1 && !/side by side/.test(layout) ? 'more' : null), odd = d && (d === other || d === 'more'), sp = S.size(odd && !flat ? rack : lift, { d: Math.min(5.2, y1 - y0 - 2.1) }), dp = S.deep(sp), y = y0 + 1.35 + 0.1 + dp / 2; let p = null;
      if (odd && flat) { for (const e of [0, 0.3, -0.3]) if (roomFor(S, 'car', Math.max(x0 + 1.4, Math.min(x1 - 1.4, c + e)), y0 + 1.35 + 2.5, 2.0, 4.9)) break; continue; }
      for (const dy of [0.3, 0.15, 0, 0.6]) for (const e of [0, 0.15, -0.15, 0.3, -0.3, 0.5, -0.5]) if (!p && y + dy + dp / 2 < y1 - 0.6) { p = along2(S, area, sp, 'vehicle lift', c + e, y + dy, 0, { gap: 0.3 }); if (p) { p.must = !n++; roomFor(S, 'car', c + e, y + dy, 1.95, 4.8, sp.look === 'fourpost' ? 0.16 : 0.1, p); } }
    }
    if (!n) return false;
    // (behind the cars: engines out, a hoist, the drains; a car waiting its turn where there is depth for one)
    const back = y0 + 7.4; if (y1 - back > 6.2) for (const c of all) roomFor(S, 'car', Math.max(x0 + 1.6, Math.min(x1 - 1.6, c)), back + 2.7, 2.0, 4.9);
    for (const obj of ['oil drain', 'engine hoist']) if (obj === 'oil drain' || m2 > 70) S.attempt(() => atFloor(S, area, () => [nthOf(S, obj)(0), obj], [0.5, 0.35]) && passable(S));
    for (const c of all) for (const dy of [2.4, 3.2, 1.8]) if (S0.hang(S, area, nthOf(S, 'air reel')(0), c + 1.65, y0 + dy + 1.4, 0, 'air reel') || S0.hang(S, area, nthOf(S, 'air reel')(0), c - 1.65, y0 + dy + 1.4, 0, 'air reel')) break;
    for (const c of all) stick(S, area, 'tool cart', [0], { front: [0.6], key: String(c > (x0 + x1) / 2), put: { from: (p) => Math.abs(p[0] - c) } });
    panel(S, area); walled2(S, area, [['workbench', 1.4, 2.2], ['tool cabinet', 0.75, 0.85], ['tool board', 0.85, 1.7], ['storage rack', 0.9, 1.4]], 0.82, 0.75);
    spread(S, area, single(S, area, () => [nthOf(S, 'engine stand')(0), 'engine stand']), 0.8, { max: Math.max(0, Math.floor((y1 - y0 - 8) / 1.2)), loose: true }); return true;
  });
  // the counter the public comes to, who serves behind it; what is on the walls there
  const yardDesk = yardArea((S, area, layout, m2) => {
    // (a small one: a counter on the wall, whoever serves come round to it)
    if (!tradeDesk(S, area, layout, 'shop counter')) { if (!stick(S, area, 'shop counter', [1.3, 1.22], { mk: (w) => tillOf(S, area, w, 'shop counter'), must: true, front: [0.7, 0.55, 0.4], gaps: [0.5, 0.4, 0.3] })) return false; tillOn(S, area, 'shop counter'); }
    for (const p of S.L.pieces) if (p.role === 'shop counter') p.must = true;
    if (!S.L.pieces.some((p) => p.role === 'job board')) tryKit(S, area, longer(S, area), 'job board', nthOf(S, 'job board')(0), { front: 0.4 });
    if (m2 > 6 && !S.plan.areas.some((a) => a.kind === 'waiting chairs')) chairRow(S, area, longer(S, area), 3, 1); prints1(S, area, 1.1); if (m2 > 9) walled2(S, area, [['parts shelves', 0.8, 1.6]], 0.5, 0.8); return true;
  });
  const yardOffice = yardArea((S, area, layout, m2) => {
    if (!office(S, area)) return false; area.layout = layout;
    for (const p of S.L.pieces) if (p.area === area.id && p.role === 'filer') p.role = 'filing cabinet';
    if (!hasIn(S, area, 'filing cabinet')) for (const f of [0.55, 0.4, 0.3]) if (!hasIn(S, area, 'filing cabinet')) kit(S, area, longer(S, area), 'filing cabinet', filer(S), { front: f, must: true });
    if (!hasIn(S, area, 'filing cabinet')) return false;
    if (m2 > 8) stick(S, area, 'plan table', [1.4, 1.1], { front: 0.6 }); kits(S, area, 'client chair', () => S.make('client chair', null), [0], 0.45); kits(S, area, 'job board', () => nthOf(S, 'job board')(0), [0], 0.4); prints1(S, area); return true;
  });
  // a room of racks: o.first what it must have, o.with one or two each of these, o.round what fills its walls
  const rackRoom = (o) => yardArea((S, area, layout, m2) => {
    // (its widest first; less of them where they don't all go)
    const set = (l, cut, end) => S.attempt(() => l.every(([obj, ws]) => stick(S, area, obj, ws.slice(Math.min(cut, ws.length - 1)), { must: true, front: [0.85, 0.7, 0.55, 0.45], end })));
    if (![0, 1, 2, 3].some((c) => set(o.first, c) || set(o.first.slice().reverse(), c) || set(o.first, c, true))) return false;
    if (/middle|table|rows/.test(layout) && o.middle && across1(area) > 2.9) o.middle(S, area, m2);
    if (o.with) some2(S, area, o.with); if (o.round) walled2(S, area, o.round, o.deep || 0.8, o.front || 0.7); return true;
  });
  const benchOut = (obj, w, gap = 0.85) => (S, area, m2) => spread(S, area, single(S, area, () => [nthOf(S, obj)(w), obj]), gap, { max: 1 + Math.floor(m2 / 16) });
  const YARDS = {
    'hull bay': hullBay, 'building bay': buildBay, 'gear bay': gearBay, 'service bays': serviceBays, 'service desk': yardDesk, 'shop office': yardOffice,
    'paint bay': yardArea((S, area) => {
      const [x0, y0, x1, y1] = area.rect, d = S.plan.doors.find((q) => q.into === area.id), cx = d && Math.abs(d.at[1] - y0) < 0.3 ? d.at[0] : (x0 + x1) / 2; if (!stick(S, area, 'exhaust wall', [9, 1.6, 1.2], { must: true, front: [0.5, 0.35] })) return false; let ok = null;
      const wide = x1 - x0 > y1 - y0 + 0.5, room = wide ? x1 - x0 : y1 - y0; // (lengthwise in a wide one)
      for (const l of [7.6, 6.6, 5.6, 4.8, 4.2]) for (const g of [0.7, 0.5, 0.35]) for (const e of [0.3, 0, -0.3, 0.7, -0.7]) for (const c of [cx, (x0 + x1) / 2]) if (!ok && l < room - 1.3) { const sp = S.make('boat on stands', null, null, { d: l, w: 2.3 }), x = wide ? (x0 + x1) / 2 + e : c, y = wide ? (y0 + y1) / 2 - 0.1 : (y0 + y1) / 2 + e; ok = along2(S, area, sp, 'boat on stands', x, y, wide ? PI / 2 : 0, { gap: g }); if (ok) { ok.must = true; roomFor(S, 'boat', x, y, wide ? l + 0.5 : 2.5, wide ? 2.5 : l + 0.5, S.L.fp(sp).mx[2], ok, wide ? PI / 2 : 0); } }
      if (!ok) return false; some2(S, area, [['work staging', [0]], ['paint shelves', [1.4, 0.9]]]); walled2(S, area, [['paint shelves', 0.8, 1.6], ['work staging', 1, 9]], 0.8, 0.6); return true;
    }),
    'lofting floor': yardArea((S, area, layout, m2) => { const t = (w) => single(S, area, () => [nthOf(S, 'lofting board')(w), 'lofting board']); let n = 0; for (const w of [4.8, 4.0, 3.2, 2.4]) for (const g of [0.65, 0.5]) if (!n && spread(S, area, t(w), g, { max: /side by side/.test(layout) ? 3 : 1 })) n = 1; if (!n && !stick(S, area, 'lofting board', [2.4], { must: true })) return false; if (n) S.L.pieces.find((p) => p.role === 'lofting board').must = true; some2(S, area, [['plan table', [1.8, 1.3]], ['pattern rack', [1.8, 1.1]]]); walled2(S, area, [['pattern rack', 1.0, 2.2], ['clamp rack', 1.0, 1.8]], 0.7, 0.65); spread(S, area, t(2.4), 0.6, { max: 1 + Math.floor(m2 / 14) }); return true; }),
    'big saws': yardArea((S, area, layout, m2) => { const one = (obj) => single(S, area, () => [nthOf(S, obj)(0), obj]), put = (obj, must) => { for (const g of [1.0, 0.85, 0.7, 0.55]) { const r = placed(S, area, one(obj), [g], /round/.test(layout) ? (x, y) => Math.hypot(x - (area.rect[0] + area.rect[2]) / 2, y - (area.rect[1] + area.rect[3]) / 2) : byWall(area)); if (r) { r.p.must = must; return r.p; } } return null; }; if (!put('ship saw', true) || !put('thickness planer', true)) return false; stick(S, area, 'dust collector', [0], { front: 0.5 }); for (const o of ['table saw', 'jointer']) put(o, false); walled2(S, area, [['lumber rack', 1.2, 2.4], ['tool board', 0.85, 1.6]], 0.95, 0.75); if (m2 > 28) spread(S, area, single(S, area, () => [nthOf(S, 'plank stack')(0), 'plank stack']), 0.8, { max: 1, loose: true }); return true; }),
    'joinery benches': yardArea((S, area, layout, m2) => { const b = () => nthOf(S, 'joiner bench')(0); let n = 0; if (/row|back/.test(layout)) for (const g of [1.0, 0.85, 0.7]) n = n || spread(S, area, /back/.test(layout) ? backs(S, area, b, 'joiner bench') : single(S, area, () => [b(), 'joiner bench']), g, { max: 1 + Math.floor(m2 / 8) }); if (!n && !stick(S, area, 'joiner bench', [2.2, 1.6], { must: true })) return false; S.L.pieces.find((p) => p.role === 'joiner bench' && p.area === area.id).must = true; some2(S, area, [['tool chest', [0]], ['tool board', [1.6, 1.0]], ['clamp rack', [1.6, 1.0]]]); walled2(S, area, [['tool board', 0.85, 1.7], ['joiner bench', 1.65, 2.2], ['tool chest', 0.75, 1.1]], 0.9, 0.8); return true; }),
    'machine corner': yardArea((S, area, layout, m2) => { if (!stick(S, area, 'metal lathe', [0], { must: true })) return false; const wb = () => /middle/.test(layout) ? atFloor(S, area, () => [nthOf(S, 'welding bench')(0), 'welding bench'], [0.85, 0.7, 0.55]) : null; const p = wb() || stick(S, area, 'welding bench', [0], { must: true }); if (!p) return false; p.must = true; some2(S, area, [['gas bottles', [0]], ['drill press', [0]], ['bench grinder', [0]]]); walled2(S, area, [['tool cabinet', 0.75, 0.85], ['storage rack', 0.9, 1.4], ['tool board', 0.85, 1.4]]); if (m2 > 16) stick(S, area, 'parts washer', [0], { front: 0.7 }); return true; }),
    'engine bench': yardArea((S, area, layout, m2) => { const es = () => nthOf(S, 'engine stand')(0), one = single(S, area, () => [es(), 'engine stand']); if (!stick(S, area, 'workbench', [2.2, 1.8, 1.4], { must: true })) return false; let n = 0; for (const g of [0.8, 0.65, 0.5]) if (!n) n = spread(S, area, one, g, /middle/.test(layout) ? { max: 1 + Math.floor(m2 / 9) } : { max: 1 + Math.floor(m2 / 11), loose: true }); if (!n && !stick(S, area, 'engine stand', [0], { must: true })) return false; S.L.pieces.find((p) => p.role === 'engine stand' && p.area === area.id).must = true; some2(S, area, [['parts washer', [0]], ['tool cabinet', [0]], ['workbench', [2.0, 1.4]]]); if (m2 > 18) stick(S, area, 'shop crane', [0], { front: 0.6, floor: true, gaps: [0.6] }); walled2(S, area, [['tool board', 0.85, 1.5], ['parts shelves', 0.8, 1.6], ['tool cabinet', 0.75, 0.85]]); return true; }),
    'steam box': rackRoom({ first: [['steam box', [3.6, 3.0, 2.4]], ['steam boiler', [0]]], with: [['bending jig', [2.4, 1.8], { floor: true }]], round: [['clamp rack', 1.0, 1.8], ['storage rack', 0.9, 1.4]] }),
    'fiberglass corner': rackRoom({ first: [['cloth rack', [2.4, 1.8, 1.3]], ['resin bench', [2.4, 1.8, 1.4]]], with: [['flammables cabinet', [0]]], round: [['cloth rack', 1.3, 2.4], ['storage rack', 0.9, 1.4], ['paint shelves', 0.8, 1.4]] }),
    'timber racks': rackRoom({ first: [['lumber rack', [2.4, 1.8, 1.2]]], with: [['plank stack', [2.4, 1.6], { floor: true }]], round: [['lumber rack', 1.2, 2.4]], deep: 0.98 }),
    'planking bench': rackRoom({ first: [['long bench', [4.6, 3.8, 3.2, 2.6]]], with: [['clamp rack', [1.6, 1.0]], ['plank rack', [1.8, 1.2]]], round: [['clamp rack', 1.0, 1.8], ['long bench', 2.6, 4.4], ['plank rack', 1.2, 2.2], ['tool board', 0.85, 1.6]], deep: 0.95 }),
    'spar bench': rackRoom({ first: [['spar bench', [5, 4.2, 3.6, 3.0]]], with: [['clamp rack', [1.6, 1.0]]], round: [['clamp rack', 1.0, 1.8], ['tool board', 0.85, 1.6]] }),
    'outboard racks': rackRoom({ first: [['outboard rack', [2.4, 1.8, 1.3]]], with: [['test tank', [0]], ['workbench', [1.8, 1.4]]], round: [['outboard rack', 1.2, 2.4], ['tool cabinet', 0.75, 0.85]] }),
    'bench wall': rackRoom({ first: [['workbench', [2.2, 1.8, 1.4]]], with: [['tool cabinet', [0]], ['bench grinder', [0]]], round: [['tool board', 0.85, 1.7], ['workbench', 1.35, 2.2], ['tool cabinet', 0.75, 0.85]] }),
    'tire corner': rackRoom({ first: [['tire changer', [0]], ['wheel balancer', [0]]], with: [['car tire rack', [2.4, 1.6]]], round: [['car tire rack', 1.2, 2.4]], front: 0.65 }),
    'brake bench': rackRoom({ first: [['brake lathe', [0]], ['workbench', [2.0, 1.6, 1.35]]], with: [['parts washer', [0]]], round: [['tool board', 0.85, 1.5], ['parts shelves', 0.8, 1.6]] }),
    'oil and fluids': rackRoom({ first: [['oil drums', [2.2, 1.6, 1.25]], ['air compressor', [0]]], with: [['fluid reels', [0]], ['waste oil tank', [0]]], round: [['storage rack', 0.7, 1.4]], front: 0.6 }),
    'stands and blocking': rackRoom({ first: [['stand stack', [2.2, 1.7, 1.3]], ['blocking pile', [2.2, 1.7, 1.3]]], with: [['chain rack', [1.4, 1.0]]], middle: benchOut('stand stack', 1.7), round: [['stand stack', 1.35, 2.2], ['blocking pile', 1.35, 2.2]], deep: 0.98 }),
    'wrap and tarps': rackRoom({ first: [['wrap rolls', [2.2, 1.6, 1.1]], ['tarp shelves', [1.8, 1.4, 1.0]]], with: [['heat gun rack', [1.2, 0.9]]], middle: benchOut('plan table', 2.0), round: [['wrap rolls', 1.1, 2.2], ['tarp shelves', 1.0, 1.8]] }),
    "owners' lockers": rackRoom({ first: [['gear cage', [0]]], with: [['sail rack', [1.8, 1.2]]], round: [['gear cage', 1.0, 9], ['sail rack', 1.1, 2.0]], deep: 1.15 }),
    'battery bench': rackRoom({ first: [['battery rack', [2.0, 1.5, 1.1]], ['workbench', [1.8, 1.35]]], round: [['tool board', 0.85, 1.5], ['battery rack', 1.1, 2.0]] }),
    'small boat racks': rackRoom({ first: [['small boat rack', [4, 3.4, 2.9]]], with: [['oar rack', [1.4, 1.0]]], round: [['small boat rack', 2.9, 4], ['oar rack', 1.0, 1.8]], deep: 1.2, front: 0.8 }),
    'lockers and sink': rackRoom({ first: [['lockers', [1.5, 1.2, 0.9, 0.6]], ['shop sink', [0]]], with: [['eyewash', [0]], ['changing bench', [1.2, 0.9]]], round: [['lockers', 0.6, 1.5]], front: 0.6 }),
    'parts room': rackRoom({ first: [['parts shelves', [2.0, 1.5, 1.1, 0.8]]], middle: (S, area, m2) => isles(S, area, 'parts shelves', 1.4, 0.75, 1 + Math.floor(m2 / 9)), with: [['parts drawers', [1.2, 0.9]]], round: [['parts shelves', 0.75, 2.0]], deep: 0.55 }),
    'tool room': rackRoom({ first: [['tool cabinet', [0]]], with: [['tool board', [1.8, 1.2, 0.9]], ['tool cabinet', [0]]], round: [['tool board', 0.85, 1.8], ['storage rack', 0.9, 1.4], ['tool cabinet', 0.75, 0.85]], front: 0.65 }),
    'paint locker': rackRoom({ first: [['flammables cabinet', [0]], ['mixing bench', [2.0, 1.6, 1.3]]], with: [['paint shelves', [1.6, 1.0]]], round: [['paint shelves', 0.75, 1.8]], front: 0.65 }),
    'varnish room': rackRoom({ first: [['varnish rack', [2.2, 1.6, 1.1]], ['mixing bench', [1.8, 1.3]]], with: [['exhaust wall', [1.4, 1.0]], ['flammables cabinet', [0]]], middle: benchOut('spar bench', 3, 0.7), round: [['varnish rack', 1.1, 2.2]] }),
    'pattern room': rackRoom({ first: [['pattern rack', [2.2, 1.6, 1.1]]], middle: benchOut('plan table', 1.8, 0.7), with: [['plan table', [1.6, 1.2]]], round: [['pattern rack', 1.0, 2.2]] }),
    'sail loft': rackRoom({ first: [['sail rack', [2.2, 1.6, 1.1]]], middle: benchOut('plan table', 2.2, 0.75), with: [['tarp shelves', [1.6, 1.0]]], round: [['sail rack', 1.1, 2.2], ['tarp shelves', 1.0, 1.8]] }),
    'tire store': rackRoom({ first: [['car tire rack', [2.4, 1.8, 1.2]]], middle: (S, area, m2) => isles(S, area, 'car tire rack', 1.6, 0.8, 1 + Math.floor(m2 / 11)), round: [['car tire rack', 1.2, 2.4]] }),
  };
  // what the shop has now and then, and floor left bare: more of what is worked on there, or room for one more in
  const MORE = {
    'hull bay': ['boat on a trailer', 'engine stand', 'work staging', 'shop crane'], 'gear bay': ['boat on a trailer', 'blocking pile', 'stand stack', 'tarp shelves', 'storage rack'], 'service bays': ['car', 'tool cart', 'engine stand', 'engine hoist', 'car tire rack', 'oil drain'], 'building bay': ['strongback', 'joiner bench', 'plank stack', 'bending jig'],
    'tire corner': ['car tire rack'], 'tire store': ['car tire rack'], 'big saws': ['plank stack', 'joiner bench'], 'joinery benches': ['joiner bench'], 'lofting floor': ['lofting board', 'plan table'], 'parts room': ['parts shelves'], 'stands and blocking': ['blocking pile', 'stand stack'], 'paint bay': ['work staging'],
  }, USUAL = { 'boat-repair': ['engine stand', 'workbench'], 'boat-builder': ['joiner bench', 'plank stack'], 'boat-storage': ['blocking pile', 'stand stack', 'tarp shelves', 'storage rack'], 'auto-garage': ['car tire rack', 'engine stand', 'tool cart'], 'station-garage': ['car tire rack', 'engine stand', 'tool cart'], 'jp-gas-pit': ['car tire rack', 'tool cart'] };
  const yardRest = (S) => {
    const X = S.def.extras || {}, bays = S.plan.areas.filter((a) => R.AREAS[a.kind].works), out = new Set();
    for (const o in X) if (R.OBJECTS[o] && S.rnd() < X[o] && !S.L.pieces.some((p) => p.role === o)) for (const a of S.shuffle(bays)) if (o === 'framed prints' ? prints1(S, a) : stick(S, a, o, [0], { front: 0.7, floor: true, gaps: [0.7] })) break;
    for (let i = 0; i < 14; i++) {
      const e = MB.venueCheck.bare(Object.assign({}, S.plan, { ways: [], areas: S.plan.areas.map((a) => (out.has(a.id) ? Object.assign({}, a, { kind: 'dance floor' }) : a)) })); if (e.size < 2.8) break;
      const [x, y] = e.at, a = S.plan.areas.find((q) => x >= q.rect[0] - 0.07 && x <= q.rect[2] + 0.07 && y >= q.rect[1] - 0.07 && y <= q.rect[3] + 0.07); if (!a) break; let ok = false;
      if (!R.AREAS[a.kind].works && !MORE[a.kind]) { out.add(a.id); continue; }
      S.lost = cutOff(S);
      const had = (o) => S.L.pieces.filter((p) => p.role === o).length; // (what there is least of first)
      for (const o of (MORE[a.kind] || USUAL[S.def.id] || ['storage rack']).filter((o) => had(o) < (/crane|hoist/.test(o) ? 1 : o === 'oil drain' ? 2 : 99)).sort((p, q) => had(p) - had(q))) {
        if (ok) break;
        if (o === 'car' || o === 'boat on a trailer') { const w = o === 'car' ? 2.0 : 2.3, b = a.rect; for (const l of o === 'car' ? [4.9] : [6.4, 5.4, 4.6]) for (const dx of [0, 0.3, -0.3, 0.6, -0.6, 1, -1]) for (const dy of [0, 0.4, -0.4, 0.8, -0.8, 1.4, -1.4]) if (!ok && x + dx - w / 2 > b[0] + 0.5 && x + dx + w / 2 < b[2] - 0.5 && y + dy - l / 2 > b[1] + 1.2 && y + dy + l / 2 < b[3] - 0.6) ok = !!roomFor(S, o, x + dx, y + dy, w, l); continue; }
        const W = { 'blocking pile': 1.6, 'stand stack': 1.6, 'car tire rack': 1.6, 'parts shelves': 1.4, 'strongback': 3.6, 'lofting board': 2.4, 'plan table': 1.8, 'joiner bench': 1.9, 'plank stack': 1.8 }[o] || 0, two = ['car tire rack', 'parts shelves', 'stand stack'].includes(o), own = o === 'blocking pile' ? 'pile' + had(o) : '', set = two ? backs(S, a, () => nthOf(S, o)(W), o) : single(S, a, () => [nthOf(S, o, null, own)(W), o]); // (no two piles of timber stacked alike)
        ok = !!placed(S, a, set, [0.75, 0.55], (px, py) => Math.hypot(px - x, py - y));
      }
      if (!ok) out.add(a.id);
    }
  };
  // ---- (end of boat yards and garages)

  V.layoutsOf = (S, area) => {
    const own = ((S.def.areas || []).find((a) => a.type === area.kind) || {}).layouts, all = own || R.AREAS[area.kind].layouts, was = S.plan.areas.filter((a) => a !== area && a.kind === area.kind && a.layout).map((a) => a.layout);
    const l = S.shuffle(all);
    // (nor that of the places near it: a place's main area is what it is known by)
    const near = S.near.filter((n) => n.main && n.main[0] === area.kind).map((n) => n.main[1]);
    return l.sort((a, b) => was.includes(a) - was.includes(b) || near.includes(a) - near.includes(b));
  };
  // ---- oil heating, sign shop, construction company, stone yard ---------------------------------------------------
  // The bay is one big floor: what lies along its walls has its own band (js/venue-carve.js C.lay), the truck its
  // stand and the way in to it kept clear; the wall left over is racked at the end (tradesRest). A work room is what it
  // can't do without, then its walls lined. All of it stands only where everything is still got to (passable).
  const TRADEKINDS = {};
  {
    // (of the place's own, one model each; what is on this one its own)
    const own = (S, obj, over, dims, key) => { const q = fixture(S, obj, over, dims, key); return q.colors && q.colors.seed != null ? Object.assign({}, q, { colors: Object.assign({}, q.colors, { seed: (q.colors.seed * 31 + nth(S) * 7919) % 1000000007 }) }) : q; };
    const of = (S, obj, dims, over) => (w) => own(S, obj, over ? over(S) : null, Object.assign({ w }, dims));
    const wall = (S, obj, lo, hi, dims, over) => bays((w) => [of(S, obj, dims, over)(w), obj], lo, hi);
    const trade = (fn) => (S, area) => { (S.laid = S.laid || new Set()).add(area.id); S.windowed = true; S.lost = cutOff(S); area.layout = V.layoutsOf(S, area)[0]; return fn(S, area, area.layout); };
    // the walls of a room, lined with these by turns: [[object, least and most wide, sizes, over]]
    const lined2 = (S, area, l, o = {}) => wallsOf(S, area, mixBays(...l.map(([obj, lo, hi, dims, over]) => wall(S, obj, lo, hi, dims, over))), Object.assign({ deep: 0.66, front: 0.8, what: 'what is on the wall' }, o));
    const rackOf2 = (S) => ['storage rack', 1.0, 1.75, { d: 0.5 }, (q) => ({ goods: deal(q, 'racked', ['boxes', 'crates', 'boxes', 'mixed']) })];
    // its floor in front kept, what it needs before anything
    const needs = (S, area, obj, ws, dims, o = {}) => { for (const front of o.fronts || [0.9, 0.75, 0.6]) { const p = tryKit(S, area, o.walls || longer(S, area), obj, ws.map(of(S, obj, dims)), { front, must: true }); if (p) { if (p.front) S.keep.push(p.front); return p; } } return null; };
    // out on the floor, walked round
    const amid = (S, area, obj, ws, dims, gaps = [0.9, 0.75, 0.6]) => { for (const gap of gaps) for (const w of ws) { const p = midst(S, area, single(S, area, () => [of(S, obj, dims)(w), obj]), gap); if (p) { p.must = true; return p; } } return null; };
    // or its end or back near a wall: the floor before it and along one side
    const nearWall = (S, area, obj, ws, dims) => needs(S, area, obj, ws, dims, { fronts: [0.85, 0.7, 0.6] }) || amid(S, area, obj, ws, dims, [0.6]);
    // hung on what wall is left: photos, a board; low things may stand under it
    const hungOn = (S, area, obj, ws, walls, dims) => { for (const w of ws) for (const g of walls || longer(S, area)) for (const u of [(g.a + g.b) / 2, ...range(g.a + w / 2 + 0.04, g.b - w / 2 - 0.04, 0.2)]) { const sp = own(S, obj, null, Object.assign({ w }, dims)), h = S.wide(sp) / 2; if (u - h < g.a + 0.03 || u + h > g.b - 0.03) continue; const r = S.rect(g, u - h, u + h, 0.02, 0.6); if (!S.clear(r, null, { in: area.rect })) continue; const p = S.onWall(area, g, u, sp, { role: obj, off: 0.004, free: true, hung: true }); if (p) { p.must = true; S.keep.push(r); S.aim('the ' + obj, ...S.at(g, u, 0.5), p, 0.5); return p; } } return null; };

    // ---- the bay -----------------------------------------------------------------------------------------------
    // (first of all: what stands in it and the way in to that are kept, and the panel has its wall)
    const bay = trade((S, area) => {
      const T0 = S.plan.stands || [];
      for (const s of T0) { S.keep.push([s.rect[0] - 0.55, s.rect[1] - 0.3, s.rect[2] + 0.55, s.rect[3] + 0.55]); if (s.door) S.keep.push([s.door[0] - 0.05, 0, s.door[1] + 0.05, s.rect[1]]); }
      for (const w of S.plan.windows) if (w.overhead) S.keep.push([w.a - 0.1, 0, w.b + 0.1, 1.2]);
      panel(S, area); return true;
    });
    // what lies along a bay's wall, end to end in its band
    const laid = (obj, lo, hi, dims, over, o = {}) => trade((S, area) => {
      const q = insetWall(S, area); if (!q) return false; const d = Math.max(0.3, q.deep - 0.03), len = q.len - 0.04, turn = [].concat(obj), most = Math.max(1, Math.min(o.most || 99, Math.floor(len / (lo + 0.06)), Math.max(1, Math.ceil(len / hi))));
      for (let n = most; n > 0; n--) for (const k of [1, 0.88, 0.76]) { const w = Math.min(hi, (len / n - 0.06) * k); if (w < lo * 0.98 && n > 1) continue; if (S.attempt(() => { for (let i = 0; i < n; i++) { const ob = turn[i % turn.length], sp = own(S, ob, over ? over(S, i) : null, Object.assign({ w, d }, dims)), p = S.onWall(area, q.g, q.lo + 0.02 + (len * (i + 0.5)) / n, sp, { role: ob, group: 'laid ' + area.id }); if (!p) return false; p.must = true; S.aim('the ' + ob, ...S.at(q.g, q.lo + 0.02 + (len * (i + 0.5)) / n, S.deep(sp) + 0.45), p, 0.45); } return passable(S); })) return n; }
      return false;
    });
    const PALLETS = ['bags', 'bags', 'block', 'bags', 'brick'];
    Object.assign(TRADEKINDS, {
      'truck bay': bay, 'install bay': bay, 'material bay': bay, 'loading bay': bay,
      'burner bench': laid('burner bench', 1.5, 2.6, { d: 0.78 }), 'hoses and nozzles': laid('hose rack', 1.25, 2.3), 'oil drums': laid('oil drums', 1.26, 2.1), 'install bench': laid('vinyl table', 1.8, 3.2), 'sign blanks': laid('sheet rack', 1.35, 2.5, null, () => ({ goods: 'sign' })), 'ladders': laid('ladder rack', 1.95, 3), 'lumber racks': laid('lumber rack', 1.6, 2.9), 'gang boxes': laid('gang box', 1.2, 1.65), 'pallet racks': laid('pallet rack', 1.4, 2.9, { h: 3.0 }, (S) => ({ goods: S.def.id === 'stone-yard' ? 'stone' : 'build' })), 'bagged mortar': laid('mortar pallets', 1.1, 1.22, null, (S, i) => ({ goods: i ? deal(S, 'on pallets', PALLETS) : 'bags', look: ['full', 'wrapped', 'started'][i % 3] })), 'new tanks': laid('new oil tanks', 1.5, 1.66), 'signs to go out': laid('finished signs', 1.2, 2.3),
      // ---- the work rooms -------------------------------------------------------------------------------------
      'parts store': trade((S, area, layout) => {
        const h = 2.1, sh = ['burner parts shelves', 0.95, 1.9, { d: 0.45, h }]; if (!needs(S, area, sh[0], [1.8, 1.5, 1.2, 0.95], { d: 0.45, h })) return false;
        if (m2Of(area) > 12) tryKit(S, area, longer(S, area).reverse(), 'parts drawers', [1.5, 1.2, 0.95].map((w) => own(S, 'parts drawers', null, { w })), { front: 0.75 });
        lined2(S, area, [sh], { deep: 0.6, front: 0.75 });
        for (const w of [1.8, 1.4, 1.1]) if (spread(S, area, backs(S, area, () => own(S, sh[0], null, { w, d: 0.45, h: /rows/.test(layout) ? h : 1.85 }), sh[0]), 0.8, { turns: longways(area) })) break;
        return true;
      }),
      'burner shop': trade((S, area, layout) => {
        if (!((/middle/.test(layout) && amid(S, area, 'burner bench', [2.0, 1.6, 1.3], null, [0.95, 0.8])) || needs(S, area, 'burner bench', [2.2, 1.8, 1.5, 1.3]))) return false;
        tryKit(S, area, longer(S, area), 'burner bench', [1.8, 1.4].map(of(S, 'burner bench')), { front: 0.8 }); tryKit(S, area, longer(S, area), 'tool wall', [1.6, 1.2, 0.9].map((w) => own(S, 'tool wall', null, { w })), { front: 0.7 });
        lined2(S, area, [['parts drawers', 0.95, 1.5], rackOf2(S)]); return true;
      }),
      'print room': trade((S, area, layout) => {
        const mid = () => { const g = longways(area), l = [2.8, 2.4, 2.0, 1.8]; void g; return amid(S, area, 'vinyl table', l, { d: 1.2 }, [0.9, 0.75, 0.62]) || amid(S, area, 'vinyl table', [1.8], { d: 1.0 }, [0.6]) || needs(S, area, 'vinyl table', [2.2, 1.8], { d: 1.0 }); };
        const first = /middle/.test(layout) && m2Of(area) > 26; if (first && !mid()) return false;
        if (!needs(S, area, 'large-format printer', [2.4, 2.1, 1.9]) || !needs(S, area, 'laminator', [2.2, 1.9]) || (!first && !mid())) return false;
        if (m2Of(area) > 34) needs(S, area, 'large-format printer', [2.3, 1.9]);
        lined2(S, area, [['vinyl roll rack', 1.2, 1.95], ['vinyl roll rack', 1.2, 1.95], rackOf2(S)]); return true;
      }),
      'carving shop': trade((S, area, layout) => {
        if (!((/wall/.test(layout) ? null : amid(S, area, 'router table', [2.7, 2.3, 1.95], { d: 1.6 }, [0.9, 0.75])) || nearWall(S, area, 'router table', [2.6, 2.2, 1.95], { d: 1.45 }))) return false;
        if (!needs(S, area, 'carving bench', [2.4, 2.0, 1.6, 1.35])) return false;
        tryKit(S, area, longer(S, area).reverse(), 'dust collector', own(S, 'dust collector'), { front: 0.7 }); if (m2Of(area) > 26) amid(S, area, 'saw', [1.3], null, [0.85, 0.75]); if (m2Of(area) > 40) needs(S, area, 'carving bench', [2.0, 1.6]);
        lined2(S, area, [['sheet rack', 1.35, 2.3, { d: 0.72 }, () => ({ goods: 'sign' })], rackOf2(S)], { deep: 0.8 }); return true;
      }),
      'paint and gilding': trade((S, area) => {
        const back = longer(S, area).sort((a, b) => (/back/.test(area.layout) ? (b.side === 's') - (a.side === 's') : 0) || b.len - a.len);
        if (!needs(S, area, 'spray booth', [2.6, 2.2, 1.85], { d: 1.3 }, { walls: back }) && !needs(S, area, 'spray booth', [1.8], { d: 1.0 })) return false;
        if (!needs(S, area, 'gilding bench', [2.0, 1.6, 1.3])) return false;
        lined2(S, area, [['drying rack', 1.1, 1.8], ['paint shelves', 0.9, 1.6, { d: 0.4, h: 2.0 }]], { deep: 0.84 }); return true;
      }),
      'tool crib': trade((S, area, layout) => {
        const door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), by = longer(S, area).sort((a, b) => (door ? Math.hypot(...S.at(a, (a.a + a.b) / 2, 0).map((v, i) => v - door.at[i])) - Math.hypot(...S.at(b, (b.a + b.b) / 2, 0).map((v, i) => v - door.at[i])) : 0));
        if (!needs(S, area, 'tool crib counter', [2.4, 2.0, 1.7, 1.42], null, { walls: /door/.test(layout) ? by : undefined }) || !needs(S, area, 'tool shelves', [1.9, 1.5, 1.2, 0.92])) return false;
        tryKit(S, area, longer(S, area), 'charging bench', [1.8, 1.5, 1.3].map(of(S, 'charging bench')), { front: 0.75 });
        lined2(S, area, [['tool shelves', 0.92, 1.9]]);
        for (const w of [1.8, 1.4, 1.1]) if (spread(S, area, backs(S, area, () => own(S, 'tool shelves', null, { w, h: 1.85 }), 'tool shelves'), 0.8, { turns: longways(area) })) break; return true;
      }),
      'carpentry shop': trade((S, area, layout) => {
        if (!amid(S, area, 'table saw', [2.1, 1.9], null, /middle/.test(layout) ? [1.0, 0.85, 0.7] : [0.85, 0.7, 0.6]) || !needs(S, area, 'miter bench', [2.8, 2.4, 2.0, 1.6])) return false;
        tryKit(S, area, longer(S, area).reverse(), 'dust collector', own(S, 'dust collector'), { front: 0.7 });
        if (m2Of(area) > 45) amid(S, area, 'plan table', [2.2, 1.8], { d: 1.0 }, [1.0, 0.85]);
        lined2(S, area, [['lumber rack', 1.6, 2.6], ['sheet rack', 1.35, 2.2, { d: 0.72 }, () => ({ goods: 'build' })], ['miter bench', 1.4, 2.2]], { deep: 0.8 }); return true;
      }),
      'saw shop': trade((S, area) => {
        if (!(amid(S, area, 'bridge saw', [3.3, 3.0, 2.65], { d: 1.95 }, [0.95, 0.8, 0.65]) || amid(S, area, 'bridge saw', [2.6], { d: 1.7 }, [0.6, 0.5]))) return false;
        if (!needs(S, area, 'settling tank', [1.9, 1.6, 1.3])) return false; if (m2Of(area) > 60) amid(S, area, 'slab rack', [2.6, 2.2], null, [1.1, 0.95]);
        needs(S, area, 'finishing bench', [2.4, 2.0, 1.6]);
        lined2(S, area, [['slab rack', 1.95, 2.6, { d: 1.15 }], ['finishing bench', 1.4, 2.2]], { deep: 1.24, front: 1.0 }); lined2(S, area, [rackOf2(S)]); return true;
      }),
      'slab store': trade((S, area, layout) => {
        const mk = (w, d) => single(S, area, () => [own(S, 'slab rack', null, { w, d }), 'slab rack']); let n = 0;
        for (const w of [2.8, 2.4, 2.0]) for (const g of [1.05, 0.85]) if (!n) n = spread(S, area, mk(w, 1.35), g, { turns: /both/.test(layout) ? longways(area).map((v) => 1 - v) : undefined });
        if (!n && !needs(S, area, 'slab rack', [2.6, 2.2, 1.9], { d: 1.15 })) return false;
        for (const p of S.L.pieces) if (p.area === area.id && p.role === 'slab rack') { p.must = !n || n--; }
        lined2(S, area, [rackOf2(S)]); return true;
      }),
      'finishing shop': trade((S, area, layout) => {
        if (!((/middle/.test(layout) && amid(S, area, 'finishing bench', [2.2, 1.8, 1.4], null, [0.95, 0.8])) || needs(S, area, 'finishing bench', [2.6, 2.2, 1.8, 1.4]))) return false;
        tryKit(S, area, longer(S, area), 'finishing bench', [2.0, 1.6].map(of(S, 'finishing bench')), { front: 0.8 }); tryKit(S, area, longer(S, area), 'tool wall', [1.4, 1.0].map((w) => own(S, 'tool wall', null, { w })), { front: 0.7 });
        lined2(S, area, [rackOf2(S)]); return true;
      }),
      'crew room': trade((S, area, layout) => {
        const W = longer(S, area), door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), near = door && /door/.test(layout) ? (p) => Math.hypot(p[0] - door.at[0], p[1] - door.at[1]) : undefined, big = m2Of(area);
        const k = kit(S, area, W, 'kitchenette', sizes(S, 'kitchenette', null, null, big > 14 ? [2.4, 1.8, 1.5, 1.2] : [1.8, 1.5, 1.2]), { must: true }) || kit(S, area, W, 'kitchenette', sizes(S, 'kitchenette', null, null, [1.5, 1.2]), { must: true, front: 0.6 }); if (!k) return false; S.keep.push(k.front);
        let lk = null; for (const f of [0.75, 0.6]) lk = lk || tryKit(S, area, W, 'lockers', sizes(S, 'lockers', null, null, big > 12 ? [1.8, 1.5, 1.2, 0.9] : [1.2, 0.9, 0.6]), { front: f, must: true, from: near }); if (!lk) return false; S.keep.push(lk.front);
        if (big > 9) kit(S, area, W, 'mini fridge', S.L.roll('office', 'breakroom', { kind: ['minifridge'] }), { front: 0.5 });
        floorSets(S, area, area.rect, { order: ['four', 'round four', 'two'], gaps: [0.5, 0.4] }); if (!hasIn(S, area, 'table')) floorSets(S, area, area.rect, { order: ['two'], gaps: [0.35, 0.25] });
        if (!hasIn(S, area, 'table')) return false; if (big > 15) tryKit(S, area, W, 'changing bench', sizes(S, 'changing bench', null, null, [1.5, 1.1]), { front: 0.5 });
        lined2(S, area, [['lockers', 0.9, 1.6]], { deep: 0.6, front: 0.6 }); return true;
      }),
      // ---- the offices ----------------------------------------------------------------------------------------
      'dispatch office': trade((S, area) => {
        let n = 0; const most = m2Of(area) > 15 ? 2 : 1; for (let i = 0; i < most; i++) if (deskOn(S, area, 'dispatch desk', [2.2, 1.9, 1.6, 1.5])) n++; if (!n) return false;
        if (!hungOn(S, area, 'route board', [2.0, 1.6, 1.3, 1.0])) return false; const kb = tryKit(S, area, longer(S, area).reverse(), 'key board', [0.95, 0.8].map((w) => own(S, 'key board', null, { w })), { front: 0.55 }); void kb;
        files(S, area, 3); return true;
      }),
      'design studio': trade((S, area, layout) => { const n = desksIn(S, area, layout); if (!n) return false; hungOn(S, area, 'proof board', [2.0, 1.6, 1.2, 0.95]); files(S, area, 2); return n; }),
      'estimating': trade((S, area, layout) => { const n = desksIn(S, area, layout); if (!n) return false; tryKit(S, area, longer(S, area), 'flat files', flat(S), { front: 0.65 }); tryKit(S, area, longer(S, area), 'plan rack', [1.3, 0.95].map(of(S, 'plan rack')), { front: 0.6 }); files(S, area, 2); return n; }),
      'plan room': trade((S, area, layout) => {
        const mid = () => amid(S, area, 'plan table', [2.4, 2.1, 1.8, 1.5, 1.2], { d: 0.95 }, [0.85, 0.7, 0.6]) || needs(S, area, 'plan table', [1.8, 1.4, 1.1], { d: 0.75 }), chests = () => { let k = 0; for (let i = 0; i < 1 + (m2Of(area) > 14); i++) for (const f of [0.75, 0.6]) if (k <= i) { const p = tryKit(S, area, longer(S, area), 'flat files', flat(S), { front: f, must: true }); if (p) k++; } return k; };
        if (/middle/.test(layout) ? !(mid() && chests()) : !(chests() && mid())) return false;
        lined2(S, area, [['plan rack', 0.95, 1.5]], { front: 0.65 }); files(S, area, 2); return true;
      }),
      // ---- what the public comes to see ---------------------------------------------------------------------------
      'boilers on show': trade((S, area) => { const one = (o) => { for (const f of [0.8, 0.65, 0.5]) { const p = tryKit(S, area, longer(S, area), o, [1.3, 1.1, 0.95].map(of(S, o)), { front: f, must: true }); if (p) return p; } return atFloor(S, area, () => [of(S, o)(0.95), o], [0.65, 0.5]); }; if (!one('boiler on show') || !one('water heater on show')) return false; lined2(S, area, [['boiler on show', 0.95, 1.3], ['water heater on show', 0.95, 1.3]], { deep: 0.88 }); return true; }),
      'sign samples': trade((S, area, layout) => {
        if (!surely(S, area, 'sign sample wall', of(S, 'sign sample wall'), [2.6, 2.0, 1.6, 1.25])) return false; const n = /table/.test(layout) ? 2 : 1;
        if (m2Of(area) > 6) spread(S, area, single(S, area, () => [own(S, 'carved signs on show', { look: deal(S, 'carved', ['bracket', 'posts', 'easel', 'crosspiece']) }, { w: 1.3, d: 0.6 }), 'carved signs on show']), 0.85, { max: n + Math.floor(m2Of(area) / 14) }); lined2(S, area, [['sign sample wall', 1.25, 2.7]], { deep: 0.4 }); return true;
      }),
      'project wall': trade((S, area, layout) => {
        const model = () => { for (const g of [0.85, 0.65]) { const p = midst(S, area, single(S, area, () => [own(S, 'scale model', null, { w: 1.2 }), 'scale model']), g); if (p) return p; } return null; }; if (/model/.test(layout)) model();
        let n = 0; for (const g of longer(S, area)) if (hungOn(S, area, 'project photos', [Math.min(2.9, g.len - 0.2), 2.2, 1.7, 1.25].filter((w) => w >= 1.2 && w < g.len - 0.05), [g])) n++; if (!n) return false; if (m2Of(area) > 7) model(); return n;
      }),
      'stone samples': trade((S, area, layout) => {
        if (!surely(S, area, 'stone sample wall', of(S, 'stone sample wall'), [2.6, 2.0, 1.6, 1.35]) || !surely(S, area, 'brick boards', of(S, 'brick boards'), [2.4, 1.8, 1.35])) return false; const tab = single(S, area, () => [own(S, 'paver table', { stone: deal(S, 'pavers', ['gray', 'buff', 'brown', 'blue']) }, { w: 1.7, d: 1.0 }), 'paver table']), pair = (w) => { const mk = (o) => own(S, o, null, { w, h: 1.95, d: 0.36 }); let i = 0; return backs(S, area, () => mk(['stone sample wall', 'brick boards'][i++ % 2]), 'stone sample wall'); };
        if (/table/.test(layout)) spread(S, area, tab, 1.0, { max: 1 + Math.floor(m2Of(area) / 16) });
        lined2(S, area, [['stone sample wall', 1.35, 2.6], ['brick boards', 1.35, 2.4]], { deep: 0.56, front: 0.9 });
        if (/bays/.test(layout)) spread(S, area, pair(2.0), 1.05, { max: 1 + Math.floor(m2Of(area) / 14) }); spread(S, area, tab, 0.95, { max: 1 + Math.floor(m2Of(area) / 18) }); return true;
      }),
      'hearths and mantels': trade((S, area, layout) => {
        let n = 0; const most = /two/.test(layout) || m2Of(area) > 14 ? 2 : 1; for (const f of [0.9, 0.7]) while (n < most) { const p = tryKit(S, area, longer(S, area), 'mantel on show', [1.6, 1.4].map((w) => own(S, 'mantel on show', { kind: ['stone', 'brick'][(n + (S.manteled = S.manteled == null ? nth(S) : S.manteled)) % 2] }, { w }, 'm' + n)), { front: f, must: !n }); if (!p) break; n++; }
        if (!n) return false; lined2(S, area, [['stone sample wall', 1.35, 2.2]], { deep: 0.56 }); if (m2Of(area) > 11) atFloor(S, area, () => [own(S, 'paver table', null, { w: 1.4, d: 0.95 }), 'paver table'], [0.9]); return n;
      }),
      "masons' tools": trade((S, area) => { if (!surely(S, area, "mason's tool wall", of(S, "mason's tool wall"), [2.4, 1.9, 1.5, 1.32])) return false; lined2(S, area, [["mason's tool wall", 1.32, 2.4], ['nail bins', 0.9, 1.6]], { deep: 0.74 }); if (m2Of(area) > 9) atFloor(S, area, () => [own(S, 'nail bins', null, { w: 1.4 }), 'nail bins'], [0.95]); return true; }),
    });
    const flat = (S) => [1.25, 1.0].map((w) => S.make('flat files', null, null, { w }));
    const files = (S, area, k) => { for (let i = 0; i < k; i++) if (!tryKit(S, area, S.walls(area).sort((p, q) => p.len - q.len), 'filing cabinet', filer(S), { front: 0.55 })) break; };
    // a desk to the wall, its chair drawn up, what is worked at on it
    const deskOn = (S, area, obj, ws) => {
      const ch = S.make('desk chair', null), cf = S.L.fp(ch), walls = longer(S, area).concat(S.walls(area, false).sort((a, b) => b.len - a.len)), bare = obj === 'agent desk'; let got = null;
      for (const w of ws) for (const front of [1.0, 0.8]) if (!got) S.attempt(() => {
        const sp = bare ? S.make(obj, null, null, { w, d: 0.7 }) : own(S, obj, null, { w }), p = kit(S, area, walls, obj, sp, { front, must: true, atWindow: bare }); if (!p) return false; p.group = `desk ${area.id} ${setNo(S)}`;
        const g = p.wallAt, q = S.put(area, ch, ...S.at(g, p.u, 0.02 + S.deep(sp) + cf.mx[1] - 0.14), g.ang + PI, 0, { role: 'desk chair', group: p.group, in: area.rect }); if (!q) return false;
        if (bare) { const z = sp.h + 0.002, on = (kind, du, more) => { const e = S.L.roll('homeoffice', 'modern', Object.assign({ kind: [kind] }, more)); S.put(area, e, ...S.at(g, p.u + du, 0.05 + S.L.fp(e).mx[1]), g.ang, z, { role: 'on the desk', on: p, sure: true, group: p.group }); }; const s = S.rnd() < 0.5 ? 1 : -1; on('monitor', s * 0.12, { body: ['black'] }); on('papers', -s * (w / 2 - 0.22)); on('pencils', s * (w / 2 - 0.1)); }
        S.keep.push(S.rect(g, p.u - w / 2, p.u + w / 2, S.deep(sp), S.deep(sp) + 0.75)); return (got = passable(S) && p);
      });
      return got;
    };
    const desksIn = (S, area, layout) => {
      let n = 0; if (/back to back/.test(layout) && m2Of(area) > 12) { const s = paired(S, area), g = gridOf(S, inner(area), s, 0.75, false, s); if (g) for (const [x, y] of g.spots.slice(0, 2)) if (s.put(x, y, g.turn)) n += 2; }
      for (const k = Math.max(1, Math.min(4, Math.floor(m2Of(area) / 5.5))); n < k; ) { if (!deskOn(S, area, 'agent desk', [1.5, 1.35, 1.2, 1.1])) break; n++; }
      return n;
    };
  }
  const trades = (def) => !!(def.works && def.works.stands);
  // what is left: the bay's bare walls racked, pallets and boxes where its floor is wide; pictures and seats where the public waits
  const tradesRest = (S) => {
    const rb = S.plan.areas.find((a) => !a.inset && /^(truck|install|material|loading) bay$/.test(a.kind)), w = (obj, lo, hi, dims, over) => bays((v) => { const q = fixture(S, obj, over ? over(S) : null, Object.assign({ w: v }, dims)); return [q.colors && q.colors.seed != null ? Object.assign({}, q, { colors: Object.assign({}, q.colors, { seed: (q.colors.seed * 31 + nth(S) * 7919) % 1000000007 }) }) : q, obj]; }, lo, hi);
    S.windowed = true; S.lost = cutOff(S);
    if (rb) {
      const load = (l) => (q) => ({ goods: deal(q, 'on pallets', l), look: deal(q, 'pallet looks', ['full', 'wrapped', 'started', 'cage']) }), rack = w('storage rack', 1.0, 1.75, { d: 0.5 }, (q) => ({ goods: deal(q, 'racked', ['boxes', 'crates', 'boxes', 'mixed']) }));
      const L = { 'truck bay': [[w('burner parts shelves', 1.0, 2.0, { d: 0.45 }), rack, w('hose rack', 1.25, 1.9)], 0.62], 'install bay': [[w('ladder rack', 2.0, 2.6, { d: 0.5 }), rack, w('sheet rack', 1.35, 2.2, { d: 0.72 }, () => ({ goods: 'sign' })), w('finished signs', 1.2, 1.9, { d: 0.72 })], 0.8], 'material bay': [[w('tool shelves', 1.0, 2.0, { d: 0.45 }), w('gang box', 1.2, 1.6), w('sheet rack', 1.35, 2.2, { d: 0.72 }, () => ({ goods: 'build' })), rack], 0.8], 'loading bay': [[w('mortar pallets', 1.1, 1.24, null, load(['brick', 'stone', 'block', 'paver', 'slate', 'bags'])), w('mortar pallets', 1.1, 1.24, null, load(['brick', 'stone', 'block', 'paver', 'slate', 'bags'])), rack], 1.16] }[rb.kind];
      wallsOf(S, rb, mixBays(...L[0]), { deep: L[1], front: 1.0, what: 'the racks' }); wallsOf(S, rb, rack, { deep: 0.62, front: 0.8, what: 'the racks' });
      // (out on a wide floor, where it is barest: what the trade sets down there)
      const ONFLOOR = {
        'truck bay': [['new oil tanks', null, {}], ['oil drums', null, { w: 1.4 }], ['new oil tanks', null, {}]], 'install bay': [['vinyl table', null, { w: 2.4, d: 1.2 }], ['finished signs', null, { w: 1.6 }], ['drying rack', null, { w: 1.4 }]],
        'material bay': [['mortar pallets', load(['bags', 'block', 'brick']), {}], ['gang box', null, { w: 1.4 }], ['mortar pallets', load(['block', 'bags', 'paver']), {}]], 'loading bay': [['mortar pallets', load(['stone', 'paver', 'brick', 'slate']), {}], ['mortar pallets', load(['stone', 'slate', 'paver', 'brick']), {}], ['slab rack', null, { w: 2.0, d: 1.2 }]],
      }[rb.kind], left = [];
      for (let i = 0; i < 9; i++) {
        const e = MB.venueCheck.bare(Object.assign({}, S.plan, { ways: S.ways.concat(left), pieces: S.L.pieces })); if (e.size < 2.9) break; const [x, y] = e.at, R0 = rb.rect; if (x < R0[0] || x > R0[2] || y < R0[1] || y > R0[3]) { left.push([x - 0.7, y - 0.7, x + 0.7, y + 0.7]); continue; }
        const put = ONFLOOR.some((q, k) => { const [ob, over, dims] = ONFLOOR[(i + k) % ONFLOOR.length], sp = fixture(S, ob, over ? over(S) : null, dims); return [0, PI / 2].some((t) => [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([dx, dy]) => S.attempt(() => !!stood(S, rb, sp, ob, x + dx, y + dy, t) && passable(S)))); }); if (!put) left.push([x - 0.5, y - 0.5, x + 0.5, y + 0.5]);
      }
    }
    // (what is left of the bay's walls, a van's width from the big doors: only what hangs flat)
    if (rb) {
      const flat = { 'truck bay': ['route board', 'tool wall', 'framed prints'], 'install bay': ['proof board', 'tool wall', 'framed prints'], 'material bay': ['tool wall', 'proof board', 'framed prints'], 'loading bay': ['tool wall', 'proof board', 'framed prints'] }[rb.kind]; let n = nth(S) % 3, hung = 0;
      const taken = (r) => S.L.pieces.some((q) => !q.flat && q.z0 < 2.3 && I.pieceRects(q).some((v) => v[0] < r[2] + 0.06 && v[2] > r[0] - 0.06 && v[1] < r[3] + 0.06 && v[3] > r[1] - 0.06));
      for (const g of longer(S, rb)) for (let u = g.a + 0.95; u < g.b - 0.9 && hung < 9; u += 0.2) {
        if (taken(S.rect(g, u - 0.88, u + 0.88, 0.01, 0.5))) continue;
        const ob = flat[n % 3], sp = ob === 'framed prints' ? stocked(S.make(ob, null, null, { w: 1.3, h: 0.95 }, 'bay' + (n % 2)), nth(S)) : fixture(S, ob, null, { w: 1.5 }), low = S.L.fp(sp), ok = S.attempt(() => !!S.onWall(rb, g, u, sp, { role: ob, z: ob === 'framed prints' ? 1.2 - low.mn[2] : 0, off: 0.004, hung: ob !== 'tool wall', free: true }) && passable(S));
        n++; if (ok) { hung++; u += 2.4 + 0.7 * (n % 3); }
      }
    }
    const open = S.plan.areas.filter((a) => !a.inset && !a.room), X = S.def.extras || {}, seen = open.filter((a) => /reception|checkout|waiting chairs/.test(a.kind));
    for (const a of seen) if (a.kind !== 'checkout' && !S.plan.areas.some((q) => q.kind === 'waiting chairs')) if (S.attempt(() => seat(S, a, 2) && passable(S))) break;
    if (X['framed prints'] && S.rnd() < X['framed prints']) for (const a of seen) { const g = longer(S, a).find((q) => q.len > 1.4 && S.clear(S.rect(q, q.a + 0.1, q.b - 0.1, 0.02, 0.2))); if (g && over1(S, a, g, (g.a + g.b) / 2, Math.min(2.2, g.len - 0.3), 0.9, 'prints')) break; }
    for (const a of seen) { tryKit(S, a, longer(S, a), 'filing cabinet', filer(S), { front: 0.6 }); }
    S.ways = reroute(S) || [];
  };

  // ---- a country club ------------------------------------------------------------------------------------------
  const CLUB_IN = new Set(['club', 'school', 'museum', 'police']), house = (S) => CLUB_IN.has(sells(S)), facing = (dx, dy) => Math.atan2(dx, -dy), countIn = (S, area, role) => S.L.pieces.filter((p) => p.area === area.id && p.role === role).length;
  const clubPiece = (obj, more) => (S) => (w) => fixture(S, obj, null, Object.assign(w ? { w } : {}, typeof more === 'function' ? more(S) : more));
  const golfTall = (S) => ({ h: Math.min(S.H - 0.4, tallH(S) + 0.05) }), deskOf = clubPiece('concierge desk'), console1 = clubPiece('console table'), bench1 = clubPiece('hall bench'), case1 = clubPiece('trophy case', golfTall), honor1 = clubPiece('honor board'), art1 = (S, w) => { const sp = fixture(S, 'portrait', null, { w, h: w * (0.72 + 0.1 * (nth(S) % 3)) }); S.artN = S.artN == null ? Math.floor(S.rnd() * 64) : S.artN + 9; sp.colors = Object.assign({}, sp.colors, { seed: (S.artN % 64) + (S.mood.joined ? 64 : 0) }); return sp; }; // (the next scene in the next light)
  // a picture over what stands at u of a wall, sconces along the wall where there is room for them
  const artOver = (S, area, g, u, w, z = 1.6) => { const sp = art1(S, w), f = S.L.fp(sp), top = S.H - 0.25; if (z + f.mx[2] > top) z = top - f.mx[2]; return z < 1.2 ? null : S.onWall(area, g, u, sp, { role: 'portrait', z, off: 0, hung: true, free: true }); };
  const sconces = (S, area, walls, pitch = 3.6) => { const sp = fixture(S, 'wall sconce'); for (const g of walls) { if (g.len < 1.2) continue; const n = Math.round((g.len - 0.6) / pitch), at = n < 1 ? [(g.a + g.b) / 2] : Array.from({ length: n + 1 }, (_, i) => g.a + 0.3 + ((g.len - 0.6) * i) / n); for (const u of at) { const q0 = S.at(g, u, 0); if (S.L.pieces.some((p) => p.role === 'wall sconce' && Math.hypot(p.x - q0[0], p.y - q0[1]) < 1.3)) continue; for (const d of [0, 0.18, -0.18]) if (u + d > g.a + 0.16 && u + d < g.b - 0.16 && S.onWall(area, g, u + d, sp, { role: 'wall sconce', z: 1.62, off: 0, hung: true, free: true })) break; } } };
  // what stands along a hall's wall: each thing in turn at an even pitch, its picture over it, floor before it kept
  const alongHall = (S, area, g, seq, o = {}) => {
    const pitch = o.pitch || 2.3, n = Math.max(1, Math.round(g.len / pitch)), c = g.len / n; let on = 0;
    for (let i = 0; i < n; i++) {
      const u = g.a + c * (i + 0.5), kind = seq[(i + (o.from || 0)) % seq.length], room = c - 0.35, art = Math.min(1.1, room - 0.1);
      if (room < 0.55) continue;
      const put = (sp, role, m = {}) => { const p = S.wide(sp) > c - 0.1 ? null : S.attempt(() => { const q = S.onWall(area, g, u, sp, Object.assign({ role, off: 0.02 }, m)); return q && S.clear(S.rect(g, u - S.wide(sp) / 2, u + S.wide(sp) / 2, S.deep(sp) + 0.03, S.deep(sp) + (o.front || 0.75)), null, { in: area.rect }) && passable(S) && q; }); if (p) on++; return p; };
      if (kind === 'console' && !o.shallow && put(console1(S)(Math.min(1.5, room)), 'console table')) artOver(S, area, g, u, Math.min(1.05, art));
      else if (kind === 'bench' && !o.shallow && put(bench1(S)(Math.min(1.5, room)), 'hall bench')) artOver(S, area, g, u, Math.min(1.2, art), 1.25);
      else if (kind === 'case' && !o.shallow && room > 0.95 && put(case1(S)(Math.min(1.7, room)), 'trophy case')) continue;
      else if (kind === 'honor' && room > 0.85) { const sp = honor1(S)(Math.min(1.4, room)); if (S.onWall(area, g, u, sp, { role: 'honor board', z: Math.min(1.0, S.H - 0.3 - S.L.fp(sp).mx[2]), off: 0, hung: true, free: true })) on++; }
      else if (artOver(S, area, g, u, Math.min(1.2, art), 1.2)) on++;
    }
    return on;
  };
  const galleryHall = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, w = x1 - x0, d = y1 - y0, up = d >= w, L = up ? d : w, s = up ? w : d, sides = up ? ['w', 'e'] : ['n', 's'], both = s >= 2.75, one = s >= 2.15, rw = Math.max(0.8, Math.min(2.4, both ? s - 1.35 : one ? s - 1.0 : s - 0.7)), n = Math.max(1, Math.ceil((L - 0.6) / 13.9)), len = (L - 0.6 - 0.5 * (n - 1)) / n;
    for (let i = 0; i < n; i++) { const c = 0.3 + len / 2 + i * (len + 0.5), sp = fixture(S, 'hall runner', null, { w: rw, d: len }), shift = one && !both ? -0.24 : 0, p = S.put(area, sp, up ? (x0 + x1) / 2 + shift : x0 + c, up ? y0 + c : (y0 + y1) / 2 + shift, up ? 0 : PI / 2, 0.001, { role: 'hall runner', sure: true, group: 'runner ' + area.id }); if (p) p.must = true; }
    const SEQ = /cases/.test(layout) ? ['case', 'honor', 'bench', 'case', 'portrait'] : /benches/.test(layout) ? ['bench', 'portrait', 'console', 'portrait', 'honor'] : ['console', 'bench', 'portrait', 'case', 'honor'];
    // (a hall too narrow for both: all of it down one side, pictures down the other)
    const W = S.walls(area); W.filter((g) => sides.includes(g.side)).forEach((g, i) => alongHall(S, area, g, SEQ, { shallow: !(both || (one && g.side === sides[1])), from: g.side === sides[0] ? 0 : 2 + (i % 2), front: both ? 0.6 : 0.95 }));
    // (its ends: something to walk toward)
    for (const g of W.filter((q) => !sides.includes(q.side))) if (g.len > 1.1) alongHall(S, area, g, /cases/.test(layout) ? ['honor'] : ['console', 'honor'], { pitch: Math.max(2.3, g.len), shallow: s < 1.9 });
    sconces(S, area, W); if (S.rnd() < 0.7) for (let i = 0; i < 1 + L / 9 && both; i++) greenBy(S, area); bare(S, area); return true;
  });

  const welcomeDesk = antiqueFloor((S, area, layout) => {
    const W = longer(S, area), order = /side/.test(layout) ? ['w', 'e', 's'] : ['s', 'w', 'e'], walls = W.filter((g) => g.side !== 'n').sort((p, q) => order.indexOf(p.side) - order.indexOf(q.side));
    let r = served(S, area, { obj: 'concierge desk', mk: deskOf(S), lo: 1.4, hi: 2.4, lens: lensOf(S, area, 1.4, 2.4), walls }), g0 = r && r.g;
    if (!r) { const p = atFloor(S, area, () => [deskOf(S)(1.6), 'concierge desk'], [1.0, 0.8, 0.6]) || atFloor(S, area, () => [deskOf(S)(1.4), 'concierge desk'], [0.55, 0.45]); if (!p) return false; stays(p); S.plan.staff.push([p.rect[0], p.rect[1], p.rect[2], p.rect[3] + 0.9]); }
    else { const w = Math.min(1.2, r.u1 - r.u0 - 0.2); (S.rnd() < 0.5 ? artOver(S, area, r.g, r.u, w, 1.35) : S.onWall(area, r.g, r.u, honor1(S)(w), { role: 'honor board', z: 1.15, off: 0, hung: true, free: true })); }
    const ev = placed(S, area, single(S, area, () => [fixture(S, 'event board'), 'event board']), [0.35, 0.2], byStreet(S, area), 8); void ev; void g0;
    sconces(S, area, S.walls(area)); (S.bays = S.bays || {})[area.id] = [clubBays(S), { deep: 0.55, what: 'the hall table' }]; floorOf2(S, area, []); return true;
  });
  // (walls with nothing of their own: a table with a lamp, a bench, a club chair, then none)
  const clubBays = (S) => (i, room) => { const k = (S.clubN = (S.clubN || 0) + 1); if (k > 3 + (S.W * S.D) / 22) return null; const l = [[console1(S)(Math.min(1.5, Math.max(1.1, room - 0.3))), 'console table'], [bench1(S)(Math.min(1.5, Math.max(1.1, room - 0.3))), 'hall bench'], [case1(S)(Math.min(1.6, Math.max(0.9, room - 0.3))), 'trophy case']], q = l[k % (S.def.id === 'ballroom' ? 2 : 3)]; return S.wide(q[0]) < room - 0.06 ? q : null; };

  // seats round a low table: a sofa with its back to +y and two chairs facing it (chairs 0: the sofa alone; lamp: a
  // lamp table at the sofa's end), a rug under them
  const clubGroup = (S, area, o = {}) => {
    const so = o.two ? null : S.make('club sofa', null), ch0 = S.make('club chair', null), ch = so ? Object.assign({}, ch0, { cover: so.cover, colors: Object.assign({}, ch0.colors, { cover: so.colors.cover }) }) : ch0, tb = S.make('low table', area, { shape: [so ? 'rectangle' : 'round'], base: [so ? 'legs' : 'pedestal-disc'], frame: [so ? 'wood' : 'iron'], top: ['wood', 'marble'] }, so ? { W: 1.1 } : {}), lt = o.lamp ? fixture(S, 'side lamp table') : null;
    const cw = S.wide(ch), cd = S.deep(ch), sw = so ? S.wide(so) : 2 * cw + 0.2, sd = so ? S.deep(so) : cd, td = S.deep(tb), lw = lt ? S.wide(lt) + 0.06 : 0, w = Math.max(sw + 2 * lw, 2 * cw + 0.3), d = sd + 0.38 + td + (o.none ? 0 : 0.38 + cd);
    return { w: w + 0.04, d: d + 0.04, seats: 5, put: (x, y, t) => S.attempt(() => {
      const group = `lounge ${area.id} ${setNo(S)}`, P = (u, v) => [x + Math.cos(t) * u - Math.sin(t) * v, y + Math.sin(t) * u + Math.cos(t) * v], put = (sp, role, u, v, a) => stood(S, area, sp, role, ...P(u, v), t + a, { group });
      const top = d / 2 - sd / 2; if (so ? !put(so, 'club sofa', 0, top, 0) : ![-1, 1].every((e) => put(ch, 'club chair', e * (cw / 2 + 0.1), top, 0))) return null;
      const p = put(tb, 'low table', 0, d / 2 - sd - 0.38 - td / 2, 0); if (!p) return null;
      if (!o.none) for (const e of [-1, 1]) if (!put(ch, 'club chair', e * (cw / 2 + 0.13), -d / 2 + cd / 2, PI)) return null;
      if (lt) for (const e of [-1, 1]) put(lt, 'side lamp table', e * (sw / 2 + lw / 2), top + sd / 2 - S.deep(lt) / 2 - 0.05, 0);
      if (S.rnd() < 0.85) under(S, area, ...P(0, -sd / 4), t, w - 0.1, d - sd * 0.7, group);
      p.set = true; p.must = !!o.must; return p;
    }) };
  };
  const grandLobby = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), big = m2 > 34 ? 1.5 : 1.25, t = single(S, area, () => [fixture(S, 'center table', null, { w: big, d: big }), 'center table']); let p = null; for (const g of [1.5, 1.2, 1.0, 0.85, 0.7]) p = p || midst(S, area, t, g); if (!p) return false; stays(p);
    if (S.mood.joined) { const w = Math.min(2.4, Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) - 0.5), q = w < 1.8 ? null : S.put(area, fixture(S, 'compass floor', null, { w, d: w }), p.x, p.y, 0, 0.001, { role: 'compass floor', sure: true, group: p.group }); if (q) q.must = true; } else if (big > 1.4) under(S, area, p.x, p.y, area.rect[2] - area.rect[0] >= area.rect[3] - area.rect[1] ? 0 : PI / 2, 2.8, 2.0, p.group); S0.hang(S, area, S.size(S.make('lobby chandelier', area), { h: Math.min(1.2, S.H - 2.15) }), p.x, p.y, 0, 'lobby chandelier');
    if (S.rnd() < 0.75) kits(S, area, 'tall clock', () => S.make('tall clock', area), [0], [0.6, 0.45]);
    if (m2 > 26) spread(S, area, clubGroup(S, area, { two: true, none: !/either/.test(layout) }), 0.85, { max: Math.floor(m2 / 26) }); if (m2 > 55) spread(S, area, clubGroup(S, area), 0.9, { max: Math.floor(m2 / 60) });
    sconces(S, area, S.walls(area)); (S.bays = S.bays || {})[area.id] = [clubBays(S), { deep: 0.55, what: 'the hall table' }]; floorOf2(S, area, [upTo(2, clubGroup(S, area, { two: true })), upTo(3, clubGroup(S, area, { two: true, none: true }))]); return true;
  });
  // the fire on a wall, seats round it: two sofas face to face before it, or one facing it, chairs closing the group
  const byFire = (S, area, o = {}) => {
    const fp = fixture(S, 'club fireplace', null, { w: 1.6 }), so = S.make('club sofa', null), ch0 = S.make('club chair', null), ch = Object.assign({}, ch0, { cover: so.cover, colors: Object.assign({}, ch0.colors, { cover: so.colors.cover }) }), tb = S.make('low table', area, { shape: ['rectangle'], base: ['legs'], frame: ['wood'], top: ['wood', 'marble'] }, { W: 1.1 }), sw = S.wide(so), sd = S.deep(so), cw = S.wide(ch), cd = S.deep(ch), tw = S.wide(tb), td = S.deep(tb), fd = S.deep(fp);
    const PLANS = {
      two: () => { const v = fd + 1.0 + sw / 2, e = td / 2 + 0.42 + sd / 2; return { wide: 2 * e + sd, deep: v + sw / 2, l: [[so, 'club sofa', -e, v, 'in'], [so, 'club sofa', e, v, 'in'], [tb, 'low table', 0, v, 'long'], [ch, 'club chair', -cw / 2 - 0.12, v + sw / 2 + 0.3 + cd / 2, 'fire'], [ch, 'club chair', cw / 2 + 0.12, v + sw / 2 + 0.3 + cd / 2, 'fire']] }; },
      one: () => { const v = fd + 1.15 + td / 2, e = tw / 2 + 0.42 + cd / 2; return { wide: 2 * e + cd, deep: v + td / 2 + 0.4 + sd, l: [[tb, 'low table', 0, v, 'fire'], [ch, 'club chair', -e, v, 'in'], [ch, 'club chair', e, v, 'in'], [so, 'club sofa', 0, v + td / 2 + 0.4 + sd / 2, 'fire']] }; },
      small: () => { const v = fd + 0.95 + cd / 2, e = 0.3 + cd / 2 + 0.28; return { wide: 2 * e + cd, deep: v + 0.6, l: [[ch, 'club chair', -e, v, 'in'], [ch, 'club chair', e, v, 'in']] }; },
    };
    for (const k of o.kinds || ['two', 'one', 'small']) { const q = PLANS[k](); for (const g of longer(S, area)) { if (g.len < 1.75) continue; const e = g.ax ? [1, 0] : [0, 1], mid = (g.a + g.b) / 2, us = range(g.a + 0.85, g.b - 0.85, 0.2).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)); for (const u of us) {
      const r = S.rect(g, u - q.wide / 2, u + q.wide / 2, 0.02, q.deep); if (!inside(r, within(area, 0.02))) continue;
      const got = S.attempt(() => {
        const group = `fire ${area.id}`, p = S.onWall(area, g, u, fp, { role: 'club fireplace', off: 0.005, group }); if (!p) return null; p.must = true; p.wallAt = g; p.u = u;
        for (const [sp, role, a, v, look] of q.l) { const dir = look === 'fire' ? [-g.n[0], -g.n[1]] : look === 'long' ? e : [-Math.sign(a) * e[0], -Math.sign(a) * e[1]], c = stood(S, area, sp, role, ...S.at(g, u + a, v), facing(...dir), { group }); if (!c) return null; c.must = true; }
        if (k !== 'small') under(S, area, ...S.at(g, u, fd + 1.0 + (q.deep - fd - 1.0) * 0.42), g.ax ? 0 : PI / 2, 2.8, 2.0, group);
        S.aim('the fire', ...S.at(g, u + q.wide / 2 + 0.3, q.deep - 0.3), null, 0.7); return passable(S) && p;
      });
      if (got) { artOver(S, area, g, u, 1.05, 1.62); return got; }
    } } }
    return null;
  };
  const firesideLounge = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), kinds = m2 < 22 ? ['one', 'two', 'small'] : ['two', 'one', 'small']; if (!byFire(S, area, { kinds })) { if (!surely(S, area, 'club fireplace', (w) => fixture(S, 'club fireplace', null, { w }), [1.6, 1.4])) return false; }
    if (!hasIn(S, area, 'club sofa')) { let ok = null; for (const g of [0.7, 0.5, 0.35]) ok = ok || midst(S, area, clubGroup(S, area, { must: true }), g) || midst(S, area, clubGroup(S, area, { must: true, none: true }), g); if (!ok && !tryKit(S, area, longer(S, area), 'club sofa', S.make('club sofa', null), { front: 0.5, must: true })) return false; }
    if (!hasIn(S, area, 'club chair') && !tryKit(S, area, longer(S, area), 'club chair', S.make('club chair', null), { front: 0.45, must: true })) return false;
    spread(S, area, clubGroup(S, area, { lamp: true }), 0.8, { max: /two/.test(layout) ? 1 + Math.floor(m2 / 34) : Math.floor(m2 / 30) }); if (S.rnd() < 0.7) placed(S, area, single(S, area, () => [S.make('globe stand', area), 'globe stand']), [0.12, 0.05], corner(area), 6);
    placed(S, area, single(S, area, () => [fixture(S, 'side lamp table'), 'side lamp table']), [0.06, 0.03], corner(area), 6); greenBy(S, area); sconces(S, area, S.walls(area)); (S.bays = S.bays || {})[area.id] = [clubBays(S), { deep: 0.55, what: 'the side table' }]; floorOf2(S, area, [upTo(2, clubGroup(S, area, { two: true, none: true }))]); return true;
  });
  const trophyHall = antiqueFloor((S, area, layout) => {
    if (!surely(S, area, 'trophy case', case1(S), [1.8, 1.5, 1.2, 0.95])) return false;
    if (/honor/.test(layout)) for (const g of longer(S, area)) for (const u of [(g.a + g.b) / 2, g.a + 0.8, g.b - 0.8]) if (g.len > 1.2) { const sp = honor1(S)(Math.min(1.4, g.len - 0.2)); if (u - S.wide(sp) / 2 > g.a && u + S.wide(sp) / 2 < g.b && S.onWall(area, g, u, sp, { role: 'honor board', z: 1.0, off: 0, hung: true, free: true })) break; }
    wallsOf(S, area, bays((w) => [case1(S)(w), 'trophy case'], 0.92, 1.8), { deep: 0.52, front: 0.8, what: 'the trophies' }); if (m2Of(area) > 15) spread(S, area, m2Of(area) > 26 ? clubGroup(S, area, { two: true, none: true }) : single(S, area, () => [bench1(S)(1.4), 'hall bench']), 0.9, { max: Math.floor(m2Of(area) / 15) }); for (const g of longer(S, area)) if (g.len > 1.4) alongHall(S, area, g, ['portrait', 'honor'], { shallow: true, pitch: 1.7 }); floorOf2(S, area, []); return true;
  });
  const shelvesOf = (S) => (i, room) => { const n = Math.min(3, Math.floor((room - 0.1) / 0.84)); if (n < 1) return null; const wood = fixture(S, 'side lamp table').species; return [fixture(S, 'library shelves', ['oak', 'walnut', 'maple', 'cherry', 'pine'].includes(wood) ? { species: wood } : null, { bays: n + 0.01, bayW: Math.min(0.95, (room - 0.12) / n), height: Math.min(S.H - 0.25, S.caseTall = S.caseTall || 2.3 + 0.1 * Math.floor(S.rnd() * 4)), depth: 0.32 }), 'library shelves']; };
  const clubLibrary = antiqueFloor((S, area, layout) => {
    const next = shelvesOf(S), deep = S.deep(next(0, 3)[0]) + 0.04, fire = /fire/.test(layout) && m2Of(area) > 15 && byFire(S, area, { kinds: ['one', 'small'] }); void fire;
    if (!surely(S, area, 'library shelves', (w) => (next(0, w) || [null])[0], [2.8, 1.95, 1.05])) return false; wallsOf(S, area, next, { deep, front: 0.65, what: 'the books' });
    if (!hasIn(S, area, 'club chair')) { let ok = null; for (const g of [0.75, 0.55, 0.4]) for (const o of [{ none: false }, { two: true }, { two: true, none: true }]) ok = ok || midst(S, area, clubGroup(S, area, Object.assign({ must: true }, o)), g); if (!ok && !atFloor(S, area, () => [S.make('club chair', null), 'club chair'], [0.4, 0.2])) return false; }
    spread(S, area, clubGroup(S, area, { two: true }), 0.75, { max: Math.floor(m2Of(area) / 22) }); placed(S, area, single(S, area, () => [S.make('globe stand', area), 'globe stand']), [0.15, 0.05], corner(area), 8); placed(S, area, single(S, area, () => [fixture(S, 'side lamp table'), 'side lamp table']), [0.06, 0.03], corner(area), 6); floorOf2(S, area, []); return true;
  });
  const cardRoom = antiqueFloor((S, area, layout) => {
    const ch = Object.assign({}, fixture(S, 'card chair')), cw = S.wide(ch), cd = S.deep(ch), tb = () => fixture(S, 'card table', null, { w: 1.05, d: 1.05 }), tw = S.wide(tb()), r = tw / 2 + cd / 2 - 0.2, side = 2 * (r + cd / 2) + 0.03; void cw;
    const set = { w: side, d: side, seats: 4, put: (x, y, t) => S.attempt(() => { const group = `cards ${area.id} ${setNo(S)}`, p = stood(S, area, tb(), 'card table', x, y, t, { group }); if (!p) return null; for (let i = 0; i < 4; i++) { const a = t + (i * PI) / 2, u = [Math.sin(a), -Math.cos(a)]; if (!stood(S, area, ch, 'card chair', x + u[0] * r, y + u[1] * r, facing(-u[0], -u[1]), { group })) return null; } p.set = true; return p; }) };
    if (m2Of(area) > 22 && S.rnd() < 0.6) kits(S, area, 'club fireplace', (w) => fixture(S, 'club fireplace', null, { w }), [1.6], [1.2, 0.9]);
    let n = 0; for (const g of [0.75, 0.55, 0.4, 0.25]) if (!n) n = spread(S, area, set, g, { max: some(1, area, 10), stag: /round/.test(layout) }); if (!n) return false; S.L.pieces.filter((p) => p.area === area.id && /^card /.test(p.role)).slice(0, 5).forEach((p) => (p.must = true));
    placed(S, area, single(S, area, () => [fixture(S, 'side lamp table'), 'side lamp table']), [0.06, 0.03], corner(area), 6); for (const g of longer(S, area)) alongHall(S, area, g, ['portrait', 'bench', 'honor'], { front: 0.45, from: nth(S) % 3 }); sconces(S, area, S.walls(area)); bare(S, area); return true;
  });

  const lockerLounge = antiqueFloor((S, area, layout) => {
    const W = longer(S, area).filter((g) => g.side !== 'n'), mk = (w) => fixture(S, 'attendant desk', null, { w }); let r = served(S, area, { obj: 'attendant desk', mk, lo: 1.4, hi: 1.8, lens: [1.6, 1.45], walls: W.sort((p, q) => (q.side !== 's') - (p.side !== 's')), end: true }); if (!r) { const p = atFloor(S, area, () => [mk(1.4), 'attendant desk'], [0.8, 0.6, 0.45]); if (!p) return false; stays(p); }
    let n = 0; for (const o of [{ lamp: true }, {}, { none: true }]) for (const g of [0.8, 0.6, 0.45]) if (!n && midst(S, area, clubGroup(S, area, Object.assign({ must: true }, o)), g)) n = 1; if (!n) { if (!tryKit(S, area, longer(S, area), 'club sofa', S.make('club sofa', null), { front: 0.5, must: true })) return false; } if (!hasIn(S, area, 'club chair') && !tryKit(S, area, longer(S, area), 'club chair', S.make('club chair', null), { front: 0.45, must: true })) return false;
    kits(S, area, 'juice and coffee bar', (w) => fixture(S, 'juice and coffee bar', null, { w }), [1.8, 1.5, 1.2], [0.8, 0.65]); if (oneGame.screen) oneGame.screen(S, area); const m2 = m2Of(area); spread(S, area, clubGroup(S, area), 0.8, { max: /two/.test(layout) ? 1 + Math.floor(m2 / 40) : Math.floor(m2 / 34) });
    greenBy(S, area); sconces(S, area, S.walls(area)); (S.bays = S.bays || {})[area.id] = [clubBays(S), { deep: 0.55, what: 'the side table' }]; floorOf2(S, area, [upTo(2, clubGroup(S, area, { two: true, none: true }))]); return true;
  });
  const lockerBays = antiqueFloor((S, area, layout) => {
    const h = Math.min(S.H - 0.4, tallH(S) + 0.1), D = 0.58, lk = (w) => fixture(S, 'club lockers', null, { w, h, d: D }), next = bays((w) => [lk(w), 'club lockers'], 0.86, 2.35), m2 = m2Of(area), [x0, y0, x1, y1] = area.rect, wide = x1 - x0 >= y1 - y0, bn = (w) => single(S, area, () => [fixture(S, 'club locker bench', null, { w }), 'club locker bench']);
    const walls = () => furnitureWalls(S, area, longer(S, area), { next, deep: 0.64, front: 0.95, hang: false, what: 'the lockers' }); (S.bays = S.bays || {})[area.id] = [next, { deep: 0.64, front: 0.95, hang: false, what: 'the lockers' }];
    const isles = (gap, max) => { let n = 0; for (const w of [2.3, 1.85, 1.4]) n += spread(S, area, backs(S, area, () => lk(w), 'club lockers'), gap, { max: max - n, turns: /off an aisle/.test(layout) ? (wide ? [1] : [0]) : undefined }); return n; };
    let n = walls(); const short = Math.min(x1 - x0, y1 - y0); if (short > 3.95 && !(/walls/.test(layout) && m2 < 45)) n += isles(short > 6 ? 1.5 : short > 4.6 ? 1.25 : 1.05, Math.max(1, Math.floor(m2 / 11))); if (!n && !surely(S, area, 'club lockers', lk, [2.3, 1.85, 1.4, 0.92])) return false;
    // (a bench in every aisle, room to walk both sides of it)
    let k = 0; for (const [w, g] of [[1.8, 0.95], [1.5, 0.75], [1.5, 0.55], [1.2, 0.42], [0.95, 0.36], [0.9, 0.25]]) if (k < 1 + m2 / 16) k += spread(S, area, bn(w), g, { loose: k > 0, max: Math.ceil(1 + m2 / 16 - k) }); if (!k) return false; S.L.pieces.filter((p) => p.area === area.id && p.role === 'club locker bench').slice(0, 1).forEach(stays);
    for (let i = 0; i < 1 + m2 / 60; i++) kits(S, area, 'shoe tray', (w) => fixture(S, 'shoe tray', null, { w }), [0.88, 0.68], 0.4); floorOf2(S, area, [upTo(3, bn(0.95))]); return true;
  });
  const groomingWall = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'grooming vanity', null, { w }), sp = fixture(S, 'vanity stool'), seatAt = (p) => { const g = p.wallAt, w = S.wide(p.spec), k = Math.max(1, Math.round(w / 1.15)); let n = 0; for (let i = 0; i < k; i++) { const u = p.u - w / 2 + (w * (i + 0.5)) / k, q = S.attempt(() => { const c = S.put(area, sp, ...S.at(g, u, S.deep(p.spec) + 0.04 + S.deep(sp) / 2), g.ang, 0, { role: 'vanity stool', group: p.group }); return c && passable(S) && c; }); if (q) { stays(q); n++; } } return n; };
    let n = 0; const row = (walls) => { for (const f of [1.25, 1.05, 0.9, 0.75]) { let p = null; S.attempt(() => { p = kit(S, area, walls, 'grooming vanity', [2.4, 2.1, 1.8, 1.5, 1.2, 0.9].map(mk), { front: f, must: true, group: `vanity ${area.id} ${setNo(S)}` }); return !!p && passable(S); }) || (p = null); if (p) { p.must = true; return p; } } return null; };
    const p = row(longer(S, area)); if (!p) return false; n = seatAt(p); const far = { n: 's', s: 'n', w: 'e', e: 'w' }[p.wallAt.side], q = /facing/.test(layout) ? row(longer(S, area).filter((g) => g.side === far)) : p.wallAt.len > S.wide(p.spec) + 1.0 ? row(S.walls(area).filter((g) => g.side === p.wallAt.side)) : null; if (q) n += seatAt(q); if (!n) { const s2 = atFloor(S, area, () => [sp, 'vanity stool'], [0.3, 0.12, 0.03]); if (!s2) return false; stays(s2); }
    kits(S, area, 'towel stand', (w) => fixture(S, 'towel stand', null, { w }), [0.85, 0.65], [0.5, 0.4]); kits(S, area, 'tall mirror', () => S.make('tall mirror', area), [0], 0.6); greenBy(S, area); (S.bays = S.bays || {})[area.id] = [(i, room) => (i || room < 0.75 ? null : [fixture(S, 'towel stand', null, { w: Math.min(0.85, room - 0.1) }), 'towel stand']), {}]; floorOf2(S, area, []); return true;
  });
  const showers = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'shower stall', null, { w, d: 1.15 }), next = bays((w) => [mk(w), 'shower stall'], 0.97, 1.14), L = longer(S, area), far = { n: 's', s: 'n', w: 'e', e: 'w' }[L[0].side], own = L.filter((g) => g.side === L[0].side), W = /facing/.test(layout) ? own.concat(L.filter((g) => g.side === far)) : own; let n = 0; const o = (front) => ({ next, deep: 1.24, front, hang: false, off: 0.01, what: 'the showers' });
    for (const [l, f] of [[W, 0.95], [own, 0.8], [L, 0.8], [L, 0.65]]) if (!n) n = furnitureWalls(S, area, l, o(f)); if (!n && !surely(S, area, 'shower stall', mk, [1.0])) return false; S.L.pieces.filter((p) => p.area === area.id && p.role === 'shower stall').slice(0, 1).forEach((p) => (p.must = true)); if (m2Of(area) > 16) furnitureWalls(S, area, L, o(1.0));
    kits(S, area, 'towel stand', (w) => fixture(S, 'towel stand', null, { w }), [0.85, 0.65], [0.55, 0.4]); hookRail(S, area); kits(S, area, 'club locker bench', (w) => fixture(S, 'club locker bench', null, { w }), [1.5, 1.2, 0.95], 0.5); bare(S, area); return true;
  });
  const shoeService = antiqueFloor((S, area, layout) => {
    const sh = shelf(S, 'shoe shelves', ['shoes'], { d: 0.36, max: 1.5 }), one = (w) => fixture(S, 'shoe shelves', { goods: 'shoes' }, { w, h: tallH(S), d: 0.36 }), a = () => surely(S, area, 'shoe service bench', (w) => fixture(S, 'shoe service bench', null, { w }), [1.6, 1.35, 1.1, 1.0]), b = () => surely(S, area, 'shoe shelves', one, [1.4, 1.1, 0.8]); void layout;
    if (!S.attempt(() => a() && b()) && !S.attempt(() => b() && a())) return false; (S.bays = S.bays || {})[area.id] = [sh, {}]; floorOf2(S, area, []); return true;
  });

  // the golf shop: clubs, bags, clothes, hats, shoes, balls
  const clubsUp = (S) => bays((w) => [fixture(S, 'golf club display', null, Object.assign({ w }, golfTall(S))), 'golf club display'], 1.02, 2.2), hatsUp = (S) => bays((w) => [fixture(S, 'hat wall', null, Object.assign({ w }, golfTall(S))), 'hat wall'], 0.82, 1.5), shoesUp = (S) => shelf(S, 'golf shoe wall', ['shoes'], { d: 0.36, max: 1.5 }), bagsUp = (S) => bays((w) => [fixture(S, 'golf bag stand', null, { w }), 'golf bag stand'], 0.82, 1.95), ballsUp = (S) => bays((w) => [fixture(S, 'golf ball display', null, { w }), 'golf ball display'], 0.82, 1.45), glovesUp = (S) => bays((w) => [fixture(S, 'glove rack', null, { w: Math.min(w, 0.9) }), 'glove rack'], 0.52, 0.9);
  const golfRack = (S, w = 1.35) => () => { const q = fixture(S, 'golf shirt rack', { goods: deal(S, 'racks', ['mens', 'mens', 'womens']) }), rd = q.look === 'round' || q.look === 'cross'; return [S.size(q, rd ? { w: 1.14, d: 1.14, h: 1.45 } : { w, d: 0.57, h: q.look === 'double' ? 1.82 : 1.48 }), 'golf shirt rack']; }, shirtTable = (S, w = 1.4) => () => [fixture(S, 'folded shirt table', { goods: 'folded' }, { w, d: 0.8 }), 'folded shirt table'], putters1 = (S) => () => [fixture(S, 'putter rack', null, { w: 1.1 }), 'putter rack'];
  const golfWalls = (S) => { const l = [hatsUp(S), shoesUp(S), ballsUp(S), glovesUp(S), bagsUp(S)]; return (i, room) => { const k = S.golfN = (S.golfN == null ? Math.floor(S.rnd() * 5) : S.golfN + 1); for (let j = 0; j < 5; j++) { const q = l[(k + j) % 5](i, room); if (q) return q; } return null; }; };
  const golfClubs = antiqueFloor((S, area, layout) => { if (!surely(S, area, 'golf club display', (w) => fixture(S, 'golf club display', null, Object.assign({ w }, golfTall(S))), [2.2, 1.8, 1.4, 1.05])) return false; wallsOf(S, area, clubsUp(S), { deep: 0.5, front: 0.85, what: 'the clubs' }); if (/putter/.test(layout) || m2Of(area) > 12) spread(S, area, single(S, area, putters1(S)), 0.8, { max: 1 + Math.floor(m2Of(area) / 22) }); floorOf2(S, area, [upTo(1, single(S, area, putters1(S)))]); return true; });
  const golfBags = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'golf bag stand', null, { w }), isle = (w) => backs(S, area, () => mk(w), 'golf bag stand'); if (/island/.test(layout)) for (const [w, g] of [[1.6, 0.85], [1.2, 0.8], [0.9, 0.7]]) if (!hasIn(S, area, 'golf bag stand')) { const p = midst(S, area, isle(w), g); if (p) stays(p); } if (!hasIn(S, area, 'golf bag stand') && !surely(S, area, 'golf bag stand', mk, [1.9, 1.5, 1.2, 0.85])) return false; wallsOf(S, area, bagsUp(S), { deep: 0.6, front: 0.8, what: 'the bags' }); floorOf2(S, area, [upTo(1, isle(1.2)), upTo(1, isle(0.85))]); return true; });
  const golfClothes = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), rk = single(S, area, golfRack(S)), tb = single(S, area, shirtTable(S)), fg = single(S, area, figure(S)); let n = 0; const want = some(1, area, 5.5); if (/tables/.test(layout)) for (const g of [1.0, 0.85]) if (!n) n = spread(S, area, tb, g, { max: Math.max(1, Math.floor(want / 3)) });
    for (const g of [0.95, 0.8, 0.65, 0.5]) if (!hasIn(S, area, 'golf shirt rack')) spread(S, area, rk, g, { max: want }); if (!hasIn(S, area, 'golf shirt rack')) return false; S.L.pieces.filter((p) => p.area === area.id && p.role === 'golf shirt rack').slice(0, 1).forEach(stays); for (let i = 0; i < 1 + m2 / 25; i++) placed(S, area, fg, [0.5, 0.35], byStreet(S, area), 10); kits(S, area, 'tall mirror', () => S.make('tall mirror', area), [0], 0.8);
    wallsOf(S, area, mixBays((i, room) => (room > 1.45 ? [golfRack(S, 1.35)()[0], 'golf shirt rack'] : null), hatsUp(S), shoesUp(S)), { deep: 0.62, front: 0.8, what: 'the clothes' }); floorOf2(S, area, [upTo(3, tb), upTo(4, rk), upTo(2, fg)]); return true;
  });
  const hatsShoes = antiqueFloor((S, area, layout) => { const a = () => surely(S, area, 'hat wall', (w) => fixture(S, 'hat wall', null, Object.assign({ w }, golfTall(S))), [1.4, 1.1, 0.85]), b = () => surely(S, area, 'golf shoe wall', (w) => fixture(S, 'golf shoe wall', { goods: 'shoes' }, { w, h: tallH(S), d: 0.36 }), [1.4, 1.1, 0.8]); if (!S.attempt(() => a() && b()) && !S.attempt(() => b() && a())) return false; if (/bench/.test(layout) || m2Of(area) > 9) midst(S, area, single(S, area, () => [S.make('fitting bench', area), 'fitting bench']), 0.7); wallsOf(S, area, mixBays(shoesUp(S), hatsUp(S)), { deep: 0.44, front: 0.8, what: 'the shelves' }); floorOf2(S, area, []); return true; });
  const ballsGloves = antiqueFloor((S, area, layout) => { void layout; if (!surely(S, area, 'golf ball display', (w) => fixture(S, 'golf ball display', null, { w }), [1.45, 1.15, 0.85])) return false; kits(S, area, 'glove rack', (w) => fixture(S, 'glove rack', null, { w }), [0.9, 0.7, 0.52], [0.7, 0.55]); wallsOf(S, area, mixBays(glovesUp(S), ballsUp(S)), { deep: 0.52, front: 0.75, what: 'the balls' }); floorOf2(S, area, [upTo(1, single(S, area, shirtTable(S, 1.1)))]); return true; });
  const puttingGreen = antiqueFloor((S, area, layout) => {
    const w0 = area.rect[2] - area.rect[0], d0 = area.rect[3] - area.rect[1], s = Math.min(w0, d0), l = Math.max(w0, d0), wide = /wide/.test(layout); let p = null; for (const m of [0.75, 0.6, 0.45, 0.3]) for (const w of wide ? [2.4, 2.0, 1.6, 1.2] : [1.6, 1.3, 1.2]) for (const d of [5, 4.4, 3.8, 3.2, 2.7, 2.2]) if (!p && w <= s - m && d <= l - m) p = midst(S, area, single(S, area, () => [fixture(S, 'indoor putting green', null, { w, d }), 'indoor putting green']), Math.min(0.45, m / 2)); if (!p) return false; stays(p);
    placed(S, area, single(S, area, putters1(S)), [0.4, 0.25, 0.1], byWall(area), 8); (S.bays = S.bays || {})[area.id] = [golfWalls(S), { deep: 0.62, front: 0.6 }]; floorOf2(S, area, [upTo(1, single(S, area, putters1(S)))]); return true;
  });
  const fittingBay = antiqueFloor((S, area, layout) => {
    const w0 = area.rect[2] - area.rect[0], d0 = area.rect[3] - area.rect[1], long = d0 >= w0 ? ['n', 's'] : ['w', 'e'], W = longer(S, area).filter((g) => g.len > 2.5).sort((p, q) => (long.includes(q.side) - long.includes(p.side)) * (/across/.test(layout) ? 1 : 1) || q.len - p.len);
    for (const g of W) for (const w of [3.8, 3.4, 3.0, 2.7, 2.42]) { if (w > g.len - 0.06) continue; const depth = g.ax ? d0 : w0; if (depth < 4.2) continue; for (const u of [(g.a + g.b) / 2, g.a + w / 2 + 0.04, g.b - w / 2 - 0.04]) {
      const ok = S.attempt(() => {
        const group = 'bay ' + area.id, p = S.onWall(area, g, u, fixture(S, 'hitting screen', null, { w, h: Math.min(2.55, S.H - 0.3) }), { role: 'hitting screen', off: 0.02, group }); if (!p) return false; p.must = true;
        const mt = fixture(S, 'hitting mat', null, { w: 1.4, d: 1.4 }), v = Math.min(3.6, depth - 1.75), m = stood(S, area, mt, 'hitting mat', ...S.at(g, u, v), g.ang, { group }); if (!m) return false; m.must = true;
        const mo = fixture(S, 'launch monitor'), side = u - g.a > g.b - u ? -1 : 1; let q = null; for (const e of [side, -side]) for (const dv of [-0.55, -0.9, 0]) for (const du of [1.15, 1.35, 1.0]) q = q || stood(S, area, mo, 'launch monitor', ...S.at(g, u + e * du, v + dv), g.ang + PI, { group }); if (!q) return false; q.must = true;
        S.aim('the hitting mat', ...S.at(g, u, v + 1.05), m, 0.45); S.keep.push(S.rect(g, u - 0.8, u + 0.8, 0.45, v - 0.7)); return passable(S);
      });
      if (ok) { kits(S, area, 'golf club display', (q) => fixture(S, 'golf club display', null, Object.assign({ w: q }, golfTall(S))), [2.2, 1.8, 1.4, 1.05], [0.8, 0.6]); for (let i = 0; i < 2; i++) kits(S, area, 'club chair', () => S.make('club chair', null), [0], 0.5); (S.bays = S.bays || {})[area.id] = [clubsUp(S), { deep: 0.5, front: 0.7 }]; floorOf2(S, area, []); return true; }
    } }
    return false;
  });

  // the bag room: racks in rows, a counter to hand bags over, a bench to clean and mend at
  const bagRack = (S) => (w) => fixture(S, 'golf bag rack', null, { w, h: Math.min(2.5, S.H - 0.3) }), racksUp = (S) => bays((w) => [bagRack(S)(w), 'golf bag rack'], 0.92, 2.35), cart1 = (S, area) => single(S, area, () => [fixture(S, 'bag cart'), 'bag cart']);
  const bagRacks = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), next = racksUp(S), o = { deep: 0.6, front: 1.0, hang: false, what: 'the bags' }; if (!surely(S, area, 'golf bag rack', bagRack(S), [2.35, 1.85, 1.4, 0.95])) return false; const isle = () => { let n = 0; for (const [w, g] of [[2.3, 1.15], [1.7, 1.05], [1.2, 1.0]]) n += spread(S, area, backs(S, area, () => bagRack(S)(w), 'golf bag rack'), g, { max: Math.ceil(m2 / 8) }); return n; }; if (/rows/.test(layout)) { isle(); wallsOf(S, area, next, o); } else { wallsOf(S, area, next, o); isle(); } (S.bays = S.bays || {})[area.id] = [next, o];
    for (let i = 0; i < 1 + m2 / 45; i++) placed(S, area, cart1(S, area), [0.4, 0.2], byWall(area), 10); floorOf2(S, area, [upTo(3, backs(S, area, () => bagRack(S)(0.95), 'golf bag rack'))]); return true;
  });
  const bagDrop = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'bag drop counter', null, { w }), rk = bagRack(S), order = /side/.test(layout) ? ['w', 'e', 's'] : ['s', 'w', 'e'], walls = longer(S, area).filter((g) => g.side !== 'n').sort((p, q) => order.indexOf(p.side) - order.indexOf(q.side)), deep = S.deep(rk(0.95)) + 0.02;
    const r = served(S, area, { obj: 'bag drop counter', mk, lo: 1.3, hi: 2.4, lens: lensOf(S, area, 1.3, 4.2), walls, deep, behind: (g, u0, u1, group) => alongWall(S, area, (w) => rk(w), 'golf bag rack', 0.92, 2.38)(g, u0, u1, group) }); if (!r) { const p = atFloor(S, area, () => [mk(1.4), 'bag drop counter'], [0.95, 0.75, 0.55]); if (!p) return false; stays(p); }
    placed(S, area, cart1(S, area), [0.4, 0.2], byWall(area), 10); kits(S, area, 'golf bag stand', (w) => fixture(S, 'golf bag stand', null, { w }), [1.5, 1.1, 0.85], 0.7); (S.bays = S.bays || {})[area.id] = [(i, room) => (i < 1 && room > 1.2 ? [bench1(S)(Math.min(1.4, room - 0.08)), 'hall bench'] : racksUp(S)(i, room)), { deep: 0.6, front: 0.85 }]; floorOf2(S, area, []); return true;
  });
  const clubCleaning = antiqueFloor((S, area, layout) => {
    void layout; const a = () => surely(S, area, 'club cleaning sink', (w) => fixture(S, 'club cleaning sink', null, { w }), [1.4, 1.15, 0.95]), be = (w) => fixture(S, 'club repair bench', null, { w }), b = () => surely(S, area, 'club repair bench', be, [2.0, 1.7, 1.35]); if (!S.attempt(() => a() && b()) && !S.attempt(() => b() && a())) return false;
    kits(S, area, 'glove rack', (w) => fixture(S, 'glove rack', null, { w }), [0.7, 0.52], 0.55); (S.bays = S.bays || {})[area.id] = [mixBays(bays((w) => [be(w), 'club repair bench'], 1.32, 1.95), racksUp(S)), { deep: 0.68, front: 0.85 }]; floorOf2(S, area, [upTo(1, cart1(S, area))]); return true;
  });

  // the ballroom: round tables with their chairs, a dance floor or a head table or rows before a podium
  const roundSet = (S, area, w = 1.55) => { const tb = () => fixture(S, 'banquet table', null, { w, d: w }), ch = fixture(S, 'banquet chair'), cd = S.deep(ch), tw = S.wide(tb()), n = w > 1.72 ? 10 : 8, r = tw / 2 + cd / 2 + 0.0, side = 2 * (r + cd / 2) + 0.03; return { w: side, d: side, seats: n, put: (x, y, t) => S.attempt(() => { const group = `round ${area.id} ${setNo(S)}`, p = stood(S, area, tb(), 'banquet table', x, y, 0, { group }); if (!p) return null; for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n + PI / n + t, u = [Math.cos(a), Math.sin(a)]; if (!S.put(area, ch, x + u[0] * r, y + u[1] * r, facing(-u[0], -u[1]), 0, { role: 'banquet chair', group })) return null; } p.set = true; return p; }) }; };
  const ballRoom = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, w = x1 - x0, d = y1 - y0, m2 = w * d, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, W = longer(S, area), front = W.filter((g) => g.side !== 'n').sort((p, q) => (w >= d ? (q.side !== 's') - (p.side !== 's') : (q.side === 's') - (p.side === 's')) || q.len - p.len)[0] || W[0];
    const pod = (g, u) => S.attempt(() => { const p = S.onWall(area, g, u, fixture(S, 'podium'), { role: 'podium', off: 0.85 }); if (!p) return null; S.keep.push(S.rect(g, u - 1.2, u + 1.2, 1.4, 2.1), S.rect(g, u + 0.36, u + 1.1, 0.02, 2.1)); S.aim('the podium', ...S.at(g, u, 0.4), p, 0.5); S.plan.staff.push(S.rect(g, u - 0.4, u + 0.4, 0, 1.4)); return passable(S) && p; });
    if (/dance/.test(layout)) { let k = null; for (const q of [6.3, 5.4, 4.5, 3.6, 2.7]) { if (k || q * q > m2 * (m2 < 100 ? 0.1 : 0.15)) continue; const dx = w >= d ? (S.rnd() < 0.5 ? -1 : 1) * Math.max(0, w / 2 - q / 2 - 1.3) * (S.rnd() < 0.5 ? 1 : 0) : 0, x = cx + dx, y = dx ? cy : cy, r = [x - q / 2, y - q / 2, x + q / 2, y + q / 2]; if (!inside(r, within(area, 0.4)) || !S.clear(r)) continue; k = S.put(area, fixture(S, 'dance floor panels', null, { w: q, d: q }), x, y, 0, 0.001, { role: 'dance floor panels', sure: true }); if (k) { k.must = true; S.keep.push(r); S.plan.staff.push(r); } } }
    else if (/head/.test(layout)) { const g = front, u = (g.a + g.b) / 2, L = Math.min(7.2, g.len - 2.4), k = Math.max(1, Math.round(L / 2.4)), hw = Math.min(2.6, L / k); if (L > 1.8) S.attempt(() => { for (let i = 0; i < k; i++) { const c = u + (i - (k - 1) / 2) * hw, p = S.onWall(area, g, c, fixture(S, 'head table', null, { w: hw - 0.004 }), { role: 'head table', off: 1.28, group: 'head ' + area.id }); if (!p) return false; p.must = true; const n = Math.max(2, Math.round(hw / 0.62)), ch = fixture(S, 'banquet chair'); for (let j = 0; j < n; j++) if (!S.put(area, ch, ...S.at(g, c - hw / 2 + (hw * (j + 0.5)) / n, 1.28 - S.deep(ch) / 2 - 0.02), g.ang, 0, { role: 'banquet chair', group: 'head ' + area.id })) return false; } S.keep.push(S.rect(g, u - L / 2, u + L / 2, 0.05, 0.74), S.rect(g, u - L / 2 - 0.85, u - L / 2 - 0.02, 0.05, 2.7), S.rect(g, u - L / 2 - 0.85, u + L / 2, 2.18, 2.8)); S.plan.staff.push(S.rect(g, u - L / 2, u + L / 2, 0, 1.2)); S.aim('behind the head table', ...S.at(g, u, 0.4), null, 0.5); return passable(S); }) && pod(g, u + L / 2 + 0.55 < g.b - 0.4 ? u + L / 2 + 0.55 : u - L / 2 - 0.55); }
    else { const g = front, u = (g.a + g.b) / 2; pod(g, u); const ch = fixture(S, 'banquet chair'), cw = S.wide(ch) + 0.03, deep = (g.ax ? d : w) * 0.42, side = Math.min(9, Math.max(1, Math.floor((g.len / 2 - 1.5) / cw))); for (let v = 3.0; v < deep; v += 0.98) for (const e of [-1, 1]) S.attempt(() => { let n = 0; const group = `row ${area.id} ${setNo(S)}`; for (let i = 0; i < side; i++) { const p = S.put(area, ch, ...S.at(g, u + e * (0.72 + cw * (i + 0.5)), v), g.ang + PI, 0, { role: 'banquet chair', group }); if (!p) break; p.set = !n; n++; } return n > 1 && passable(S); }); }
    const tw = m2 > 150 && S.rnd() < 0.5 ? 1.8 : 1.55; let n = 0; for (const [q, g] of [[tw, 0.62], [tw, 0.45], [1.55, 0.32], [1.5, 0.22]]) if (n < 2 || m2 / n > 16) n += spread(S, area, roundSet(S, area, q), g, { stag: S.rnd() < 0.5, max: Math.ceil(m2 / 8) }); if (!n) return false; S.L.pieces.filter((p) => p.area === area.id && p.role === 'banquet table').slice(0, 1).forEach((p) => { p.must = true; });
    if (S.H > 2.9 && S.rnd() < 0.8) { const nx = Math.max(1, Math.round(w / 5)), ny = Math.max(1, Math.round(d / 5)), sp = S.size(S.make('lobby chandelier', area), { h: Math.min(1.2, S.H - 2.15) }); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) S0.hang(S, area, sp, x0 + (w * (i + 0.5)) / nx, y0 + (d * (j + 0.5)) / ny, 0, 'lobby chandelier'); }
    sconces(S, area, W, 4); (S.bays = S.bays || {})[area.id] = [clubBays(S), { deep: 0.55, what: 'the side table' }]; floorOf2(S, area, [upTo(6, roundSet(S, area, 1.55))]); return true;
  });
  const functionBar = antiqueFloor((S, area, layout) => {
    const mk = (w) => fixture(S, 'portable bar', null, { w }), W = longer(S, area), r = served(S, area, { obj: 'portable bar', mk, lo: 1.5, hi: 2.4, lens: lensOf(S, area, 1.5, m2Of(area) > 18 ? 4.6 : 2.4), walls: W }); if (!r) { const p = atFloor(S, area, () => [mk(1.5), 'portable bar'], [0.9, 0.7, 0.5]); if (!p) return false; stays(p); }
    const bf = (w) => fixture(S, 'buffet table', null, { w }); if (/buffet/.test(layout) || m2Of(area) > 12) { if (!kits(S, area, 'buffet table', bf, [2.6, 2.2, 1.8, 1.5], [0.85, 0.7])) atFloor(S, area, () => [bf(1.8), 'buffet table'], [0.8, 0.65]); } sconces(S, area, W); (S.bays = S.bays || {})[area.id] = [(i, room) => (room > 1.6 && countIn(S, area, 'buffet table') < 3 ? [bf(Math.min(2.4, room - 0.08)), 'buffet table'] : clubBays(S)(i, room)), { deep: 0.86, front: 0.8, what: 'the buffet' }]; floorOf2(S, area, []); return true;
  });
  const foyerOf = antiqueFloor((S, area, layout) => {
    if (!surely(S, area, 'console table', console1(S), [1.6, 1.35, 1.12])) return false; const c = S.L.pieces.find((p) => p.area === area.id && p.role === 'console table'); if (c && c.wallAt) artOver(S, area, c.wallAt, c.u, 0.95); const ev = () => placed(S, area, single(S, area, () => [fixture(S, 'event board'), 'event board']), [0.35, 0.15], byStreet(S, area), 8); if (/easel/.test(layout)) ev();
    for (let i = 0; i < 1 + m2Of(area) / 16; i++) { const p = kits(S, area, 'hall bench', bench1(S), [1.5, 1.2], [0.7, 0.5]); if (p && p.wallAt) artOver(S, area, p.wallAt, p.u, 1.0, 1.25); } if (!/easel/.test(layout) && S.rnd() < 0.6) ev(); for (let i = 0; i < 1 + m2Of(area) / 20; i++) greenBy(S, area); if (m2Of(area) > 18) spread(S, area, clubGroup(S, area, { two: true, none: true }), 0.85, { max: Math.floor(m2Of(area) / 18) }); sconces(S, area, S.walls(area)); (S.bays = S.bays || {})[area.id] = [clubBays(S), { deep: 0.55, what: 'the hall table' }]; floorOf2(S, area, [upTo(1, clubGroup(S, area, { two: true, none: true }))]); return true;
  });
  const chairStore = antiqueFloor((S, area, layout) => {
    void layout; const ch = () => fixture(S, 'stacked chair cart'), tb = () => fixture(S, 'folded table cart'), a = () => surely(S, area, 'stacked chair cart', ch, [0]), b = () => surely(S, area, 'folded table cart', tb, [0]); if (!S.attempt(() => b() && a()) && !S.attempt(() => a() && b())) return false; const next = mixBays((i, room) => (room > 0.7 ? [ch(), 'stacked chair cart'] : null), (i, room) => (room > 0.95 ? [tb(), 'folded table cart'] : null));
    const o = { deep: 1.85, front: 0.8, hang: false, what: 'the carts' }; const [x0, y0, x1, y1] = area.rect, L = longer(S, area), pair = Math.min(x1 - x0, y1 - y0) > 4.8, on = (g) => (g.side === 'n' || g.side === 's') === (L[0].side === 'n' || L[0].side === 's'); const row = (l) => S.attempt(() => { furnitureWalls(S, area, l, Object.assign({ next }, o)); return passable(S); }), one = L.filter((g) => on(g) && g.side === L[0].side); (pair && row(L.filter(on))) || row(one) || row(L.filter((g) => on(g) && g.side !== L[0].side)) || row(L.filter((g) => !on(g)).slice(0, 1)); (S.bays = S.bays || {})[area.id] = [(i, room) => (room > 0.75 ? [S.make('storage rack', area, null, { w: Math.min(1.2, room - 0.08) }), 'storage rack'] : null), { deep: 0.62, front: 0.7 }]; floorOf2(S, area, []); return true;
  });
  // ---- a yacht club -------------------------------------------------------------------------------------------
  // what hangs on a wall at eye height, the middle of a wall first (ws: how wide it may be, the widest first)
  const hungOn = (S, area, obj, ws, o = {}) => {
    for (const w of ws) for (const g of o.walls || longer(S, area)) {
      const sp = fixture(S, obj, null, { w }), W1 = S.wide(sp), h = S.L.fp(sp).mx[2], z = Math.min(S.H - 0.2 - h, Math.max(1.22, (o.eye || 1.62) - h / 2)); if (W1 > g.len - 0.12 || z < 0.6) continue;
      const mid = (g.a + g.b) / 2; for (const u of range(g.a + W1 / 2 + 0.06, g.b - W1 / 2 - 0.06, 0.15).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))) { const p = S.onWall(area, g, u, sp, { role: obj, z, off: 0, hung: true, free: true, gap: 0.1 }); if (p) { p.wallAt = g; p.u = u; if (o.must) p.must = true; return p; } }
    }
    return null;
  };
  // a wall's worth of them in turn, as many as there is wall for
  const HANGS = { 'half model wall': [1.9, 1.5, 1.12], 'burgee display': [1.8, 1.4, 1.02], 'results board': [1.8, 1.4, 1.05], 'course board': [1.15, 0.95, 0.82], 'instrument wall': [1.2, 0.98], 'key and tag board': [1.2, 0.95, 0.82], 'knot board': [1.4, 1.1, 0.92], 'sailing whiteboard': [2.5, 2.1, 1.65] };
  // (no back room: the panel has its wall before the flags and boards take them all)
  const panelFirst = (S) => { if (!S.plan.areas.some((a) => ['storage', 'utility', 'office', 'kitchen', 'break room'].includes(a.kind))) S.plan.areas.filter((q) => !q.room && !q.inset).some((a) => panel(S, a)); };
  const hangs = (S, area, seq, max = 99, o) => { panelFirst(S); let n = 0; for (let i = 0, dry = 0; n < max && dry < seq.length; i++) { const k = seq[i % seq.length]; if (hungOn(S, area, k, HANGS[k], o)) { n++; dry = 0; } else dry++; } return n; };
  const must1 = (S, area, obj) => !!hungOn(S, area, obj, HANGS[obj], { must: true });
  // a desk with whoever works it behind, its front to those who come in; what hangs behind it
  const deskAt = (S, area, layout, obj, lo, hi, behind = []) => {
    const mk = (w) => fixture(S, obj, null, { w }), order = /side/.test(layout) ? ['w', 'e', 's'] : ['s', 'w', 'e'], walls = longer(S, area).filter((g) => g.side !== 'n').sort((p, q) => order.indexOf(p.side) - order.indexOf(q.side)), r = served(S, area, { obj, mk, lo, hi, lens: lensOf(S, area, lo, hi), walls, aisles: obj === 'school counter' ? [[1.4, 0.95], [1.25, 0.85], [1.1, 0.7]] : null });
    if (!r) { let p = null; for (const w of [Math.min(hi, lo + 0.3), lo]) for (const g of [1.0, 0.8, 0.6, 0.45]) p = p || atFloor(S, area, () => [mk(w), obj], [g]); if (!p) return false; stays(p); S.plan.staff.push([p.rect[0], p.rect[1], p.rect[2], p.rect[3] + 0.9]); }
    else if (behind.length) hangs(S, area, behind, 1, { walls: [r.g], eye: 1.62 });
    return true;
  };
  const yachtBench = (S) => (w) => fixture(S, 'hall bench', null, { w }), benchRun = (S) => bays((w) => [yachtBench(S)(w), 'hall bench'], 1.12, 1.6), cartOfY = (S) => { const sp = fixture(S, 'dock cart'); return Object.assign({}, sp, { colors: Object.assign({}, sp.colors, { seed: nth(S) }) }); };
  const modelGallery = antiqueFloor((S, area, layout) => {
    if (!must1(S, area, 'half model wall')) return false; const m2 = m2Of(area); if (/case/.test(layout) || m2 > 14) { const mk = (w) => fixture(S, 'ship model case', null, { w }), p = midst(S, area, single(S, area, () => [mk(1.4), 'ship model case']), 0.95) || kits(S, area, 'ship model case', mk, [1.45, 1.2], [0.8, 0.65]); if (p && m2 > 26) spread(S, area, single(S, area, () => [mk(1.3), 'ship model case']), 1.1, { max: Math.floor(m2 / 16) }); }
    kits(S, area, "ship's bell stand", () => fixture(S, "ship's bell stand"), [0], [0.6, 0.45]); hangs(S, area, ['half model wall', 'half model wall', 'burgee display'], 1 + Math.floor(m2 / 5)); sconces(S, area, S.walls(area)); (S.bays = S.bays || {})[area.id] = [(i, room) => (i % 2 ? null : benchRun(S)(i, room)), { deep: 0.5, front: 0.7, what: 'the bench' }]; floorOf2(S, area, []); return true;
  });
  const chartRoom = antiqueFloor((S, area, layout) => {
    let p = null; for (const w of [2.1, 1.8, 1.52]) for (const g of [0.95, 0.8, 0.65, 0.5]) p = p || midst(S, area, single(S, area, () => [fixture(S, 'chart table', null, { w, d: w > 2 ? 1.15 : 0.96 }), 'chart table']), g); if (!p) return false; stays(p);
    const next = shelvesOf(S), deep = S.deep(next(0, 3)[0]) + 0.04; if (!surely(S, area, 'library shelves', (w) => (next(0, w) || [null])[0], [2.8, 1.95, 1.05])) return false;
    if (/fire/.test(layout) && m2Of(area) > 22) byFire(S, area, { kinds: ['small', 'one'] }); if (!hasIn(S, area, 'club chair') && !tryKit(S, area, longer(S, area), 'club chair', S.make('club chair', null), { front: 0.4, must: true }) && !atFloor(S, area, () => [S.make('club chair', null), 'club chair'], [0.35, 0.15])) return false;
    kits(S, area, 'map cabinet', () => stocked(S.make('map cabinet', area), nth(S)), [0], [0.75, 0.6]); hangs(S, area, ['instrument wall'], 1); wallsOf(S, area, next, { deep, front: 0.65, what: 'the books' }); hangs(S, area, ['half model wall', 'burgee display'], 2);
    placed(S, area, single(S, area, () => [S.make('globe stand', area), 'globe stand']), [0.12, 0.05], corner(area), 8); placed(S, area, single(S, area, () => [S.make('club chair', null), 'club chair']), [0.35, 0.2], byWall(area), 8); floorOf2(S, area, []); return true;
  });
  const raceDesk = antiqueFloor((S, area, layout) => { if (!deskAt(S, area, layout, 'race desk', 1.52, 2.5, ['burgee display', 'results board'])) return false; kits(S, area, 'trophy engraving shelf', (w) => fixture(S, 'trophy engraving shelf', null, { w }), [1.5, 1.25, 1.02], [0.7, 0.55]); hangs(S, area, ['results board', 'burgee display'], 1 + Math.floor(m2Of(area) / 10)); (S.bays = S.bays || {})[area.id] = [benchRun(S), { deep: 0.5, front: 0.8 }]; floorOf2(S, area, []); return true; });
  const resultsWall = antiqueFloor((S, area, layout) => { if (!must1(S, area, 'results board')) return false; hangs(S, area, ['course board', 'results board', 'burgee display'], 1 + Math.floor(m2Of(area) / 4)); const b = [yachtBench(S), [1.6, 1.35, 1.12], [0.8, 0.6]]; for (let i = 0; i < (/bench/.test(layout) ? 2 : 1) + m2Of(area) / 16; i++) kits(S, area, 'hall bench', ...b); if (m2Of(area) > 16) spread(S, area, single(S, area, () => [yachtBench(S)(1.5), 'hall bench']), 0.95, { max: Math.floor(m2Of(area) / 16) }); (S.bays = S.bays || {})[area.id] = [bays((w) => [fixture(S, 'trophy engraving shelf', null, { w }), 'trophy engraving shelf'], 1.02, 1.55), { deep: 0.48, front: 0.8 }]; floorOf2(S, area, []); return true; });
  const flagTall = (S) => ({ h: Math.min(S.H - 0.3, 2.05) }), flagsUp = (S) => bays((w) => [fixture(S, 'signal flag locker', null, Object.assign({ w }, flagTall(S))), 'signal flag locker'], 1.02, 1.95);
  const flagLocker = antiqueFloor((S, area, layout) => { if (!surely(S, area, 'signal flag locker', (w) => fixture(S, 'signal flag locker', null, Object.assign({ w }, flagTall(S))), [1.95, 1.5, 1.02])) return false; const L = longer(S, area), own = S.L.pieces.find((p) => p.area === area.id && p.role === 'signal flag locker'); hangs(S, area, ['course board'], 1); furnitureWalls(S, area, /both/.test(layout) || !own.wallAt ? L : L.filter((g) => g.side === own.wallAt.side), { next: flagsUp(S), deep: 0.42, front: 0.85, hang: false, what: 'the flags' }); (S.bays = S.bays || {})[area.id] = [flagsUp(S), { deep: 0.42, front: 0.85 }]; floorOf2(S, area, []); return true; });
  // two tables back to back (or one), chairs drawn up to both long sides
  const meetSet = (S, area, w, two) => { const ch = S.make('chair', null), cd = S.deep(ch), tb = () => fixture(S, 'training table', null, { w, d: 0.66 }), td = S.deep(tb()), tw = S.wide(tb()), D = (two ? 2 : 1) * td, n = Math.max(2, Math.floor(tw / 0.68)), d = D + 2 * (cd - 0.12) + 0.04; return { w: tw + 0.04, d, seats: 2 * n, put: (x, y, t) => S.attempt(() => { const group = `meet ${area.id} ${setNo(S)}`, P = (u, v) => [x + Math.cos(t) * u - Math.sin(t) * v, y + Math.sin(t) * u + Math.cos(t) * v]; let first = null; for (const e of two ? [-1, 1] : [0]) { const p = stood(S, area, tb(), 'training table', ...P(0, e * (td / 2 + 0.003)), t + (e > 0 ? PI : 0), { group }); if (!p) return null; first = first || p; } for (const e of [-1, 1]) for (let i = 0; i < n; i++) if (!stood(S, area, ch, 'chair', ...P(-tw / 2 + (tw * (i + 0.5)) / n, e * (D / 2 - 0.12 + cd / 2)), t + (e < 0 ? PI : 0), { group })) return null; first.set = true; return first; }) }; };
  const committee = antiqueFloor((S, area, layout) => {
    void layout; let p = null; for (const [w, two] of [[1.8, true], [1.5, true], [1.8, false], [1.42, false]]) for (const g of [0.8, 0.6, 0.45]) p = p || midst(S, area, meetSet(S, area, w, two), g); if (!p) return false; p.must = true; S.L.pieces.filter((q) => q.group === p.group).forEach((q) => (q.must = true));
    const m2 = m2Of(area); if (m2 > 22) { const c = placed(S, area, single(S, area, () => [fixture(S, 'chart table', null, { w: 1.6, d: 0.96 }), 'chart table']), [0.85, 0.7], byWall(area), 14); void c; } if (m2 > 34) spread(S, area, meetSet(S, area, 1.5, false), 0.85, { max: Math.floor(m2 / 26) }); hangs(S, area, ['sailing whiteboard'], 1); hangs(S, area, ['instrument wall', 'burgee display', 'course board'], 1 + Math.floor(m2 / 9));
    (S.bays = S.bays || {})[area.id] = [mixBays(bays((w) => [fixture(S, 'trophy engraving shelf', null, { w }), 'trophy engraving shelf'], 1.02, 1.55), benchRun(S)), { deep: 0.48, front: 0.75 }]; floorOf2(S, area, []); return true;
  });
  const radioRoom = antiqueFloor((S, area, layout) => {
    void layout; const mk = (w) => fixture(S, 'radio desk', null, { w }), ch = S.make('desk chair', null), cd = S.deep(ch); let p = null; for (const f of [0.95, 0.8, 0.65]) for (const w of [1.65, 1.4, 1.22]) p = p || S.attempt(() => { const q = kit(S, area, longer(S, area), 'radio desk', mk(w), { front: f, must: true, group: 'radio ' + area.id }); if (!q || !q.wallAt) return null; const c = stood(S, area, ch, 'desk chair', ...S.at(q.wallAt, q.u, S.deep(q.spec) + cd / 2 - 0.12), q.wallAt.ang + PI, { group: q.group }); return c && passable(S) && q; }); if (!p) return surely(S, area, 'radio desk', mk, [1.4, 1.22]);
    hangs(S, area, ['instrument wall', 'course board'], 2); (S.bays = S.bays || {})[area.id] = [(i, room) => (i || room < 1.08 ? null : flagsUp(S)(0, Math.min(room, 1.6))), { deep: 0.42, front: 0.7 }]; floorOf2(S, area, []); return true;
  });
  const launchDesk = antiqueFloor((S, area, layout) => { if (!deskAt(S, area, layout, 'launch desk', 1.42, 2.3, ['key and tag board', 'burgee display'])) return false; hangs(S, area, ['key and tag board', 'instrument wall'], 2); (S.bays = S.bays || {})[area.id] = [benchRun(S), { deep: 0.5, front: 0.8 }]; floorOf2(S, area, []); return true; });
  const launchWaiting = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), one = backs(S, area, () => yachtBench(S)(1.5), 'hall bench'); if (/back to back/.test(layout)) for (const g of [1.0, 0.8]) if (!hasIn(S, area, 'hall bench')) { const p = midst(S, area, one, g); if (p) p.must = true; } if (!hasIn(S, area, 'hall bench') && !surely(S, area, 'hall bench', yachtBench(S), [1.6, 1.35, 1.12])) return false;
    hangs(S, area, ['instrument wall'], 1); furnitureWalls(S, area, longer(S, area), { next: benchRun(S), deep: 0.5, front: 0.85, hang: false, what: 'the benches' }); hangs(S, area, ['burgee display', 'half model wall', 'burgee display'], 1 + Math.floor(m2 / 9), { eye: 1.72 }); if (m2 > 16) spread(S, area, one, 0.95, { max: Math.floor(m2 / 14) }); greenBy(S, area); placed(S, area, single(S, area, () => [cartOfY(S), 'dock cart']), [0.35, 0.2], byWall(area), 8);
    (S.bays = S.bays || {})[area.id] = [benchRun(S), { deep: 0.5, front: 0.8 }]; floorOf2(S, area, [upTo(4, one), upTo(3, single(S, area, () => [yachtBench(S)(1.15), 'hall bench']))]); return true;
  });
  const cartBays = (S) => bays(() => [cartOfY(S), 'dock cart'], 0.74, 0.8), jacketsUp = (S) => bays((w) => [fixture(S, 'life jacket rack', null, { w }), 'life jacket rack'], 1.12, 1.85), cubbiesUp = (S) => bays((w) => [fixture(S, 'gear cubbies', null, { w }), 'gear cubbies'], 1.02, 1.75);
  const dockCarts = antiqueFloor((S, area, layout) => { if (!surely(S, area, 'dock cart', () => cartOfY(S), [0])) return false; const next = /jackets/.test(layout) ? (i, room) => (i % 3 === 2 ? jacketsUp(S)(i, room) : null) || cartBays(S)(i, room) : cartBays(S); wallsOf(S, area, next, { deep: 1.32, front: 0.7, hang: false, what: 'the carts' }); hangs(S, area, ['burgee display'], 1); (S.bays = S.bays || {})[area.id] = [jacketsUp(S), { deep: 0.6, front: 0.8 }]; floorOf2(S, area, []); return true; });
  const schoolDesk = antiqueFloor((S, area, layout) => { if (!deskAt(S, area, layout, 'launch desk', 1.42, 2.2, ['results board', 'burgee display'])) return false; hangs(S, area, ['results board', 'burgee display'], 1 + Math.floor(m2Of(area) / 12)); kits(S, area, 'hall bench', yachtBench(S), [1.5, 1.12], [0.8, 0.6]); (S.bays = S.bays || {})[area.id] = [benchRun(S), { deep: 0.5, front: 0.8 }]; floorOf2(S, area, []); return true; });
  const gearHall = antiqueFloor((S, area, layout) => {
    const jk = (w) => fixture(S, 'life jacket rack', null, { w }), cb = (w) => fixture(S, 'gear cubbies', null, { w }), a = () => surely(S, area, 'gear cubbies', cb, [1.75, 1.4, 1.02]), b = () => surely(S, area, 'life jacket rack', jk, [1.85, 1.5, 1.12]); if (!S.attempt(() => a() && b()) && !S.attempt(() => b() && a())) return false; const m2 = m2Of(area);
    if (/rows/.test(layout)) spread(S, area, single(S, area, () => [jk(1.7), 'life jacket rack']), 1.0, { max: Math.floor(m2 / 9) }); wallsOf(S, area, mixBays(jacketsUp(S), cubbiesUp(S)), { deep: 0.6, front: 0.9, what: 'the gear' }); spread(S, area, single(S, area, () => [yachtBench(S)(1.5), 'hall bench']), 0.9, { max: 1 + Math.floor(m2 / 14) }); floorOf2(S, area, [upTo(4, single(S, area, () => [jk(1.3), 'life jacket rack'])), upTo(3, single(S, area, () => [yachtBench(S)(1.2), 'hall bench']))]); return true;
  });
  // tables in rows, two chairs behind each, all facing the board; or tables round three sides of it
  const sailClass = antiqueFloor((S, area, layout) => {
    const ch = S.make('chair', null), cd = S.deep(ch), [x0, y0, x1, y1] = area.rect, long = x1 - x0 > y1 - y0 ? ['w', 'e'] : ['n', 's'], W = longer(S, area).filter((g) => g.len > 1.78).sort((p, q) => long.includes(q.side) - long.includes(p.side) || q.len - p.len);
    const desk = (g, u, v, turn, w, group) => { const tb = fixture(S, 'training table', null, { w, d: 0.62 }), c = Math.cos(turn), s = Math.sin(turn), [x, y] = S.at(g, u, v), t = stood(S, area, tb, 'training table', x, y, g.ang + turn, { group }); void c; void s; if (!t) return null; const a = g.ang + turn, off = S.deep(tb) / 2 - 0.12 + cd / 2; for (const e of [-1, 1]) { const q = stood(S, area, ch, 'chair', x + Math.cos(a) * e * w * 0.25 + Math.sin(a) * off, y + Math.sin(a) * e * w * 0.25 - Math.cos(a) * off, a + PI, { group }); if (!q) return null; } t.set = true; return t; };
    for (const shoe of /horseshoe/.test(layout) ? [true, false] : [false]) for (const g of W) { const depth = g.ax ? y1 - y0 : x1 - x0; if (depth < 3.6) continue; const ok = S.attempt(() => {
      const bd = hungOn(S, area, 'sailing whiteboard', HANGS['sailing whiteboard'], { walls: [g], must: true, eye: 1.55 }); if (!bd) return false; const rowsD = 0.62 + cd - 0.12, u0 = bd.u; S.keep.push(S.rect(g, u0 - 0.7, u0 + 0.7, 0.05, 1.3)); let n = 0;
      if (shoe) { const w = 1.5, span = g.len; for (let v = 2.0; v < depth - 1.6; v += w + 0.05) for (const e of [-1, 1]) { const u = e < 0 ? g.a + 0.75 + rowsD - 0.31 : g.b - 0.75 - rowsD + 0.31; if (S.attempt(() => desk(g, u, v, (e * g.sgn * PI) / 2, w, `class ${area.id} ${setNo(S)}`))) n++; } const k = Math.floor((span - 2 * (rowsD + 0.8)) / (w + 0.05)); for (let i = 0; i < k; i++) if (S.attempt(() => desk(g, (g.a + g.b) / 2 + (i - (k - 1) / 2) * (w + 0.05), depth - 0.85 - rowsD + 0.31, 0, w, `class ${area.id} ${setNo(S)}`))) n++; }
      else for (const w of [1.7, 1.5, 1.42]) { if (n) break; const aisle = 0.85, k = Math.max(1, Math.floor((g.len - 2 * 0.55 + aisle) / (w + aisle))); for (let v = 1.95; v + rowsD < depth - 0.3; v += rowsD + 0.72) for (let i = 0; i < k; i++) if (S.attempt(() => desk(g, (g.a + g.b) / 2 + (i - (k - 1) / 2) * (w + aisle), v, 0, w, `class ${area.id} ${setNo(S)}`))) n++; }
      return n > (shoe ? 2 : 0) && passable(S);
    }); if (ok) { S.L.pieces.filter((p) => p.area === area.id && p.role === 'training table').slice(0, 2).forEach((p) => S.L.pieces.filter((q) => q.group === p.group).forEach((q) => (q.must = true))); hangs(S, area, ['knot board', 'course board', 'instrument wall', 'burgee display'], 2 + Math.floor(m2Of(area) / 12)); (S.bays = S.bays || {})[area.id] = [cubbiesUp(S), { deep: 0.5, front: 0.75, what: 'the shelves' }]; floorOf2(S, area, []); return true; } }
    return false;
  });
  const knotCorner = antiqueFloor((S, area, layout) => { const t = single(S, area, () => [fixture(S, 'demonstration dinghy', null, { h: Math.min(2.45, S.H - 0.2) }), 'demonstration dinghy']); let p = null; for (const g of [0.95, 0.8, 0.65, 0.5, 0.35]) p = p || midst(S, area, t, g); if (!p) return false; stays(p); hangs(S, area, ['knot board', 'knot board', 'course board'], (/wall/.test(layout) ? 2 : 1) + Math.floor(m2Of(area) / 12)); (S.bays = S.bays || {})[area.id] = [benchRun(S), { deep: 0.5, front: 0.7 }]; floorOf2(S, area, [upTo(m2Of(area) > 18 ? 1 : 0, single(S, area, () => [fixture(S, 'life jacket rack', null, { w: 1.5 }), 'life jacket rack'])), upTo(3, single(S, area, () => [yachtBench(S)(1.2), 'hall bench']))]); return true; });
  const wetGear = antiqueFloor((S, area, layout) => { const mk = (w) => fixture(S, 'wet gear rail', null, { w }), t = (w) => single(S, area, () => [mk(w), 'wet gear rail']); let n = 0; if (/rows/.test(layout)) for (const [w, g] of [[1.9, 0.9], [1.6, 0.8], [1.35, 0.7]]) if (!n) n = spread(S, area, t(w), g, { max: some(1, area, 5) }); if (!n && !surely(S, area, 'wet gear rail', mk, [1.9, 1.6, 1.32])) { if (!atFloor(S, area, () => [mk(1.32), 'wet gear rail'], [0.6, 0.45, 0.35])) return false; } S.L.pieces.filter((p) => p.area === area.id && p.role === 'wet gear rail').slice(0, 1).forEach(stays); wallsOf(S, area, mixBays(bays((w) => [mk(w), 'wet gear rail'], 1.32, 1.95), benchRun(S)), { deep: 0.66, front: 0.8, hang: false, what: 'the wet gear' }); floorOf2(S, area, []); return true; });
  const sailFloor = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), mk = (w) => () => [fixture(S, 'sail table', null, { w, d: 1.25 }), 'sail table']; let p = null; for (const w of [3.8, 3.2, 2.8, 2.45]) for (const g of [1.1, 0.9, 0.75]) p = p || midst(S, area, single(S, area, mk(w)), g); if (!p) return false; stays(p); const sm = machines(S, area, 1.4, 1); let q = null; for (const g of [0.7, 0.5, 0.35]) q = q || placed(S, area, sm, [g], byWall(area), 30); if (!q) return false; q.must = true;
    if (/end to end/.test(layout) || m2 > 50) spread(S, area, single(S, area, mk(3.0)), 1.1, { max: Math.floor(m2 / 38) }); if (m2 > 40) spread(S, area, sm, 0.8, { max: Math.floor(m2 / 40) }); const dry = (w) => single(S, area, () => [fixture(S, 'sail hoist', null, { w, h: Math.min(2.35, S.H - 0.25) }), 'sail hoist']); for (const g of [0.8, 0.6]) if (!hasIn(S, area, 'sail hoist')) placed(S, area, dry(1.9), [g], byWall(area), 20);
    (S.bays = S.bays || {})[area.id] = [mixBays(bays((w) => [fixture(S, 'rope spools', null, { w, h: Math.min(S.H - 0.3, 2.1) }), 'rope spools'], 1.02, 1.7), (i, room) => (room > 1.0 ? [sailRack(S)(Math.min(room - 0.08, 1.9)), 'sail rack'] : null)), { deep: 0.7, front: 0.85, what: 'the racks' }]; floorOf2(S, area, [upTo(2, dry(1.7))]); return true;
  });
  const sailRack = (S) => (w) => fixture(S, 'sail rack', null, { w, h: Math.min(S.H - 0.25, 2.3) }), sailsUp = (S) => bays((w) => [sailRack(S)(w), 'sail rack'], 1.0, 2.3);
  const sailRacks = antiqueFloor((S, area, layout) => { const m2 = m2Of(area), o = { front: 1.0, hang: false, deep: S.deep(sailRack(S)(1.5)) + 0.06, what: 'the sails' }; if (!surely(S, area, 'sail rack', sailRack(S), [2.2, 1.8, 1.4, 1.0])) return false; const isle = () => { let n = 0; for (const [w, g] of [[2.2, 1.15], [1.7, 1.05], [1.2, 1.0]]) n += spread(S, area, backs(S, area, () => sailRack(S)(w), 'sail rack'), g, { max: Math.ceil(m2 / 9) }); return n; }; if (/rows/.test(layout)) { isle(); wallsOf(S, area, sailsUp(S), o); } else { wallsOf(S, area, sailsUp(S), o); isle(); } placed(S, area, single(S, area, () => [cartOfY(S), 'dock cart']), [0.4, 0.2], byWall(area), 8); floorOf2(S, area, [upTo(3, backs(S, area, () => sailRack(S)(1.05), 'sail rack'))]); return true; });
  const sparsRigging = antiqueFloor((S, area, layout) => { void layout; const sp = (w) => fixture(S, 'spar rack', null, { w, h: Math.min(2.0, S.H - 0.4) }), rb = (w) => fixture(S, 'rigging bench', null, { w }), a = () => surely(S, area, 'spar rack', sp, [3.1, 2.5, 2.1, 1.82]), b = () => surely(S, area, 'rigging bench', rb, [1.9, 1.6, 1.35]); if (!S.attempt(() => a() && b()) && !S.attempt(() => b() && a())) return false; const ro = bays((w) => [fixture(S, 'rope spools', null, { w, h: Math.min(S.H - 0.3, 2.1) }), 'rope spools'], 1.02, 1.7); kits(S, area, 'rope spools', (w) => ro(0, w + 0.1)[0], [1.6, 1.1], [0.7, 0.55]); (S.bays = S.bays || {})[area.id] = [mixBays(bays((w) => [sp(w), 'spar rack'], 1.82, 3.0), ro), { deep: 0.6, front: 0.85 }]; floorOf2(S, area, []); return true; });
  const sailDrop = antiqueFloor((S, area, layout) => { if (!deskAt(S, area, layout, 'launch desk', 1.42, 2.3, ['key and tag board', 'burgee display'])) return false; placed(S, area, single(S, area, () => [cartOfY(S), 'dock cart']), [0.4, 0.2], byWall(area), 10); hangs(S, area, ['burgee display', 'key and tag board'], 1); (S.bays = S.bays || {})[area.id] = [mixBays(benchRun(S), cartBays(S)), { deep: 0.5, front: 0.8 }]; floorOf2(S, area, []); return true; });
  const crestClothes = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), tb = (w) => single(S, area, () => [fixture(S, 'crest clothing table', null, { w }), 'crest clothing table']), rk = single(S, area, golfRack(S)), fg = single(S, area, figure(S)); let p = null; for (const w of [1.65, 1.4, 1.22]) for (const g of [1.0, 0.85, 0.7, 0.55]) p = p || midst(S, area, tb(w), g); if (!p) return false; stays(p); if (/tables/.test(layout)) spread(S, area, tb(1.4), 1.0, { max: Math.floor(m2 / 14) });
    const want = some(1, area, 6.5); for (const g of [0.95, 0.8, 0.65, 0.5]) if (!hasIn(S, area, 'golf shirt rack')) spread(S, area, rk, g, { max: want }); if (!hasIn(S, area, 'golf shirt rack')) return false; S.L.pieces.filter((q) => q.area === area.id && q.role === 'golf shirt rack').slice(0, 1).forEach(stays); for (let i = 0; i < 1 + m2 / 25; i++) placed(S, area, fg, [0.5, 0.35], byStreet(S, area), 10); kits(S, area, 'tall mirror', () => S.make('tall mirror', area), [0], 0.8);
    panelFirst(S); wallsOf(S, area, mixBays((i, room) => (room > 1.45 ? [golfRack(S, 1.35)()[0], 'golf shirt rack'] : null), hatsUp(S), shoesUp(S)), { deep: 0.62, front: 0.8, what: 'the clothes' }); hangs(S, area, ['burgee display'], 1); floorOf2(S, area, [upTo(3, tb(1.3)), upTo(4, rk), upTo(2, fg)]); return true;
  });
  // ---- a high school ------------------------------------------------------------------------------------------
  Object.assign(HANGS, { 'classroom whiteboard': [3.7, 3.0, 2.4, 1.85], 'school pinboard': [2.4, 1.8, 1.4, 1.12], scoreboard: [2.7, 2.2, 1.85], 'championship pennants': [4.2, 3.2, 2.3, 1.3] });
  const atSchool = (S) => /^school/.test(S.def.moods || ''), sch = (S, obj, more) => (w) => fixture(S, obj, null, Object.assign(w ? { w } : {}, more)), acrossS = { n: 's', s: 'n', w: 'e', e: 'w' };
  const deskChair = (S) => S.make('desk chair', null), pinsUp = (S, area, n = 1) => hangs(S, area, ['school pinboard'], n), flagBy = (S, area) => placed(S, area, single(S, area, () => [fixture(S, 'school flag'), 'school flag']), [0.12, 0.04], corner(area), 6);
  const lowCases = (S, tall) => (i, room) => { const n = Math.min(3, Math.floor((room - 0.1) / 0.84)); return n < 1 ? null : [fixture(S, 'library shelves', null, { bays: n + 0.01, bayW: Math.min(0.95, (room - 0.12) / n), height: tall ? Math.min(S.H - 0.25, 2.2) : 1.25, depth: 0.32 }), 'library shelves']; };
  const holdFirst = (S, area, role, n = 1) => S.L.pieces.filter((p) => p.area === area.id && p.role === role).slice(0, n).forEach((p) => S.L.pieces.filter((q) => q === p || (p.group && q.group === p.group)).forEach((q) => (q.must = true)));
  // a desk with its chair behind it (at +y), the front of it to -y, and chairs before it for whoever comes
  const deskSet = (S, area, clients = 0, w = 1.55) => { const dk = () => fixture(S, "teacher's desk", null, { w }), ch = deskChair(S), cc = clients ? S.make('client chair', null) : null, D = S.deep(dk()), cd = S.deep(ch), vd = cc ? S.deep(cc) + 0.06 : 0, d = D + cd - 0.1 + vd, y0 = -d / 2 + vd + D / 2; return { w: S.wide(dk()) + 0.03, d: d + 0.02, seats: 1, put: (x, y, t) => S.attempt(() => { const group = `desk ${area.id} ${setNo(S)}`, P = (u, v) => [x + Math.cos(t) * u - Math.sin(t) * v, y + Math.sin(t) * u + Math.cos(t) * v], p = stood(S, area, dk(), "teacher's desk", ...P(0, y0), t, { group }); if (!p || !stood(S, area, ch, 'desk chair', ...P(0, y0 + D / 2 - 0.1 + cd / 2), t, { group })) return null; for (let i = 0; i < clients; i++) if (!stood(S, area, cc, 'client chair', ...P((i - (clients - 1) / 2) * 0.75, y0 - D / 2 - vd / 2), t + PI, { group })) return null; p.set = true; return p; }) }; };
  // the wall whoever teaches stands at, first those with the length for it and none of the door's
  const frontWalls = (S, area, least = 1.95) => { const [x0, y0, x1, y1] = area.rect, D = S.plan.doors, ends = x1 - x0 > y1 - y0 + 0.6 ? ['w', 'e'] : y1 - y0 > x1 - x0 + 0.6 ? ['n', 's'] : ['w', 'e', 'n', 's'], doored = (g) => D.some((d) => ({ front: 'n', back: 's', left: 'w', right: 'e' }[d.wall] === g.side)); return S.shuffle(longer(S, area).filter((g) => g.len > least)).sort((p, q) => ends.includes(q.side) - ends.includes(p.side) || doored(p) - doored(q) || (Math.abs(q.len - p.len) > 0.8 ? q.len - p.len : 0)); };
  const deepOf = (area, g) => (g.ax ? area.rect[3] - area.rect[1] : area.rect[2] - area.rect[0]), spanOf = (area, g) => (g.ax ? [area.rect[0], area.rect[2]] : [area.rect[1], area.rect[3]]);
  // the board on wall g and its floor kept clear
  const boardOn = (S, area, g) => { const bd = hungOn(S, area, 'classroom whiteboard', HANGS['classroom whiteboard'], { walls: [g], must: true, eye: 1.55 }); if (bd) { const hw = S.wide(bd.spec) / 2; S.keep.push(S.rect(g, bd.u - Math.min(hw, 1.1), bd.u + Math.min(hw, 1.1), 0.05, 0.95)); } return bd; };
  const teacherAt = (S, area, g, bd) => { const set = deskSet(S, area), [lo, hi] = spanOf(area, g), l = [lo + set.w / 2 + 0.25, hi - set.w / 2 - 0.25]; for (const v of [set.d / 2 + 0.12, set.d / 2 + 0.35]) for (const u of S.rnd() < 0.5 ? l : l.slice().reverse()) for (const du of [0, 0.3, 0.6]) { const x = u + (u < (lo + hi) / 2 ? du : -du); if (S.attempt(() => set.put(...S.at(g, x, v), g.ang) && passable(S))) { holdFirst(S, area, "teacher's desk"); return true; } } void bd; return false; };
  // sets in ranks back from wall g, all turned to it: gu between two in a rank, gv from one rank to the next
  const ranks = (S, area, g, set, { v0 = 2.1, gu = 0.6, gv = 0.4, end = 0.35, side = 0.5, max = 99, turn = PI }) => { const [lo, hi] = spanOf(area, g), deep = deepOf(area, g), k = Math.max(1, Math.floor((hi - lo - 2 * side + gu) / (set.w + gu))), mid = (lo + hi) / 2; let n = 0; for (let v = v0 + set.d / 2; v + set.d / 2 <= deep - end; v += set.d + gv) for (let i = 0; i < k && n < max; i++) if (S.attempt(() => set.put(...S.at(g, mid + (i - (k - 1) / 2) * (set.w + gu), v), g.ang + turn) && passable(S))) n++; return n; };
  // several pupils' desks as one: at: [[along, out, which way it looks (0 on, 1 left, 2 back, 3 right)]]
  const pupils = (S, area, at, w, d) => ({ w, d, seats: at.length, put: (x, y, t) => S.attempt(() => { const group = `desks ${area.id} ${setNo(S)}`; let first = null; for (const [u, v, k] of at) { const p = stood(S, area, fixture(S, 'pupil desk'), 'pupil desk', x + Math.cos(t) * u - Math.sin(t) * v, y + Math.sin(t) * u + Math.cos(t) * v, t + (k * PI) / 2, { group }); if (!p) return null; first = first || p; } first.set = true; return first; }) });
  const classRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), one = pupils(S, area, [[0, 0, 0]], 0.62, 1.02), two = pupils(S, area, [[-0.31, 0, 0], [0.31, 0, 0]], 1.24, 1.02), pod = pupils(S, area, [[-0.52, -0.31, 1], [-0.52, 0.31, 1], [0.52, -0.31, 3], [0.52, 0.31, 3]], 2.1, 1.24), cap = Math.min(30, Math.ceil(m2 / 2.3)), least = Math.min(8, Math.floor(m2 / 6));
    for (const l of [layout, 'pairs', 'rows']) for (const g of frontWalls(S, area)) { const ok = S.attempt(() => {
      const bd = boardOn(S, area, g); if (!bd || !teacherAt(S, area, g, bd)) return false; let n = 0; const count = () => countIn(S, area, 'pupil desk');
      if (/horseshoe/.test(l)) { const [lo, hi] = spanOf(area, g), deep = deepOf(area, g); if (hi - lo < 5.6) return false; for (const back of [0.55, 1.8]) { const vb = deep - back - 0.5; if (count() >= cap || hi - lo - 2 * back < 4) break; for (let v = 2.6; v < vb - 0.9; v += 0.64) for (const e of [-1, 1]) S.attempt(() => one.put(...S.at(g, e < 0 ? lo + back + 0.51 : hi - back - 0.51, v), facing(...(g.ax ? [-e, 0] : [0, -e]))) && passable(S)); const k = Math.floor((hi - lo - 2 * back - 2.3) / 0.64); for (let i = 0; i < k; i++) S.attempt(() => one.put(...S.at(g, (lo + hi) / 2 + (i - (k - 1) / 2) * 0.64, vb), g.ang + PI) && passable(S)); } }
      else if (/four/.test(l)) { for (const gu of [0.95, 0.75]) if (!n) n = ranks(S, area, g, pod, { v0: 2.2, gu, gv: 0.8, side: 0.55, max: Math.floor(cap / 4) }); }
      else if (/pairs/.test(l)) n = ranks(S, area, g, two, { gu: 0.75, gv: 0.34, max: Math.floor(cap / 2) });
      else n = ranks(S, area, g, one, { gu: S.rnd() < 0.5 ? 0.56 : 0.66, gv: 0.34, max: cap });
      return count() >= least && passable(S);
    }); if (ok) { holdFirst(S, area, 'pupil desk', 2); flagBy(S, area); pinsUp(S, area, 2 + Math.floor(m2 / 40)); (S.bays = S.bays || {})[area.id] = [(i, room) => (countIn(S, area, 'library shelves') < 2 ? lowCases(S)(i, room) : null), { deep: 0.4, front: 0.7, what: 'the books' }]; const back = longer(S, area).filter((q) => q.side !== g.side); furnitureWalls(S, area, back, { next: S.bays[area.id][0], deep: 0.36, front: 0.6, hang: false, what: 'the books' }); floorOf2(S, area, []); return true; } }
    return false;
  });
  const stoolSet = (S, area, mk, role, front, back, k = 1) => satAt(S, area, mk, role, fixture(S, 'lab stool'), 'lab stool', front, back, { k, gap: 0.05 });
  const labRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), bench = (w, d) => () => fixture(S, 'lab bench', null, { w, d }), count = () => countIn(S, area, 'lab bench'), hood = () => surely(S, area, 'fume hood', sch(S, 'fume hood'), [1.8, 1.5, 1.22], { fronts: [0.95, 0.8, 0.65] });
    for (const l of [layout, 'facing']) for (const g of frontWalls(S, area)) { const ok = S.attempt(() => {
      const bd = boardOn(S, area, g); if (!bd || !hood()) return false; teacherAt(S, area, g, bd); let n = 0;
      if (/islands/.test(l)) { for (const [w, q] of [[2.3, 1.05], [1.9, 0.9], [1.75, 0.8]]) if (!n) n = ranks(S, area, g, stoolSet(S, area, bench(w, 1.25), 'lab bench', 2, 2), { v0: 1.9, gu: q + 0.1, gv: 0.85, side: 0.95, end: 0.6 }); }
      else if (/long/.test(l)) { for (const k of [4, 3, 2]) if (!n) n = ranks(S, area, g, stoolSet(S, area, bench(1.9, 0.8), 'lab bench', 0, 3 * k - 1, k), { v0: 2.0, gu: 0.95, gv: 0.8, side: 0.95, end: 0.6 }); }
      if (!n) for (const [w, q] of [[1.95, 0.95], [1.75, 0.8]]) if (!n) n = ranks(S, area, g, stoolSet(S, area, bench(w, 0.8), 'lab bench', 0, 2), { v0: 2.0, gu: q, gv: 0.75, side: 0.95, end: 0.6 });
      return count() >= Math.max(2, Math.floor(m2 / 22)) && passable(S);
    }); if (ok) { holdFirst(S, area, 'lab bench'); placed(S, area, single(S, area, () => [fixture(S, 'model skeleton'), 'model skeleton']), [0.15, 0.05], corner(area), 6); const cs = bays((w) => [fixture(S, 'lab glassware case', null, { w }), 'lab glassware case'], 0.92, 1.85); if (m2 > 90) kits(S, area, 'fume hood', sch(S, 'fume hood'), [1.5, 1.22], 0.9); furnitureWalls(S, area, longer(S, area), { next: cs, deep: 0.5, front: 0.8, hang: false, what: 'the glassware' }); (S.bays = S.bays || {})[area.id] = [cs, { deep: 0.5, front: 0.7 }]; pinsUp(S, area, 1 + Math.floor(m2 / 50)); floorOf2(S, area, []); return true; } }
    return false;
  });
  const artRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), sink = () => surely(S, area, 'paint sink', (w) => fixture(S, 'paint sink', null, w ? { w } : {}), [0]), dry = () => surely(S, area, 'canvas drying rack', () => fixture(S, 'canvas drying rack'), [0]); if (!S.attempt(() => sink() && dry()) && !S.attempt(() => dry() && sink())) return false;
    const tb = (w) => () => fixture(S, 'art table', null, { w, d: 1.0 }), n0 = () => countIn(S, area, 'art table'); let n = 0;
    if (/one long/.test(layout)) for (const k of [4, 3, 2]) for (const g of [1.1, 0.9]) if (!n0()) { const p = midst(S, area, stoolSet(S, area, tb(1.7), 'art table', 2 * k, 2 * k, k), g); if (p) n++; }
    for (const [w, g] of [[1.8, 0.95], [1.6, 0.8], [1.45, 0.65]]) if (n0() < 2 || m2 / n0() > 17) n += spread(S, area, stoolSet(S, area, tb(w), 'art table', 2, 2), g, { max: Math.max(1, Math.floor(m2 / 11) - n0()) }); if (!n0()) return false; holdFirst(S, area, 'art table');
    for (let i = 0; i < (/easels/.test(layout) ? 4 : 1) + m2 / 60; i++) placed(S, area, single(S, area, () => [fixture(S, 'class easel', { kind: 'floor' }), 'class easel']), [0.4, 0.25], byWall(area), 10); kits(S, area, 'apron hooks', () => fixture(S, 'apron hooks'), [0], [0.5, 0.35]); if (m2 > 70) sink();
    const sh = (i, room) => (room > 1.3 ? [fixture(S, 'art supply shelves', null, { w: Math.min(1.5, room - 0.1) }), 'art supply shelves'] : null); furnitureWalls(S, area, longer(S, area), { next: sh, deep: 0.5, front: 0.75, hang: false, what: 'the paints' }); (S.bays = S.bays || {})[area.id] = [sh, { deep: 0.5, front: 0.7 }]; pinsUp(S, area, 2 + Math.floor(m2 / 30)); floorOf2(S, area, []); return true;
  });
  const libraryDesk = antiqueFloor((S, area, layout) => { if (!deskAt(S, area, layout, 'school counter', 1.75, 3.4, ['school pinboard'])) return false; chairBehind(S, area); placed(S, area, single(S, area, () => [S.make('spinner rack', area), 'spinner rack']), [0.6, 0.4], byWall(area), 10); pinsUp(S, area, 1); (S.bays = S.bays || {})[area.id] = [lowCases(S), { deep: 0.4, front: 0.75 }]; floorOf2(S, area, []); return true; });
  // (whoever keeps the counter has a chair behind it)
  const chairBehind = (S, area) => { const c = S.L.pieces.find((p) => p.area === area.id && p.role === 'school counter'); if (!c) return null; const ch = deskChair(S), off = S.deep(c.spec) / 2 + S.deep(ch) / 2 - 0.06, m = [(c.rect[0] + c.rect[2]) / 2, (c.rect[1] + c.rect[3]) / 2]; const hw = S.wide(c.spec) / 2 - 0.36; for (const k of [0, 0.45, -0.45, hw, -hw]) { const p = S.attempt(() => { const q = stood(S, area, ch, 'desk chair', m[0] - Math.sin(c.a) * off + Math.cos(c.a) * k, m[1] + Math.cos(c.a) * off + Math.sin(c.a) * k, c.a, { group: c.group }); return q && passable(S) && q; }); if (p) return p; } return null; };
  const stacks = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), one = (w) => (lowCases(S, true)(0, w) || [null])[0], isle = (w) => backs(S, area, () => one(w), 'library shelves'), up = lowCases(S, true), o = { deep: 0.4, front: 0.85, what: 'the books' }; const rows = () => { for (const [w, g] of [[2.95, 0.95], [2.0, 0.9]]) if (countIn(S, area, 'library shelves') < m2 / 3) spread(S, area, isle(w), g, { max: Math.ceil(m2 / 6) }); };
    if (/rows/.test(layout)) { rows(); wallsOf(S, area, up, o); } else { wallsOf(S, area, up, o); rows(); } if (!hasIn(S, area, 'library shelves') && !surely(S, area, 'library shelves', one, [2.8, 1.95, 1.05])) return false; holdFirst(S, area, 'library shelves'); (S.bays = S.bays || {})[area.id] = [up, o]; floorOf2(S, area, [upTo(2, isle(1.1))]); return true;
  });
  const studyTables = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), ch = S.make('meeting chair', null), tb = (w) => () => fixture(S, 'meeting table', null, { w, d: 0.95 }), set = (w, k) => satAt(S, area, tb(w), 'meeting table', ch, 'meeting chair', k, k); let n = 0; for (const [w, k, g] of [[1.9, 2, 1.0], [1.7, 2, 0.8], [1.6, 2, 0.6], [1.5, 1, 0.5]]) if (n < 1 || m2 / n > 13) n += spread(S, area, set(w, k), g, { max: Math.max(1, Math.floor(m2 / 9) - n) }); if (!n) return false; holdFirst(S, area, 'meeting table');
    if (/armchairs/.test(layout) || m2 > 40) for (let i = 0; i < 1 + m2 / 25; i++) placed(S, area, single(S, area, () => [S.make('club chair', null), 'club chair']), [0.45, 0.3], byWall(area), 10); placed(S, area, single(S, area, () => [S.make('globe stand', area), 'globe stand']), [0.12, 0.05], corner(area), 6); (S.bays = S.bays || {})[area.id] = [lowCases(S), { deep: 0.4, front: 0.75, what: 'the books' }]; pinsUp(S, area, 1); floorOf2(S, area, []); return true;
  });
  // a row of screens, a chair to each: against a wall, or two rows back to back out on the floor
  const pcSet = (S, area, w, two) => { const mk = () => fixture(S, 'computer row', null, { w }), W1 = S.wide(mk()), D = S.deep(mk()), ch = deskChair(S), cd = S.deep(ch), k = Math.max(1, Math.round(W1 / 0.76)), d = (two ? 2 : 1) * (D + cd - 0.14) + 0.02; return { w: W1 + 0.03, d, seats: k, put: (x, y, t) => S.attempt(() => { const group = `screens ${area.id} ${setNo(S)}`; let first = null; for (const e of two ? [0, PI] : [0]) { const a = t + e, P = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v], v0 = two ? -D / 2 - 0.004 : d / 2 - D / 2 - 0.01, p = stood(S, area, mk(), 'computer row', ...P(0, v0), a, { group }); if (!p) return null; first = first || p; for (let i = 0; i < k; i++) if (!stood(S, area, ch, 'desk chair', ...P(-W1 / 2 + (W1 * (i + 0.5)) / k, v0 - D / 2 + 0.14 - cd / 2), a + PI, { group })) return null; } first.set = true; return first; }) }; };
  const pcRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area); let n = 0; const onWalls = () => { for (const w of [3.05, 2.3, 1.55, 0.8]) for (const g of longer(S, area)) { const set = pcSet(S, area, w); for (const u of range(g.a + set.w / 2 + 0.03, g.b - set.w / 2 - 0.03, 0.4)) if (n < m2 / 6 && S.attempt(() => set.put(...S.at(g, u, set.d / 2 + 0.01), g.ang) && passable(S))) n++; } };
    if (/back to back/.test(layout)) for (const [w, g] of [[3.05, 0.95], [2.3, 0.85], [1.55, 0.7]]) if (!n) n = spread(S, area, pcSet(S, area, w, true), g, { max: Math.ceil(m2 / 12) }); onWalls(); if (!n) return false; holdFirst(S, area, 'computer row'); pinsUp(S, area, 1); (S.bays = S.bays || {})[area.id] = [lowCases(S), { deep: 0.4, front: 0.7 }]; floorOf2(S, area, []); return true;
  });
  const lunchRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), turns = [/down/.test(layout) ? longways(area)[0] : 1 - longways(area)[0]]; let n = 0; for (const [w, g] of [[2.9, 0.95], [2.5, 0.8], [2.35, 0.65]]) if (!n || m2 / n > 14) n += spread(S, area, single(S, area, () => [fixture(S, 'lunch table', null, { w }), 'lunch table']), g, { max: Math.max(1, Math.ceil(m2 / 9) - n), turns: n ? undefined : turns }); if (!n) return false; holdFirst(S, area, 'lunch table');
    hangs(S, area, ['championship pennants', 'school pinboard'], 1 + Math.floor(m2 / 50), { eye: 1.8 }); (S.bays = S.bays || {})[area.id] = [benchesUp(S), { deep: 0.46, front: 0.8 }]; floorOf2(S, area, []); return true;
  });
  const benchesUp = (S) => bays((w) => [fixture(S, 'school bench', null, { w }), 'school bench'], 1.15, 2.4);
  const lunchLine = antiqueFloor((S, area, layout) => {
    const kt = S.plan.areas.find((a) => a.kind === 'kitchen'), near = (g) => { if (!kt) return 9; const m = S.at(g, (g.a + g.b) / 2, 0), r = kt.rect; return Math.hypot(Math.max(0, r[0] - m[0], m[0] - r[2]), Math.max(0, r[1] - m[1], m[1] - r[3])); }, walls = longer(S, area).sort((p, q) => (/across/.test(layout) ? 0.2 : 1) * (Math.round(near(p)) - Math.round(near(q))) || q.len - p.len), mk = (w) => fixture(S, 'lunch line', null, { w });
    const r = served(S, area, { obj: 'lunch line', mk, lo: 2.05, hi: 4.4, lens: lensOf(S, area, 2.05, 6.4), walls }); if (!r) { let p = null; for (const w of [3.0, 2.4, 2.05]) for (const g of [0.95, 0.75, 0.55]) p = p || atFloor(S, area, () => [mk(w), 'lunch line'], [g]); if (!p) return false; stays(p); }
    kits(S, area, 'milk cooler', () => fixture(S, 'milk cooler'), [0], [0.8, 0.6, 0.45]); (S.bays = S.bays || {})[area.id] = [benchesUp(S), { deep: 0.46, front: 0.8 }]; floorOf2(S, area, []); return true;
  });
  const officeDesk = antiqueFloor((S, area, layout) => {
    if (!deskAt(S, area, layout, 'school counter', 1.75, 3.5, ['school pinboard'])) return false; chairBehind(S, area); const m2 = m2Of(area); flagBy(S, area); kits(S, area, "teachers' mailboxes", sch(S, "teachers' mailboxes"), [1.8, 1.4, 0.95], [0.75, 0.6]); for (let i = 0; i < 1 + m2 / 22; i++) kits(S, area, 'school bench', sch(S, 'school bench'), [2.2, 1.7, 1.15], [0.75, 0.6]);
    if (m2 > 24) spread(S, area, deskSet(S, area, 0), 0.8, { loose: true, max: Math.ceil((m2 - 18) / 14) }); pinsUp(S, area, 1 + Math.floor(m2 / 20)); greenBy(S, area); (S.bays = S.bays || {})[area.id] = [mixBays(benchesUp(S), lowCases(S)), { deep: 0.46, front: 0.75 }]; floorOf2(S, area, []); return true;
  });
  const principal = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), far = (g) => { const m = S.at(g, (g.a + g.b) / 2, 0); return door ? Math.hypot(m[0] - door.at[0], m[1] - door.at[1]) : 0; }, walls = longer(S, area).sort((p, q) => (/facing/.test(layout) ? far(q) - far(p) : q.len - p.len));
    for (const c of m2 > 11 ? [2, 1] : [1, 2]) for (const w of [1.65, 1.42]) for (const g of walls) { const set = deskSet(S, area, c, w), mid = (g.a + g.b) / 2, us = range(g.a + set.w / 2 + 0.05, g.b - set.w / 2 - 0.05, 0.2).sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid)); for (const u of us) for (const v of [0.35, 0.08]) if (S.attempt(() => set.put(...S.at(g, u, set.d / 2 + v), g.ang) && passable(S))) { holdFirst(S, area, "teacher's desk"); flagBy(S, area); const nx = (i, room) => (countIn(S, area, 'library shelves') < 2 ? lowCases(S, true)(i, room) : null); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.4, front: 0.55, hang: false, what: 'the books' }); greenBy(S, area); (S.bays = S.bays || {})[area.id] = [nx, { deep: 0.4, front: 0.5 }]; floorOf2(S, area, []); return true; } }
    return false;
  });
  const nurse = (S, area) => { if (!clinic(S, area)) return false; const m2 = m2Of(area); if (m2 > 13) kits(S, area, 'exam table', () => S.L.pieces.find((p) => p.area === area.id && p.role === 'exam table').spec, [0], [0.7, 0.55]); if (m2 > 15) placed(S, area, deskSet(S, area, 0, 1.42), [0.55, 0.4], byWall(area), 14); pinsUp(S, area, 1); return true; };
  const lobbyHall = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), tc = bays((w) => [fixture(S, 'school trophy case', null, { w }), 'school trophy case'], 1.05, 2.4), bn = (w) => fixture(S, 'school bench', null, { w }); if (!surely(S, area, 'school trophy case', sch(S, 'school trophy case'), [2.4, 1.9, 1.4, 1.05])) return false;
    let n = 0; if (/middle/.test(layout) || m2 > 50) { const [x0, y0, x1, y1] = area.rect, wd = x1 - x0 >= y1 - y0, L = Math.max(x1 - x0, y1 - y0), k = Math.max(1, Math.min(4, Math.round((L - 2) / 3.6))), tn = wd === S.rnd() < 0.6 ? 0 : PI / 2; const dr = S.plan.doors.some((d) => { const c = (wd ? (y0 + y1) : (x0 + x1)) / 2, along = wd ? /left|right/.test(d.wall) : /front|back/.test(d.wall); return along && Math.abs(d.x - c) < 1.6; }), off = dr ? [2.3, -2.3, 1.9, -1.9] : [0, 0.5, -0.5]; for (const w of [2.2, 1.7]) if (!n) for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * 3.4, set = backs(S, area, () => bn(w), 'school bench'); for (const e of off) if (S.attempt(() => set.put((x0 + x1) / 2 + (wd ? o : e), (y0 + y1) / 2 + (wd ? e : o), tn) && passable(S))) { n++; break; } } } if (!hasIn(S, area, 'school bench') && !surely(S, area, 'school bench', bn, [2.2, 1.7, 1.15])) return false; holdFirst(S, area, 'school bench'); flagBy(S, area); kits(S, area, 'drinking fountains', () => fixture(S, 'drinking fountains'), [0], 0.8);
    const next = mixBays(tc, benchesUp(S)); furnitureWalls(S, area, longer(S, area), { next, deep: 0.5, front: 0.95, hang: false, what: 'the trophies' }); hangs(S, area, ['championship pennants'], 1 + Math.floor(m2 / 40), { eye: Math.min(S.H - 0.6, 2.5) }); pinsUp(S, area, 1 + Math.floor(m2 / 45)); for (let i = 0; i < 1 + m2 / 30; i++) greenBy(S, area); (S.bays = S.bays || {})[area.id] = [next, { deep: 0.5, front: 0.9 }]; floorOf2(S, area, []); return true;
  });
  // rows of seats that look at the stage: u along it, v back from it
  const houseSeats = antiqueFloor((S, area, layout) => {
    const st = S.plan.areas.find((a) => a.kind === 'school stage'), a = area.rect, f = st ? st.rect : [a[0], a[3], a[2], a[3] + 1], side = [['s', a[1] - f[3]], ['n', f[1] - a[3]], ['e', f[0] - a[2]], ['w', a[0] - f[2]]].sort((p, q) => q[1] - p[1])[0][0], ax = side === 'n' || side === 's', n = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] }[side], base = { n: a[3], s: a[1], e: a[2], w: a[0] }[side], lo = a[ax ? 0 : 1], hi = a[ax ? 2 : 3], deep = ax ? a[3] - a[1] : a[2] - a[0], at = (u, v) => (ax ? [u, base - n[1] * v] : [base - n[0] * v, u]), W = hi - lo;
    const cut = /middle/.test(layout) || W < 9 ? (W < 5.4 ? [[lo + 1.05, hi - 0.12]] : [[lo + 0.95, (lo + hi) / 2 - 0.6], [(lo + hi) / 2 + 0.6, hi - 0.95]]) : [[lo + 0.1, lo + (W - 2.5) * 0.27], [lo + (W - 2.5) * 0.27 + 1.2, hi - (W - 2.5) * 0.27 - 1.2], [hi - (W - 2.5) * 0.27, hi - 0.1]]; let rows = 0, one = 0;
    for (let v = 1.35; v < deep - 1.35; v += 0.98) { let any = 0; for (const [p, q] of cut) { const L = q - p, k = Math.max(1, Math.ceil(L / 5.2)), w = L / k - 0.01; if (w < 1.12) continue; for (let i = 0; i < k; i++) { let done = false; for (const [e, sh] of [[w, 0], [w * 0.7, 0.15], [w * 0.7, -0.15], [w * 0.45, 0.27], [w * 0.45, -0.27]]) if (!done && e >= 1.12 && S.attempt(() => { const c = p + (L * (i + 0.5)) / k + sh * w, s = stood(S, area, fixture(S, 'auditorium seats', null, { w: e }), 'auditorium seats', ...at(c, v), facing(...n), { group: `row ${area.id} ${rows}` }); return s && passable(S); })) { done = true; any++; } } } if (any) rows++; one += any; }
    if (rows < 2) return false; holdFirst(S, area, 'auditorium seats'); void one; (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return true;
  });
  const schoolStage = antiqueFloor((S, area, layout) => {
    const a = area.rect, st = S.plan.areas.find((q) => q.kind === 'auditorium seating') || { rect: [a[0], a[1] - 1, a[2], a[1]] }, f = st.rect, gap = [['s', a[1] - f[3]], ['n', f[1] - a[3]], ['w', a[0] - f[2]], ['e', f[0] - a[2]]].sort((p, q) => q[1] - p[1])[0][0], back = { n: 'n', s: 's', w: 'e', e: 'w' }[gap];
    for (const g of S.walls(area, false).filter((q) => q.side === back).sort((p, q) => q.len - p.len)) { const deep = deepOf(area, g), H = S.H > 3.6 ? 0.75 : 0.46; for (const L of [g.len - 0.03, g.len - 0.8, g.len * 0.75, g.len * 0.55]) for (const d of [Math.min(5.1, deep - 0.04), Math.min(3.4, deep - 0.3), 2.1]) for (const u of [(g.a + g.b) / 2, g.a + L / 2 + 0.015, g.b - L / 2 - 0.015]) if (L > 2.3 && d >= 1.75 && d < deep && S.attempt(() => {
      const k = Math.ceil(L / 9), w = L / k; let z = 0, dk = null; for (let i = 0; i < k; i++) { const p = S.onWall(area, g, u - L / 2 + w * (i + 0.5), fixture(S, 'stage deck', null, { w: w - 0.004, d, h: H }), { role: 'stage deck', off: 0.01, group: 'stage ' + area.id }); if (!p) return false; p.must = true; dk = dk || p; z = p.spec.topH || p.spec.h; }
      const deck = (x) => S.L.pieces.filter((p) => p.area === area.id && p.role === 'stage deck').sort((p, q) => Math.abs((g.ax ? p.x : p.y) - x) - Math.abs((g.ax ? q.x : q.y) - x))[0], on = (role, sp, x, v, turn = 0) => S.put(area, sp, ...S.at(g, x, v), g.ang + turn, z, { role, on: deck(x) });
      const ch = Math.min(4.4, S.H - z - 0.1); if (ch < 2.42) return false; const cw = Math.min(12, L - 0.3), cn = Math.max(1, Math.ceil((L - 0.3) / 12)); void cw; for (let i = 0; i < cn; i++) { const w1 = (L - 0.3) / cn, c = on('stage curtain', fixture(S, 'stage curtain', null, { w: w1 - 0.01, h: ch }), u - (L - 0.3) / 2 + w1 * (i + 0.5), 0.24); if (!c) return false; c.must = true; }
      const pu = /side/.test(layout) ? u + (S.rnd() < 0.5 ? -1 : 1) * Math.min(L / 2 - 1.3, 2.6) : u, pd = on('podium', S.make('podium', area), pu, d - 1.15); if (!pd) return false; pd.must = true; if (L > 6) for (const e of S.shuffle([-1, 1])) if (Math.abs(u + e * (L / 2 - 1.5) - pu) > 1.6 && on('stage piano', fixture(S, 'stage piano'), u + e * (L / 2 - 1.5), d * 0.45, -e * g.sgn * 0.3)) break;
      S.aim('the stage', ...S.at(g, u, d + 0.4), dk, 0.35); if (!passable(S)) return false; const la = S.make('stage lights', area, { kind: ['bar'] }, null, 'a'), q = Math.max(2, Math.round(L / 2)); for (let i = 0; i < q; i++) S0.hang(S, area, la, ...S.at(g, u - L / 2 + (L * (i + 0.5)) / q, d * 0.85), g.ang, 'stage lights'); return true;
    })) { (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return true; } }
    return false;
  });
  const bandRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), pl = () => fixture(S, 'band chair'), one = single(S, area, () => [pl(), 'band chair']), least = Math.min(8, Math.floor(m2 / 6));
    for (const l of [layout, 'arcs', 'rows']) for (const g of frontWalls(S, area, 1.6)) { const ok = S.attempt(() => {
      if (!surely(S, area, 'instrument cases', sch(S, 'instrument cases'), [2.5, 1.9, 1.4, 1.02])) return false; const [lo, hi] = spanOf(area, g), deep = deepOf(area, g), u0 = (lo + hi) / 2, v0 = 1.15, cd = stood(S, area, fixture(S, "conductor's podium"), "conductor's podium", ...S.at(g, u0, v0), g.ang, { group: 'conductor ' + area.id }); if (!cd) return false; cd.must = true; S.keep.push(S.rect(g, u0 - 0.5, u0 + 0.5, v0 + 0.5, v0 + 1.1));
      if (/arcs/.test(l)) for (let r = 2.2; r < deep + 1; r += 1.62) { const k = Math.floor((PI * 0.8 * r) / 0.86); for (let j = 0; j <= k; j++) { const i = j % 2 ? (k >> 1) + ((j + 1) >> 1) : (k >> 1) - (j >> 1), t = -PI * 0.4 + (PI * 0.8 * i) / k, u = u0 + Math.sin(t) * r, v = v0 + Math.cos(t) * r; if (u < lo + 1.05 || u > hi - 1.05 || v > deep - 1.3 || v < v0 + 0.55 || i < 0 || i > k) continue; const [x, y] = S.at(g, u, v), [cx, cy] = S.at(g, u0, v0); S.attempt(() => stood(S, area, pl(), 'band chair', x, y, facing(cx - x, cy - y), { group: `arc ${area.id} ${r.toFixed(1)} ${i}` }) && passable(S)); } }
      else ranks(S, area, g, one, { v0: 2.4, gu: 0.3, gv: 0.55, side: 1.05, end: 1.1 });
      return countIn(S, area, 'band chair') >= least && passable(S);
    }); if (ok) { holdFirst(S, area, 'band chair'); S.L.pieces.filter((p) => p.area === area.id && p.role === 'band chair').forEach((p) => { p.set = true; }); for (const [o, mk] of [['kettledrums', () => fixture(S, 'kettledrums')], ['drum kit', () => fixture(S, 'drum kit')]]) placed(S, area, single(S, area, () => [mk(), o]), [0.4, 0.2], byWall(area), 14); const cs = bays((w) => [fixture(S, 'instrument cases', null, { w }), 'instrument cases'], 1.02, 2.5); furnitureWalls(S, area, longer(S, area), { next: cs, deep: 0.62, front: 0.75, hang: false, what: 'the instruments' }); (S.bays = S.bays || {})[area.id] = [cs, { deep: 0.62, front: 0.7 }]; pinsUp(S, area, 2); floorOf2(S, area, []); return true; } }
    return false;
  });
  const lockersUp = (S, h) => bays((w) => [fixture(S, 'school lockers', null, { w, h }), 'school lockers'], 0.64, 3.7);
  const teamLockers = antiqueFloor((S, area, layout) => {
    const h = S.lockH = S.lockH || (S.rnd() < 0.5 ? 1.55 : 1.85), next = lockersUp(S, h), m2 = m2Of(area), [x0, y0, x1, y1] = area.rect, short = Math.min(x1 - x0, y1 - y0), o = { deep: 0.44, front: 0.95, hang: false, what: 'the lockers' }, bn = (w) => single(S, area, () => [fixture(S, 'school bench', null, { w }), 'school bench']); const bits = S.plan.areas.filter((q) => q === area || q.part === area.id); let n = 0; for (const q of bits) n += furnitureWalls(S, q, longer(S, q), Object.assign({ next }, o));
    if (short > 3.7 && (/rows/.test(layout) || m2 > 45)) for (const w of [3.0, 2.2, 1.5]) n += spread(S, area, backs(S, area, () => fixture(S, 'school lockers', null, { w, h }), 'school lockers'), short > 5.5 ? 1.35 : 1.0, { max: Math.max(1, Math.floor(m2 / 12)) }); if (!n && !surely(S, area, 'school lockers', (w) => fixture(S, 'school lockers', null, { w, h }), [2.4, 1.6, 0.9])) return false; holdFirst(S, area, 'school lockers');
    let k = 0; for (const [w, g] of [[2.2, 0.8], [1.8, 0.6], [1.5, 0.45], [1.15, 0.35], [1.15, 0.22]]) if (k < 1 + m2 / 14) k += spread(S, area, bn(w), g, { loose: k > 0, max: Math.ceil(1 + m2 / 14 - k) }); if (!k) return false; holdFirst(S, area, 'school bench'); pinsUp(S, area, 1); (S.bays = S.bays || {})[area.id] = [next, o]; floorOf2(S, area, []); return true;
  });
  // the court down the middle of the long way, a hoop on each end wall, bleachers down the sides
  const gymFloor = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, wide = x1 - x0 >= y1 - y0, L = wide ? x1 - x0 : y1 - y0, W = wide ? y1 - y0 : x1 - x0, all = S.walls(area, false), sides = wide ? ['n', 's'] : ['w', 'e'], ends = wide ? ['w', 'e'] : ['s', 'n'], doorOn = (s) => S.plan.doors.filter((d) => ({ front: 'n', back: 's', left: 'w', right: 'e' }[d.wall] === s)).length; const main = sides.slice().sort((p, q) => doorOn(p) - doorOn(q))[0], both = /both/.test(layout) && W > 14.5, bd = W > 13 ? 2.5 : W > 11 ? 1.9 : 1.25, cw = Math.min(24, L - 1.9), cd = Math.min(13, W - bd * (both ? 2 : 1) - 1.7); if (cw < 10 || cd < 6) return false;
    const shift = both ? 0 : (bd + 0.3) / 2 * (main === 's' || main === 'e' ? -1 : 1), cx = (x0 + x1) / 2 + (wide ? 0 : shift), cy = (y0 + y1) / 2 + (wide ? shift : 0), ct = S.put(area, fixture(S, 'basketball court', null, { w: cw, d: cd }), cx, cy, wide ? 0 : PI / 2, 0.001, { role: 'basketball court', sure: true }); if (!ct) return false; ct.must = true; S.keep.push([cx - (wide ? cw : cd) / 2, cy - (wide ? cd : cw) / 2, cx + (wide ? cw : cd) / 2, cy + (wide ? cd : cw) / 2]);
    let hoops = 0; const mid = wide ? cy : cx; for (const s of ends) for (const g of all.filter((q) => q.side === s && q.a < mid - 0.95 && q.b > mid + 0.95)) { const sp = fixture(S, 'basketball hoop'), h = S.L.fp(sp).mx[2], p = S.onWall(area, g, mid, sp, { role: 'basketball hoop', z: Math.max(1.3, Math.min(2.72, S.H - h - 0.1)), off: 0, hung: true, free: true, sure: true }); if (p) { p.must = true; hoops++; } } if (!hoops) for (const g of all) if (!hoops && hungOn(S, area, 'basketball hoop', [1.82], { walls: [g], must: true, eye: 9 })) hoops++; if (!hoops) return false;
    const bl = bays((w) => [fixture(S, 'gym bleachers', null, { w, d: bd }), 'gym bleachers'], 2.05, 6.4), run = (s) => furnitureWalls(S, area, all.filter((g) => g.side === s), { next: bl, deep: bd + 0.06, front: 0.3, hang: false, what: 'the bleachers' }); let n = run(main); if (both || !n) n += run(acrossS[main]); if (!n && !surely(S, area, 'gym bleachers', (w) => fixture(S, 'gym bleachers', null, { w, d: 1.25 }), [4, 2.6, 2.1], { fronts: [0.6, 0.3] })) return false; holdFirst(S, area, 'gym bleachers');
    for (const s of ends) for (const g of all.filter((q) => q.side === s)) { const w = Math.min(6.1, g.len - 0.4, 6.1), u = Math.max(g.a + w / 2 + 0.1, Math.min(g.b - w / 2 - 0.1, mid)); if (w > 1.3) S.attempt(() => S.onWall(area, g, u, fixture(S, 'gym wall pads', null, { w }), { role: 'gym wall pads', off: 0 }) && passable(S)); }
    const high = Math.max(1.8, S.H - 1.1); hungOn(S, area, 'scoreboard', HANGS.scoreboard, { walls: S.walls(area, false).filter((g) => g.side === acrossS[main]).concat(S.walls(area, false)), eye: Math.min(high, 4.6) }); hangs(S, area, ['championship pennants'], 2 + Math.floor(L / 7), { walls: S.walls(area, false).filter((g) => sides.includes(g.side)), eye: Math.min(high, 5) }); for (let i = 0; i < 2; i++) kits(S, area, 'ball rack', () => fixture(S, 'ball rack'), [0], [0.6, 0.35]);
    (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); S.aim('the court', cx, cy, null, 0.5); return true;
  });
  // the halls: lockers down the walls between the rooms' doors, among them cases, pinboards, a fountain
  const schoolHall = antiqueFloor((S, area, layout) => {
    const h = S.rnd() < 0.5 ? 1.55 : 1.85, lk = lockersUp(S, h), tc = bays((w) => [fixture(S, 'school trophy case', null, { w }), 'school trophy case'], 1.05, 2.4), m2 = m2Of(area), o = { deep: 0.44, front: 0.9, hang: false, what: 'the lockers' }, wd = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]), L = longer(S, area); for (let i = 0; i < 1 + m2 / 90; i++) kits(S, area, 'drinking fountains', () => fixture(S, 'drinking fountains'), [0], [0.8, 0.6]);
    if (/pinboards/.test(layout)) pinsUp(S, area, 1 + Math.floor(m2 / 26)); else pinsUp(S, area, 1); const next = /cases/.test(layout) ? (i, room) => (i % 3 === 1 ? tc(0, Math.min(room, 2.5)) : null) || lk(i, room) : lk; const n = furnitureWalls(S, area, wd > 2.7 ? L : L.filter((g) => g.side === L[0].side), Object.assign({ next }, o)); if (!n && !kits(S, area, 'school lockers', (w) => fixture(S, 'school lockers', null, { w, h }), [1.6, 0.9, 0.64], [0.7, 0.5])) return false;
    kits(S, area, 'school bench', sch(S, 'school bench'), [1.7, 1.15], 0.7); (S.bays = S.bays || {})[area.id] = [benchesUp(S), { deep: 0.44, front: 0.85 }]; floorOf2(S, area, []); return true;
  });
  const SCHOOLS = { classroom: classRoom, 'science lab': labRoom, 'art classroom': artRoom, 'library desk': libraryDesk, 'library stacks': stacks, 'study tables': studyTables, 'school computers': pcRoom, 'lunch tables': lunchRoom, 'serving line': lunchLine, 'school front desk': officeDesk, "principal's office": principal, "nurse's office": nurse, 'school lobby': lobbyHall, 'auditorium seating': houseSeats, 'school stage': schoolStage, 'band floor': bandRoom, 'team lockers': teamLockers, 'gym floor': gymFloor, 'school hall': schoolHall };
  // ---- a museum -----------------------------------------------------------------------------------------------
  Object.assign(HANGS, { 'exhibit title wall': [3.3, 2.7, 2.1, 1.55], 'exhibit story panel': [2.3, 1.7, 1.2, 0.75], 'museum banner': [1.2, 0.95, 0.82], 'harpoon wall': [2.7, 2.1, 1.45], 'whale chart': [3.2, 2.5, 1.85], 'voyage map': [2.8, 2.2, 1.65], 'horn case': [3.0, 2.3, 1.55], 'record wall': [3.0, 2.2, 1.3], 'club neon': [1.9, 1.35], 'jazz posters': [3.2, 2.4, 1.6, 0.85], 'photograph wall': [3.4, 2.5, 1.7, 1.25], 'film strip wall': [3.3, 2.5, 1.85], 'great painting': [3.7, 3.2, 2.85], 'painting series': [3.7, 3.0, 2.45], 'harbor painting': [1.75, 1.45, 1.15, 0.95], 'pair of paintings': [2.5, 2.0, 1.65], 'self-portrait': [0.95, 0.85], 'framed sketches': [2.5, 1.8, 1.15], 'paint colors wall': [2.7, 2.0, 1.45] });
  const EYE = { 'exhibit title wall': 1.62, 'museum banner': 2.7, 'club neon': 2.35, 'film strip wall': 1.75 };
  // (each copy of a thing its own pictures, relics or words: the next after those already up in the place)
  const another = (S, obj, q) => { const M = (S.first4 = S.first4 || {}), i = M[obj] = M[obj] == null ? Math.floor(S.rnd() * 60) : M[obj]; let n = 0; for (const p of S.L.pieces) if (p.role === obj) n++; return Object.assign({}, q, { colors: Object.assign({}, q.colors, { seed: i + n }) }); };
  // (never as high as the room is)
  const under1 = (S, q) => (q.h > S.H - 0.14 ? S.size(q, { h: S.H - 0.14 }) : q), thing = (S, obj, dims) => () => [under1(S, another(S, obj, fixture(S, obj, null, dims || null))), obj];
  // (seen once in a whole show, however many rooms it has)
  const ONCE4 = new Set(['museum map stand', 'donation box', 'audio guide rack', 'lookout hoops', 'figurehead', 'giant camera', 'vintage photo booth', 'wet plate cart', 'jazz piano', 'bronze cat', 'bronze bust', 'club neon', 'zoetrope', 'studio lights', 'upright bass', 'film projector', 'whale chart', 'try-works']), seen4 = (S, obj) => ONCE4.has(obj) && S.L.pieces.some((p) => p.role === obj);
  // what hangs in an exhibit: its middle at eye height, never its foot under 0.45 m
  const mounted = (S, area, what, o = {}) => {
    const obj = (S.alias && S.alias[what]) || what;
    for (const w of o.ws || HANGS[obj]) for (const g of o.walls || longer(S, area)) {
      if (seen4(S, obj)) return null; const sp = another(S, obj, fixture(S, obj, null, { w })), W1 = S.wide(sp), h = S.L.fp(sp).mx[2], z = Math.max(0.45, Math.min(S.H - 0.25 - h, (o.eye || EYE[obj] || 1.6) - h / 2)); if (W1 > g.len - 0.2 || z + h > S.H - 0.1) continue;
      const mid = (g.a + g.b) / 2; for (const u of range(g.a + W1 / 2 + 0.1, g.b - W1 / 2 - 0.1, 0.2).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))) { const r = S.rect(g, u - W1 / 2, u + W1 / 2, 0.01, 0.55); if (o.clear !== false && !S.clear(r, null, { in: area.rect })) continue; const p = S.onWall(area, g, u, sp, { role: obj, z, off: 0, hung: true, free: true, gap: 0.12 }); if (p) { p.wallAt = g; p.u = u; if (o.must) p.must = true; if (o.must || o.keep) { S.keep.push(r); if (o.clear !== false) S.aim('the ' + obj, ...S.at(g, u, 0.8), p, 0.4); } return p; } }
    }
    return null;
  };
  // several kinds in turn round the walls, no two alike side by side
  const walls4 = (S, area, seq, max) => { panelFirst(S); let n = 0; for (let i = 0, dry = 0; n < max && dry < seq.length; i++) { if (mounted(S, area, seq[i % seq.length])) { n++; dry = 0; } else dry++; } return n; };
  // the thing a room is made round: out in the middle of it, or its back to a wall
  const star = (S, area, obj, ws, wall, o = {}) => {
    const made = {}, mk = (w) => (made[w] = made[w] || under1(S, another(S, obj, fixture(S, obj, null, w ? Object.assign({ w }, o.dims) : o.dims || null)))), mid = () => { for (const w of ws) for (const g of o.gaps || [1.2, 0.95, 0.75, 0.6]) { const p = midst(S, area, single(S, area, () => [mk(w), obj]), g); if (p) return p; } return null; }, back = () => { for (const f of [1.3, 1.0, 0.8, 0.6]) for (const w of ws) { const p = kits(S, area, obj, () => mk(w), [0], f); if (p) return p; } return null; };
    const p = wall ? back() || mid() : mid() || back(); if (!p) return null; holdFirst(S, area, obj); return hasIn(S, area, obj);
  };
  const sitBy = (S, area, n = 1) => stands4(S, area, [['gallery bench', { w: 1.5 }]], n, 1.1);
  // cases and stands out on the floor, one kind after another, each where the floor is emptiest, until people have just
  // room to stand back from them all (gap: that much round each)
  const stands4 = (S, area, seq, max, gap = 1.05) => {
    const [x0, y0, x1, y1] = area.rect, sets = seq.map((q) => { const [obj, dims] = [].concat(q); return single(S, area, thing(S, obj, dims)); }), bad = new Set(); let n = 0;
    for (let i = 0, dry = 0; n < max && dry < sets.length; i++) {
      if (seen4(S, [].concat(seq[i % sets.length])[0])) { dry++; continue; } const set = sets[i % sets.length], solid = S.L.pieces.filter((p) => p.rect && !(p.z0 > 1.9) && !(p.hung && p.z0 > 0.3) && p.rect[0] < x1 + 1 && p.rect[2] > x0 - 1 && p.rect[1] < y1 + 1 && p.rect[3] > y0 - 1).map((p) => p.rect), l = [];
      for (let x = x0 + 0.8; x < x1 - 0.7; x += 0.5) for (let y = y0 + 0.8; y < y1 - 0.7; y += 0.5) { const key = (x * 100 | 0) + ',' + (y * 100 | 0) + ',' + (i % sets.length); if (bad.has(key)) continue; let q = Math.min(x - x0, x1 - x, y - y0, y1 - y) + 0.9; for (const r of solid) { const e = Math.hypot(Math.max(0, r[0] - x, x - r[2]), Math.max(0, r[1] - y, y - r[3])); if (e < q) q = e; } if (q > gap + set.d / 2 - 0.15) l.push([q, x, y, key]); }
      l.sort((a, b) => b[0] - a[0]); let ok = false; const t0 = x1 - x0 >= y1 - y0 ? 0 : PI / 2;
      for (const [, x, y, key] of l.slice(0, 6)) { for (const t of [t0, t0 + PI / 2]) if (!ok && S.attempt(() => set.put(x, y, t) && passable(S))) ok = true; if (ok) break; bad.add(key); }
      if (ok) { n++; dry = 0; } else dry++;
    }
    return n;
  };
  // the walls: what must hang there, the tall cases between, then panels wherever there is wall left
  const caseBays = (S) => { const wc = bays((w) => [another(S, 'wall exhibit case', fixture(S, 'wall exhibit case', null, { w })), 'wall exhibit case'], 1.25, 2.6), tc = bays((w) => [another(S, 'tall exhibit case', fixture(S, 'tall exhibit case', null, { w })), 'tall exhibit case'], 0.85, 1.7); return mixBays(wc, tc); };
  const EXHIBIT = {
    'whale hunt': { star: [['whaleboat', [6.0, 5.4, 5.05], 'along']], hang: ['harpoon wall'], more: ['whale chart', 'voyage map'], floor: [['lookout hoops'], ['exhibit case', { w: 1.8 }], ['exhibit pedestal']] },
    'try-works deck': { star: [['try-works', [2.75, 2.4, 2.2], 'against']], also: [['oil casks', [2.4, 1.9, 1.7]]], more: ['whale chart', 'exhibit story panel'], floor: [['hands-on table'], ['oil casks', { w: 1.75 }], ['exhibit case', { w: 1.6 }], ['exhibit pedestal']] },
    'scrimshaw room': { star: [['whale jaw arch', [2.3, 2.0, 1.9], 'never']], also: [['tall exhibit case', [1.7, 1.3, 0.9]]], more: ['voyage map', 'exhibit story panel'], floor: [['tall exhibit case', { w: 1.4 }], ['exhibit case', { w: 1.8 }], ['tall exhibit case', { w: 1.0 }], ['exhibit pedestal']] },
    'life aboard': { star: [["captain's cabin", [3.5, 3.1, 2.8], 'always'], ["sailors' bunks", [2.8, 2.5, 2.3], 'always']], more: ['voyage map', 'exhibit story panel'], floor: [['great ship model', { w: 2.3 }], ['figurehead'], ['oil casks', { w: 1.75 }], ['exhibit case', { w: 1.5 }]] },
    bandstand: { star: [['jazz bandstand', [5.9, 5.3, 4.7, 4.6], 'against']], hang: ['horn case'], more: ['jazz posters', 'horn case', 'exhibit story panel'], floor: [['upright bass'], ['exhibit case', { w: 1.6 }], ['exhibit pedestal']], bench: 2 },
    'jazz club': { star: [['club front', [3.5, 3.1, 2.8], 'always']], also: [['club table', [1.8]]], more: ['club neon', 'jazz posters'], floor: [['club table'], ['jazz piano'], ['club table'], ['stage gown']], bench: 0 },
    'listening room': { star: [['listening bar', [2.2, 1.8, 1.4], 'middle']], hang: ['record wall'], more: ['record wall', 'jazz posters'], floor: [['gramophone'], ['listening bar', { w: 1.6 }], ['cathedral radio'], ['exhibit case', { w: 1.4 }]] },
    'poster gallery': { star: [['stage gown', [0], 'never']], hang: ['jazz posters'], more: ['jazz posters', 'horn case', 'exhibit story panel'], floor: [['exhibit case', { w: 1.8 }], ['gramophone'], ['upright bass'], ['stage gown']] },
    'portrait studio': { star: [['portrait studio set', [4.3, 3.8, 3.4], 'against']], hang: ['photograph wall'], more: ['photograph wall', 'film strip wall'], floor: [['wet plate cart'], ['vintage photo booth'], ['studio lights'], ['exhibit case', { w: 1.5 }]] },
    'camera timeline room': { star: [['camera timeline', [3.5, 2.8, 2.2, 1.85], 'middle']], also: [['tall exhibit case', [1.7, 1.3, 0.9]]], more: ['film strip wall', 'photograph wall'], floor: [['camera timeline', { w: 2.6 }], ['giant camera'], ['tall exhibit case', { w: 1.2 }], ['exhibit pedestal']] },
    'darkroom exhibit': { star: [['darkroom bench', [2.7, 2.3, 2.0], 'against']], hang: ['photograph wall'], more: ['film strip wall', 'photograph wall'], floor: [['slide table'], ['exhibit case', { w: 1.6 }], ['wet plate cart'], ['exhibit pedestal']] },
    'moving pictures': { star: [['camera obscura', [2.25, 2.0], 'against']], also: [['zoetrope', [0]], ['film projector', [0]]], more: ['film strip wall', 'exhibit story panel'], floor: [['zoetrope'], ['hands-on table'], ['giant camera'], ['slide table']] },
    'harbor paintings': { star: [['bronze cat', [0], 'bronze']], hang: ['harbor painting'], more: ['harbor painting', 'pair of paintings', 'harbor painting', 'painting series', 'exhibit story panel'], floor: [['exhibit case', { w: 1.6 }], ['exhibit pedestal'], ['bronze cat'], ["painter's easel"]], bench: 2, art: true },
    'storm paintings': { star: [], hang: ['great painting'], more: ['pair of paintings', 'harbor painting', 'exhibit story panel', 'harbor painting'], floor: [['bronze bust'], ['exhibit case', { w: 1.6 }], ['exhibit pedestal'], ["painter's easel"]], bench: 2, art: true },
    "painter's studio": { star: [["painter's studio set", [4.1, 3.7, 3.4], 'always']], hang: ['framed sketches', 'self-portrait'], more: ['paint colors wall', 'framed sketches', 'harbor painting'], floor: [["painter's easel"], ['bronze bust'], ['exhibit case', { w: 1.6 }], ["painter's easel"], ['exhibit pedestal']], art: true },
    'boat and colors': { star: [["painter's dory", [3.5, 3.1], 'along']], hang: ['paint colors wall'], more: ['painting series', 'framed sketches', 'harbor painting'], floor: [["painter's easel"], ['bronze cat'], ['exhibit case', { w: 1.5 }]], art: true },
  };
  const exhibitRoom = antiqueFloor((S, area, layout) => {
    const q = EXHIBIT[area.kind], m2 = m2Of(area); let shown = 0;
    // (a set with a back to it stands against a wall; the rest as the layout says)
    for (const [obj, ws, how] of q.star) { const wall = how === 'always' || (how !== 'never' && /wall|along|against/.test(layout)); if (how === 'bronze' && !/bronze/.test(layout)) continue; if (!star(S, area, obj, ws, wall)) return false; shown++; }
    for (const obj of q.hang || []) if (!mounted(S, area, obj, { must: true })) { if (globalThis.DBGM) console.log('NO', obj, area.rect, longer(S, area).map((g) => [g.side, +g.len.toFixed(1)]), S.wide(fixture(S, obj)), S.L.fp(fixture(S, obj, null, { w: 2.85 })).mx); return false; }
    for (const [obj, ws] of q.also || []) if (!hasIn(S, area, obj) && !star(S, area, obj, ws, false, { gaps: [0.95, 0.75, 0.6] }) && !surely(S, area, obj, (w) => fixture(S, obj, null, w ? { w } : null), ws)) return false;
    const bn = q.bench == null ? 1 : q.bench; if (bn) { sitBy(S, area, m2 > 45 ? bn : 1); if (!hasIn(S, area, 'gallery bench') && R.AREAS[area.kind].needs.includes('gallery bench') && !atFloor(S, area, bench2(S), [0.7, 0.5])) return false; }
    // (one story panel at least: what it is all about; pictures have the walls to themselves, cases share them)
    mounted(S, area, 'exhibit story panel', { ws: [1.7, 1.2, 0.75], keep: true });
    const nx = caseBays(S), L = longer(S, area); if (q.art) walls4(S, area, q.more, Math.ceil(m2 / 5)); else { walls4(S, area, q.more, 1 + Math.floor(m2 / 26)); furnitureWalls(S, area, L.filter((g, i) => i % 2 === 0), { next: nx, deep: 0.74, front: 1.0, hang: false, what: 'the cases' }); walls4(S, area, q.more, Math.ceil(m2 / 10)); }
    stands4(S, area, q.floor, Math.max(1, Math.round(m2 / (q.art ? 15 : 13)) - shown), 1.1);
    (S.bays = S.bays || {})[area.id] = [q.art ? () => null : nx, { deep: 0.74, front: 0.9, what: 'the cases' }]; floorOf2(S, area, [...q.floor.slice(0, 2).map((f) => upTo(1, single(S, area, thing(S, ...f)))), upTo(1, single(S, area, bench2(S))), upTo(1, single(S, area, thing(S, 'exhibit pedestal')))]); return true;
  });
  const exhibitStart = antiqueFloor((S, area, layout) => {
    // (its title on the wall those who come in see: across from the door, or by it)
    const D = S.plan.doors.filter((d) => d.wall !== 'inner'), SIDE = { front: 'n', back: 's', left: 'w', right: 'e' }, by = D.map((d) => SIDE[d.wall]), L = longer(S, area), far = L.filter((g) => by.some((s) => acrossS[s] === g.side)), side = L.filter((g) => !by.includes(g.side) && !far.includes(g)), order = /side/.test(layout) ? [...side, ...far] : [...far, ...side], rest = L.filter((g) => !order.includes(g));
    if (!mounted(S, area, 'exhibit title wall', { walls: [...order, ...rest], must: true })) return false; const m2 = m2Of(area);
    if (m2 > 12) stands4(S, area, [['exhibit pedestal'], ['exhibit case', { w: 1.4 }], ['gallery kiosk']], Math.floor(m2 / 12), 1.05); if (m2 > 20) sitBy(S, area, 1); walls4(S, area, ['exhibit story panel'], Math.ceil(m2 / 16)); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, [upTo(1, single(S, area, bench2(S))), upTo(1, single(S, area, thing(S, 'exhibit pedestal')))]); return true;
  });
  const admissions = antiqueFloor((S, area, layout) => {
    if (!deskAt(S, area, layout, 'admissions desk', 2.45, 4.3)) return false; const m2 = m2Of(area);
    stands4(S, area, [['museum map stand'], ['donation box'], ['audio guide rack'], ['gallery kiosk'], ['exhibit pedestal'], ['exhibit case', { w: 1.6 }]], Math.max(2, Math.ceil(m2 / 16)), 1.2); sitBy(S, area, 1); walls4(S, area, ['museum banner', 'exhibit story panel'], 2 + Math.floor(m2 / 40)); for (let i = 0; i < 1 + m2 / 60; i++) greenBy(S, area); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, [upTo(1, single(S, area, bench2(S))), upTo(3, single(S, area, thing(S, 'exhibit pedestal')))]); return true;
  });
  const greatHall = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, w = x1 - x0, d = y1 - y0, m2 = m2Of(area), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, h = S.H > 6 ? Math.min(6.4, S.H - 3.1) : Math.min(3.0, S.H - 2.15); let k = null;
    if (S.H > 4.25) for (const len of [10, 9, 8, 7]) for (const t of w > d ? [0, PI] : [PI / 2, -PI / 2]) for (const e of [0, 0.6, -0.6, 1.2, -1.2]) if (!k && len < Math.max(w, d) - 0.6) k = S0.hang(S, area, fixture(S, 'whale skeleton', null, { w: len, h }), cx + (w > d ? e : 0), cy + (w > d ? 0 : e), t, 'whale skeleton'); if (k) k.must = true;
    if ((/model/.test(layout) || m2 > 150 || !k) && !star(S, area, 'model under glass', [2.7, 2.2, 1.85], false, { gaps: [1.5, 1.2, 0.9] }) && !k) return false; if (!sitBy(S, area, Math.min(4, 1 + Math.floor(m2 / 90))) && !atFloor(S, area, bench2(S), [0.8, 0.6])) return false; holdFirst(S, area, 'gallery bench');
    stands4(S, area, [['great ship model', { w: 2.4 }], ['exhibit case', { w: 2.0 }], ['figurehead'], ['tall exhibit case', { w: 1.6 }], ['exhibit pedestal'], ['exhibit case', { w: 1.6 }], ['gallery kiosk'], ['exhibit pedestal']], Math.ceil(m2 / 30), 1.6); if (S.H > 5) for (const u of [0.14, 0.86]) for (const v of [0.16, 0.84]) S0.hang(S, area, fixture(S, 'hanging banner', null, { h: 3.1, w: 1.3 }), x0 + w * u, y0 + d * v, w > d ? 0 : PI / 2, 'hanging banner');
    walls4(S, area, ['museum banner', 'exhibit story panel'], Math.ceil(m2 / 30)); for (let i = 0; i < 2 + m2 / 60; i++) greenBy(S, area); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, [upTo(4, single(S, area, thing(S, 'exhibit case', { w: 1.8 }))), upTo(2, single(S, area, bench2(S))), upTo(4, single(S, area, thing(S, 'exhibit pedestal')))]); return true;
  });
  const museumHall = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), wd = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]); if (!mounted(S, area, 'exhibit story panel', { must: true, ws: [1.7, 1.2, 0.75], clear: false }) && !mounted(S, area, 'museum banner', { must: true, clear: false })) return false;
    for (let i = 0; i < Math.ceil(m2 / 40); i++) kits(S, area, 'gallery bench', () => bench2(S)()[0], [0], [0.95, 0.8]); if (/cases/.test(layout) && wd > 2.6) for (let i = 0; i < 1 + m2 / 60; i++) kits(S, area, 'exhibit case', (w) => fixture(S, 'exhibit case', null, { w }), [1.8, 1.3], 1.1); if (/pedestals/.test(layout) && wd > 2.2) for (let i = 0; i < 1 + m2 / 45; i++) kits(S, area, 'exhibit pedestal', () => fixture(S, 'exhibit pedestal'), [0], 1.0);
    walls4(S, area, ['exhibit story panel', 'museum banner', 'exhibit story panel'], Math.ceil(m2 / 11)); for (let i = 0; i < m2 / 60; i++) greenBy(S, area); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, []); return true;
  });
  // behind the scenes
  const archiveUp = (S) => bays((w) => [fixture(S, 'archive shelving', null, { w }), 'archive shelving'], 0.92, 2.1);
  const pictureRacks = antiqueFloor((S, area, layout) => { const m2 = m2Of(area), rk = (w) => single(S, area, thing(S, 'painting rack', { w })); let n = 0; if (/walls/.test(layout)) for (let i = 0; i < m2 / 9; i++) n += kits(S, area, 'painting rack', (w) => fixture(S, 'painting rack', null, { w }), [3.2, 2.4, 1.7], 1.0) ? 1 : 0; for (const [w, g] of [[3.3, 1.0], [2.6, 0.95], [1.9, 0.85], [1.65, 0.7]]) if (!n || m2 / n > 11) n += spread(S, area, rk(w), g, { max: Math.ceil(m2 / 8) - n }); if (!n) return false; holdFirst(S, area, 'painting rack'); const nx = archiveUp(S); wallsOf(S, area, nx, { deep: 0.58, front: 0.85, what: 'the boxes' }); floorOf2(S, area, [upTo(2, single(S, area, thing(S, 'art crates', { w: 1.3 })))]); return true; });
  const archiveRoom = antiqueFloor((S, area, layout) => { const m2 = m2Of(area), nx = archiveUp(S), isle = (w) => backs(S, area, () => fixture(S, 'archive shelving', null, { w }), 'archive shelving'), rows = () => { for (const [w, g] of [[2.1, 0.95], [1.5, 0.85]]) if (countIn(S, area, 'archive shelving') < m2 / 4) spread(S, area, isle(w), g, { max: Math.ceil(m2 / 8) }); }; if (/rows/.test(layout)) rows(); wallsOf(S, area, nx, { deep: 0.58, front: 0.85, what: 'the boxes' }); if (m2 > 22) star(S, area, 'conservation table', [2.0, 1.7], false); if (!/rows/.test(layout)) rows(); if (!hasIn(S, area, 'archive shelving') && !surely(S, area, 'archive shelving', (w) => fixture(S, 'archive shelving', null, { w }), [2.0, 1.4, 0.95])) return false; holdFirst(S, area, 'archive shelving'); floorOf2(S, area, []); return true; });
  const crateUp = (S) => bays((w) => [fixture(S, 'art crates', null, { w }), 'art crates'], 1.25, 2.1);
  const crating = antiqueFloor((S, area, layout) => { const m2 = m2Of(area), nx = crateUp(S); if (m2 > 18) star(S, area, 'conservation table', [2.1, 1.7], false); if (/floor/.test(layout)) stands4(S, area, [['art crates', { w: 1.9 }], ['art crates', { w: 1.4 }]], Math.ceil(m2 / 14), 1.1); furnitureWalls(S, area, longer(S, area).slice(0, 2), { next: nx, deep: 0.98, front: 1.0, hang: false, what: 'the crates' }); if (!hasIn(S, area, 'art crates') && !surely(S, area, 'art crates', (w) => fixture(S, 'art crates', null, { w }), [1.8, 1.25])) return false; holdFirst(S, area, 'art crates'); wallsOf(S, area, archiveUp(S), { deep: 0.58, front: 0.85, what: 'the boxes' }); floorOf2(S, area, [upTo(2, single(S, area, thing(S, 'art crates', { w: 1.4 })))]); return true; });
  const conserving = antiqueFloor((S, area, layout) => { const m2 = m2Of(area), tb = (w) => single(S, area, thing(S, 'conservation table', { w })); let n = 0; if (/one/.test(layout) && star(S, area, 'conservation table', [2.2, 1.8], false)) n = 1; for (const [w, g] of [[2.1, 1.0], [1.8, 0.85], [1.62, 0.7]]) if (!n || m2 / n > 18) n += spread(S, area, tb(w), g, { max: Math.max(1, Math.ceil(m2 / 15) - n) }); if (!n) return false; holdFirst(S, area, 'conservation table'); kits(S, area, 'hand sink', () => S.make('hand sink', null), [0], [0.8, 0.65]); if (m2 > 40) kits(S, area, 'painting rack', (w) => fixture(S, 'painting rack', null, { w }), [2.0, 1.65], 0.9); wallsOf(S, area, archiveUp(S), { deep: 0.58, front: 0.85, what: 'the boxes' }); floorOf2(S, area, [upTo(1, single(S, area, thing(S, 'art crates', { w: 1.3 })))]); return true; });
  const MUSEUMS = { 'museum admissions': admissions, 'great hall': greatHall, 'exhibit entrance': exhibitStart, ...Object.fromEntries(Object.keys(EXHIBIT).map((k) => [k, exhibitRoom])), 'museum hall': museumHall, 'picture racks': pictureRacks, 'archive shelves': archiveRoom, 'crating floor': crating, 'conservation lab': conserving };
  // ---- a police station -----------------------------------------------------------------------------------------
  Object.assign(HANGS, { 'station badge': [1.1, 0.95, 0.82], 'wanted board': [2.3, 1.8, 1.4, 1.12], 'wall of honor': [2.7, 2.1, 1.45], 'camera wall': [3.3, 2.6, 2.1, 1.85], 'case board': [2.9, 2.3, 1.85, 1.62], 'beat map': [2.5, 2.0, 1.6, 1.32], 'observation mirror': [2.1, 1.7, 1.4, 1.22], "prisoners' phone": [0.46], 'gun lockers': [1.45, 1.1, 0.75] });
  Object.assign(EYE, { 'station badge': 2.05, 'camera wall': 1.75, 'observation mirror': 1.5, "prisoners' phone": 1.4, 'gun lockers': 1.35 });
  const of5 = (S, obj, more) => (w) => under1(S, another(S, obj, fixture(S, obj, null, Object.assign(w ? { w } : {}, more || {})))), one5 = (S, area, obj, dims) => single(S, area, thing(S, obj, dims)), up5 = (S, obj, lo, hi) => bays((w) => [of5(S, obj)(w), obj], lo, hi);
  const rest5 = (S, area, next, o, sets) => { (S.bays = S.bays || {})[area.id] = [next || (() => null), Object.assign({ deep: 0.5, front: 0.75 }, o || {})]; floorOf2(S, area, sets || []); return true; };
  // a run of steel mesh from wall to wall, its gate standing open: across the area at v (0..1 of its long way), or along
  // the side it shares with the next area (side)
  const caged = (S, area, side, v = 0.5) => {
    const [x0, y0, x1, y1] = area.rect, ax = side ? side === 'n' || side === 's' : x1 - x0 < y1 - y0, lo = (ax ? x0 : y0) + 0.03, hi = (ax ? x1 : y1) - 0.03, base = side ? { n: y0 + 0.06, s: y1 - 0.06, w: x0 + 0.06, e: x1 - 0.06 }[side] : ax ? y0 + (y1 - y0) * v : x0 + (x1 - x0) * v, L = hi - lo, inward = side ? (side === 'n' || side === 'w' ? 1 : -1) : 1;
    for (const e of S.shuffle([0.5, 0.3, 0.7]).concat([0.02, 0.98])) { const g0 = lo + (L - 1.04) * e, bits = [[lo, g0], [g0 + 1.04, hi]].filter(([a, b]) => b - a > 0.2); if (bits.some(([a, b]) => b - a < 0.92)) continue; const group = `cage ${area.id}`; if (S.attempt(() => {
      for (const [a, b] of bits) { const k = Math.ceil((b - a) / 5.2), w = (b - a) / k; for (let i = 0; i < k; i++) { const m = a + w * (i + 0.5), p = S.put(area, fixture(S, 'steel cage', null, { w: w - 0.004 }), ax ? m : base, ax ? base : m, ax ? 0 : PI / 2, 0, { role: 'steel cage', group, free: true }); if (!p) return false; p.must = true; } }
      const u = g0 + 0.05, m = base + inward * 0.55, p = S.put(area, fixture(S, 'cage gate'), ax ? u : m, ax ? m : u, ax ? PI / 2 : 0, 0, { role: 'cage gate', group, free: true }); if (!p) return false; p.must = true; S.keep.push(ax ? [g0 + 0.12, base - 0.7, g0 + 1.0, base + 0.7] : [base - 0.7, g0 + 0.12, base + 0.7, g0 + 1.0]); return passable(S); })) return true; }
    return false;
  };
  const sideTo = (S, area, kind) => { const b = S.plan.areas.find((q) => q.kind === kind), a = area.rect; if (!b) return null; const r = b.rect; return Math.abs(r[3] - a[1]) < 0.2 ? 'n' : Math.abs(r[1] - a[3]) < 0.2 ? 's' : Math.abs(r[2] - a[0]) < 0.2 ? 'w' : Math.abs(r[0] - a[2]) < 0.2 ? 'e' : null; };
  const stationLobby = antiqueFloor((S, area, layout) => {
    if (!deskAt(S, area, layout, 'station front desk', 2.62, 4.4)) return false; const m2 = m2Of(area), w = longer(S, area), seat = (l) => kits(S, area, 'station seats', of5(S, 'station seats'), l, [0.9, 0.7, 0.55]); mounted(S, area, 'station badge', { keep: true }); if (!seat([2.7, 2.2, 1.65]) && !surely(S, area, 'station seats', of5(S, 'station seats'), [2.2, 1.65])) return false; holdFirst(S, area, 'station seats');
    kits(S, area, 'medicine drop box', () => fixture(S, 'medicine drop box'), [0], [0.7, 0.5]); if (!mounted(S, area, 'wanted board', { keep: true })) mounted(S, area, 'wanted board', { clear: false }); mounted(S, area, 'wall of honor'); placed(S, area, one5(S, area, 'station flags'), [0.15, 0.05], corner(area), 8);
    for (let i = 0; i < m2 / 26; i++) seat([2.7, 1.65]); if (m2 > 55) spread(S, area, backs(S, area, () => of5(S, 'station seats')(2.2), 'station seats'), 1.3, { max: Math.floor(m2 / 40) }); greenBy(S, area); if (m2 > 30) greenBy(S, area); walls4(S, area, ['wall of honor', 'wanted board'], 1 + Math.floor(m2 / 30)); void w; return rest5(S, area, up5(S, 'station seats', 1.62, 2.7), { deep: 0.68, front: 0.8 });
  });
  // rows of chairs with an arm to write on, all facing the podium and what hangs behind it
  const briefed = (front, more) => antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), ch = one5(S, area, 'briefing chair');
    for (const g of frontWalls(S, area, 1.6)) { const ok = S.attempt(() => {
      const [lo, hi] = spanOf(area, g), mid = (lo + hi) / 2; let hung = null; for (const f of front) if (!hung) hung = mounted(S, area, f, { walls: [g], must: true, clear: false }); if (!hung) return false; const u0 = Math.max(lo + 0.9, Math.min(hi - 0.9, hung.u)); let pd = null; const pm = one5(S, area, 'briefing podium');
      for (const du of [0, 0.9, -0.9, 1.6, -1.6]) for (const v of [1.15, 0.95]) pd = pd || S.attempt(() => { const p = pm.put(...S.at(g, u0 + du, v), g.ang); return p && passable(S) && p; }); if (!pd) return false; stays(pd); void mid;
      const aisle = /aisle/.test(layout) && hi - lo > 5.2, want = Math.min(96, Math.floor(m2 / 1.35)); let n = 0;
      if (aisle) { const k = Math.floor((hi - lo - 1.0 - 1.1) / 2 / 0.74), deep = deepOf(area, g); for (let v = 2.5; v + 0.4 <= deep - 0.7; v += 1.05) for (let i = 0; i < k * 2 && n < want; i++) { const s = i < k ? -1 : 1, u = (lo + hi) / 2 + s * (0.55 + 0.37 + (i % k) * 0.74); if (S.attempt(() => ch.put(...S.at(g, u, v), g.ang + PI) && passable(S))) n++; } }
      if (!n) n = ranks(S, area, g, ch, { v0: 2.15, gu: 0.06, gv: 0.36, end: 0.7, side: 0.6, max: want }); return n >= Math.max(3, Math.floor(m2 / 7)) && passable(S); }); if (ok) { holdFirst(S, area, 'briefing chair'); more(S, area, m2, g); return true; } }
    return false;
  });
  const communityRoom = briefed(['camera wall', 'station badge', 'wanted board'], (S, area, m2) => {
    mounted(S, area, 'station badge'); placed(S, area, one5(S, area, 'station flags'), [0.12, 0.04], corner(area), 8); if (m2 > 40) kit(S, area, longer(S, area), 'kitchenette', sizes(S, 'kitchenette', null, null, [2.4, 1.8]), {}); walls4(S, area, ['wanted board', 'wall of honor'], 1 + Math.floor(m2 / 40)); greenBy(S, area); rest5(S, area, up5(S, 'station seats', 1.62, 2.7), { deep: 0.68, front: 0.75 });
  });
  const briefingFloor = briefed(['beat map'], (S, area, m2) => { mounted(S, area, 'camera wall'); kits(S, area, 'radio chargers', of5(S, 'radio chargers'), [1.6, 1.2, 0.92], [0.7, 0.55]); walls4(S, area, ['wanted board', 'station badge'], 1 + Math.floor(m2 / 30)); rest5(S, area, up5(S, 'duty gear shelves', 1.22, 1.7), { deep: 0.58, front: 0.75 }); });
  const reportDesks = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), mk = of5(S, 'report desks'); let n = 0; if (/back to back/.test(layout)) for (const w of [3.3, 2.6, 1.9]) if (!n) n = spread(S, area, backs(S, area, () => mk(w), 'report desks'), 0.95, { max: Math.max(1, Math.floor(m2 / 24)) }); n += furnitureWalls(S, area, longer(S, area).slice(0, 3), { next: up5(S, 'report desks', 1.25, 3.2), deep: 1.36, front: 0.75, hang: false, what: 'the desks' }); if (!n && !surely(S, area, 'report desks', mk, [2.2, 1.6, 1.25])) return false; holdFirst(S, area, 'report desks');
    kits(S, area, 'radio chargers', of5(S, 'radio chargers'), [1.5, 1.1, 0.92], [0.7, 0.55]); walls4(S, area, ['beat map', 'wanted board'], 1 + Math.floor(m2 / 26)); return rest5(S, area, up5(S, 'case file shelves', 0.95, 1.8));
  });
  const dispatchFloor = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), mk = (w) => one5(S, area, 'dispatch console', { w }); mounted(S, area, 'camera wall', { keep: true, clear: false }); let n = 0; const want = Math.max(1, Math.min(6, Math.round(m2 / 16))), g0 = S.L.pieces.find((p) => p.area === area.id && p.role === 'camera wall');
    if (/facing/.test(layout) && g0 && g0.wallAt) for (const w of [2.3, 1.95]) for (const [v0, gu] of [[1.5, 0.75], [1.1, 0.5]]) if (!n) n = ranks(S, area, g0.wallAt, mk(w), { v0, gu, gv: 0.95, end: 0.5, side: 0.7, max: want }); for (const [w, gp] of [[2.3, 0.95], [1.95, 0.8], [1.95, 0.6]]) if (n < Math.min(2, want)) n += spread(S, area, mk(w), gp, { max: want - n }); if (!n) return false; holdFirst(S, area, 'dispatch console');
    if (!surely(S, area, 'radio racks', of5(S, 'radio racks'), [1.8, 1.25, 0.65])) return false; holdFirst(S, area, 'radio racks'); walls4(S, area, ['beat map', 'wanted board'], 1 + Math.floor(m2 / 30)); furnitureWalls(S, area, longer(S, area).slice(0, 2), { next: up5(S, 'case file shelves', 0.95, 1.6), deep: 0.5, front: 0.85, hang: false, what: 'the files' }); return rest5(S, area, up5(S, 'case file shelves', 0.95, 1.8), null, [upTo(1, mk(1.95))]);
  });
  const deskSets5 = (S, area, w = 1.6) => one5(S, area, "detective's desk", { w });
  // two desks front to front, or each by itself, all over the floor
  const desks5 = (S, area, layout, per) => { const m2 = m2Of(area), sp = () => of5(S, "detective's desk")(1.6), D = S.deep(sp()), W = S.wide(sp()), pairD = { w: W + 0.02, d: 2 * D + 0.03, seats: 2, put: (x, y, t) => { const group = `floor ${area.id} ${setNo(S)}`; let f = null; for (const s of [1, -1]) { const p = stood(S, area, sp(), "detective's desk", x - Math.sin(t) * s * (D / 2 + 0.004), y + Math.cos(t) * s * (D / 2 + 0.004), t + (s > 0 ? 0 : PI), { group }); if (!p) return null; f = f || p; } f.set = true; return f; } }, want = Math.max(1, Math.floor(m2 / per)), n = () => countIn(S, area, "detective's desk"); if (/pairs/.test(layout)) for (const g of [1.05, 0.85]) if (n() < 2) spread(S, area, pairD, g, { max: Math.floor(want / 2) }); for (const g of [0.95, 0.8, 0.65]) if (n() < want) spread(S, area, deskSets5(S, area), g, { max: want - n() }); return n(); };
  const recordsRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), nx = up5(S, 'case file shelves', 0.92, 2.1), isle = (w) => backs(S, area, () => of5(S, 'case file shelves')(w), 'case file shelves'); let d = null; for (const g of [1.0, 0.8, 0.6]) d = d || placed(S, area, deskSets5(S, area), [g], byWall(area), 12); if (!d && !atFloor(S, area, thing(S, "detective's desk", { w: 1.45 }), [0.7, 0.55])) return false; holdFirst(S, area, "detective's desk");
    if (/rows/.test(layout) || m2 > 45) for (const [w, g] of [[2.1, 1.0], [1.5, 0.85]]) if (countIn(S, area, 'case file shelves') < m2 / 6) spread(S, area, isle(w), g, { max: Math.ceil(m2 / 12) }); wallsOf(S, area, nx, { deep: 0.5, front: 0.85, what: 'the files' }); if (!hasIn(S, area, 'case file shelves') && !surely(S, area, 'case file shelves', of5(S, 'case file shelves'), [1.8, 1.3, 0.92])) return false; holdFirst(S, area, 'case file shelves'); kits(S, area, 'copier', () => S.make('copier', null), [0], [0.7, 0.55]); walls4(S, area, ['beat map', 'wanted board'], 1); greenBy(S, area); floorOf2(S, area, [upTo(1, deskSets5(S, area))]); return true;
  });
  const gunRoom = antiqueFloor((S, area, layout) => {
    const long = Math.max(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]); const v = long < 4.4 ? 0.5 : /near/.test(layout) ? 0.42 : 0.52; if (![v, 0.5, 0.6, 0.36, 0.66, 0.3].some((e) => caged(S, area, null, e))) return false;
    const m2 = m2Of(area), nx = mixBays(up5(S, 'gun cage', 1.02, 2.1), up5(S, 'ammunition shelves', 0.92, 1.7), up5(S, 'gun cage', 1.02, 2.1)); if (!surely(S, area, 'gun cage', of5(S, 'gun cage'), [2.1, 1.6, 1.05]) || !surely(S, area, 'ammunition shelves', of5(S, 'ammunition shelves'), [1.6, 1.2, 0.92])) return false; holdFirst(S, area, 'gun cage'); holdFirst(S, area, 'ammunition shelves'); kits(S, area, "armorer's bench", of5(S, "armorer's bench"), [2.3, 1.9, 1.55], [0.9, 0.7]); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.58, front: 0.9, hang: false, what: 'the guns' }); const isle = (w) => backs(S, area, () => of5(S, 'ammunition shelves')(w), 'ammunition shelves'); if (m2 > 34) spread(S, area, isle(1.3), 0.85, { max: 1 }); return rest5(S, area, nx, { deep: 0.58, front: 0.75 }, [upTo(2, isle(1.0))]);
  });
  const gearStore = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), nx = mixBays(up5(S, 'duty gear shelves', 1.22, 2.1), up5(S, 'duty gear shelves', 1.22, 1.8), up5(S, 'duty lockers', 0.64, 1.9)); if (!surely(S, area, 'radio chargers', of5(S, 'radio chargers'), [1.7, 1.3, 0.92])) return false; holdFirst(S, area, 'radio chargers'); if (/rows/.test(layout)) for (const [w, g] of [[1.9, 1.0], [1.4, 0.85]]) spread(S, area, backs(S, area, () => of5(S, 'duty gear shelves')(w), 'duty gear shelves'), g, { max: Math.ceil(m2 / 16) });
    furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.94, front: 0.85, hang: false, what: 'the gear' }); if (!hasIn(S, area, 'duty gear shelves') && !surely(S, area, 'duty gear shelves', of5(S, 'duty gear shelves'), [1.8, 1.25])) return false; holdFirst(S, area, 'duty gear shelves'); walls4(S, area, ['wanted board'], 1); return rest5(S, area, up5(S, 'duty gear shelves', 1.22, 1.8), { deep: 0.58 });
  });
  const evidenceIn = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), put = [() => surely(S, area, 'evidence lockers', of5(S, 'evidence lockers'), [2.4, 1.8, 1.3, 1.02]), () => surely(S, area, 'evidence bench', of5(S, 'evidence bench'), [2.3, 1.9, 1.62])]; if (/on the wall/.test(layout)) put.reverse(); if (!put[0]() || !put[1]()) return false; holdFirst(S, area, 'evidence lockers'); holdFirst(S, area, 'evidence bench');
    kits(S, area, 'evidence dryer', of5(S, 'evidence dryer'), [0], [0.85, 0.65]); kits(S, area, 'evidence refrigerator', of5(S, 'evidence refrigerator'), [0], [0.8, 0.6]); kits(S, area, 'hand sink', () => S.make('hand sink', null), [0], [0.75, 0.6]); if (m2 > 26) kits(S, area, 'evidence lockers', of5(S, 'evidence lockers'), [1.8, 1.02], 0.9); const nx = up5(S, 'case file shelves', 0.95, 1.6); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.5, front: 0.85, hang: false, what: 'the files' }); return rest5(S, area, nx);
  });
  const evidenceStore = antiqueFloor((S, area, layout) => {
    const side = sideTo(S, area, 'evidence intake'); if (!caged(S, area, side, 0.3) && ![0.4, 0.55, 0.3, 0.68, 0.24, 0.76].some((v) => caged(S, area, null, v))) return false; const m2 = m2Of(area), nx = up5(S, 'evidence shelves', 1.02, 2.3), isle = (w) => backs(S, area, () => of5(S, 'evidence shelves')(w), 'evidence shelves'); if (/rows/.test(layout)) for (const [w, g] of [[2.3, 1.0], [1.6, 0.9], [1.1, 0.85]]) if (countIn(S, area, 'evidence shelves') < m2 / 7) spread(S, area, isle(w), g, { max: Math.ceil(m2 / 12) });
    furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.6, front: 0.9, hang: false, what: 'the evidence' }); if (!hasIn(S, area, 'evidence shelves') && !surely(S, area, 'evidence shelves', of5(S, 'evidence shelves'), [2.0, 1.4, 1.02])) return false; holdFirst(S, area, 'evidence shelves'); if (!/rows/.test(layout) && m2 > 26) spread(S, area, isle(1.6), 0.95, { max: Math.ceil(m2 / 18) }); return rest5(S, area, nx, { deep: 0.6, front: 0.75 }, [upTo(2, isle(1.3))]);
  });
  const bookingRoom = antiqueFloor((S, area, layout) => {
    if (!deskAt(S, area, layout, 'booking counter', 2.25, 4.3)) return false; const m2 = m2Of(area); for (const [obj, ws] of [['photo station', [1.6, 1.32]], ['fingerprint station', [0]], ['property lockers', [1.9, 1.5, 0.92]], ['holding bench', [2.5, 2.0, 1.42]]]) { if (!surely(S, area, obj, of5(S, obj), ws)) return false; holdFirst(S, area, obj); }
    kits(S, area, 'breath tester', of5(S, 'breath tester'), [0], [0.8, 0.6]); mounted(S, area, "prisoners' phone"); mounted(S, area, 'gun lockers'); kits(S, area, 'station eyewash', of5(S, 'station eyewash'), [0], [0.75, 0.55]); if (m2 > 60) { kits(S, area, 'property lockers', of5(S, 'property lockers'), [1.9, 1.2], 0.85); kits(S, area, 'holding bench', of5(S, 'holding bench'), [2.4, 1.6], 0.8); } walls4(S, area, ['camera wall', 'wanted board'], 1 + Math.floor(m2 / 50)); const mid = (w) => backs(S, area, () => of5(S, 'holding bench')(w), 'holding bench'); if (m2 > 34) spread(S, area, mid(2.0), 1.15, { max: Math.ceil(m2 / 26) }); return rest5(S, area, up5(S, 'property lockers', 0.92, 1.9), { deep: 0.5, front: 0.8 }, [upTo(3, mid(1.6))]);
  });
  // cells side by side down a wall, their fronts to the room, one of them shut off by a door
  const cellBlock = antiqueFloor((S, area, layout) => {
    const mine = () => S.L.pieces.filter((p) => p.area === area.id && /cell$/.test(p.role)).length, d = Math.min(2.65, (Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]) - 1.5)), mk = (w) => { const role = mine() === (S.shut5 = S.shut5 == null ? 1 + Math.floor(S.rnd() * 2) : S.shut5) ? 'closed cell' : 'holding cell'; return [of5(S, role, { d: Math.max(2.22, d) })(w), role]; }, next = bays(mk, 2.02, 2.72), W = longer(S, area), way = sideTo(S, area, 'booking'), far = way ? W.filter((g) => g.side === acrossS[way]) : [], side = far.length ? far : W.filter((g) => g.side === W[0].side), o = (front) => ({ next, deep: Math.max(2.24, d) + 0.03, front, hang: false, off: 0.01, what: 'the cells' }); let n = 0;
    for (const f of [1.25, 1.0, 0.85]) if (!n) n = furnitureWalls(S, area, side, o(f)); if (!n) for (const f of [1.0, 0.85]) if (!n) n = furnitureWalls(S, area, W, o(f)); if (!n && !surely(S, area, 'holding cell', (w) => of5(S, 'holding cell', { d: 2.25 })(w), [2.4, 2.02])) return false; if (/round/.test(layout) || m2Of(area) > 80) furnitureWalls(S, area, W.filter((g) => !side.includes(g)), o(1.4)); if (!hasIn(S, area, 'holding cell')) return false; for (const p of S.L.pieces) if (p.area === area.id && /cell$/.test(p.role)) p.must = true;
    kits(S, area, 'holding bench', of5(S, 'holding bench'), [2.4, 1.8, 1.42], [0.8, 0.6]); kits(S, area, 'washdown hose', of5(S, 'washdown hose'), [0], [0.7, 0.55]); mounted(S, area, "prisoners' phone"); return rest5(S, area, null);
  });
  const interviewRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), mk = (w) => one5(S, area, 'interview table', { w }); let p = null; for (const w of m2 > 11 ? [1.8, 1.55] : [1.52]) for (const g of [0.7, 0.55, 0.42, 0.3, 0.2]) p = p || midst(S, area, mk(w), g); if (!p) return false; stays(p); if (!mounted(S, area, 'observation mirror', { must: true, clear: false })) return false; if (m2 > 14) kits(S, area, 'case file shelves', of5(S, 'case file shelves'), [0.95], 0.6); void layout; return rest5(S, area, null);
  });
  const vehicleBay = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, SIDE = { front: 'n', back: 's', left: 'w', right: 'e' }, big = S.plan.doors.filter((d) => d.w > 2.4 && SIDE[d.wall]); const s = big.length ? SIDE[big[0].wall] : x1 - x0 > y1 - y0 ? 'n' : 'w', ax = s === 'n' || s === 's', lo = ax ? x0 : y0, hi = ax ? x1 : y1, deep = ax ? y1 - y0 : x1 - x0, ang = { n: 0, s: PI, w: -PI / 2, e: PI / 2 }[s], lw = Math.min(3.9, Math.max(3.25, big.length ? big[0].w + 0.3 : 3.5)), k = Math.max(1, Math.floor((hi - lo - 1.2) / (lw + 0.15))), at = big.length ? big.filter((d) => SIDE[d.wall] === s).map((d) => d.x) : Array.from({ length: Math.min(3, k) }, (_, i, l) => (lo + hi) / 2 + (i - (Math.min(3, k) - 1) / 2) * (lw + 0.15)); let n = 0;
    for (const u of at) { const L = Math.min(6.3, deep - 1.6), w = Math.min(lw, 2 * Math.min(u - lo, hi - u) - 0.3); if (L < 5 || w < 3.2) continue; const v = 0.35 + L / 2, x = ax ? u : s === 'w' ? x0 + v : x1 - v, y = ax ? (s === 'n' ? y0 + v : y1 - v) : u, p = S.put(area, fixture(S, 'bay lane', null, { w, d: L }), x, y, ang, 0.001, { role: 'bay lane', sure: true }); if (p) { p.must = true; n++; S.keep.push(ax ? [u - w / 2 + 0.3, Math.min(y - L / 2, y0), u + w / 2 - 0.3, y + L / 2] : [x - L / 2, u - w / 2 + 0.3, x + L / 2, u + w / 2 - 0.3]); } } if (!n) return false;
    if (!mounted(S, area, 'gun lockers', { must: true }) && !mounted(S, area, 'gun lockers', { must: true, clear: false })) return false; for (const [obj, ws] of [['station eyewash', [0]], ['washdown hose', [0]], ['holding bench', [2.0, 1.45]], ['duty gear shelves', [1.9, 1.4]], ...(/work wall/.test(layout) ? [['duty gear shelves', [2.1, 1.5]], ['duty gear shelves', [1.8, 1.3]]] : [])]) kits(S, area, obj, of5(S, obj), ws, [0.75, 0.55]);
    const inner = ax ? (s === 'n' ? y1 : y0) : s === 'w' ? x1 : x0, sg = s === 'n' || s === 'w' ? -1 : 1; for (const u of at.flatMap((a) => [a - 1.15, a + 1.15])) S.attempt(() => S.put(area, fixture(S, 'yellow posts'), ax ? u : inner + sg * 1.05, ax ? inner + sg * 1.05 : u, 0, 0, { role: 'yellow posts' }) && passable(S)); return rest5(S, area, up5(S, 'duty gear shelves', 1.22, 2.0), { deep: 0.58, front: 0.75 });
  });
  const detectives = antiqueFloor((S, area, layout) => { const m2 = m2Of(area); if (!mounted(S, area, 'case board', { must: true })) return false; if (!desks5(S, area, layout, 11.5)) return false; holdFirst(S, area, "detective's desk"); if (m2 > 50) mounted(S, area, 'case board'); kits(S, area, 'copier', () => S.make('copier', null), [0], [0.7, 0.55]); walls4(S, area, ['beat map', 'wanted board'], 1 + Math.floor(m2 / 40)); furnitureWalls(S, area, longer(S, area), { next: up5(S, 'case file shelves', 0.95, 1.9), deep: 0.5, front: 0.85, hang: false, what: 'the files' }); greenBy(S, area); return rest5(S, area, up5(S, 'case file shelves', 0.95, 1.8), null, [upTo(2, deskSets5(S, area))]); });
  const sergeants = antiqueFloor((S, area, layout) => { const m2 = m2Of(area); if (!mounted(S, area, 'beat map', { must: true })) return false; if (!desks5(S, area, layout, 10)) return false; holdFirst(S, area, "detective's desk"); kits(S, area, 'radio chargers', of5(S, 'radio chargers'), [1.3, 0.92], [0.7, 0.55]); walls4(S, area, ['wanted board', 'camera wall'], 1 + Math.floor(m2 / 40)); furnitureWalls(S, area, longer(S, area), { next: up5(S, 'case file shelves', 0.95, 1.7), deep: 0.5, front: 0.85, hang: false, what: 'the files' }); greenBy(S, area); return rest5(S, area, up5(S, 'case file shelves', 0.95, 1.7), null, [upTo(2, deskSets5(S, area))]); });
  const chiefFront = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), walls = /side/.test(layout) ? S.shuffle(longer(S, area)) : longer(S, area).sort((p, q) => (q.side === 's') - (p.side === 's')), ds = deskSets5(S, area); let ok = false; for (const g of walls) for (const v of [0.1, 0.35]) for (const u of range(g.a + ds.w / 2 + 0.05, g.b - ds.w / 2 - 0.05, 0.25).sort((p, q) => Math.abs(p - (g.a + g.b) / 2) - Math.abs(q - (g.a + g.b) / 2))) if (!ok) ok = !!S.attempt(() => ds.put(...S.at(g, u, ds.d / 2 + v), g.ang) && passable(S)); if (!ok && !atFloor(S, area, thing(S, "detective's desk", { w: 1.45 }), [0.7, 0.5])) return false; holdFirst(S, area, "detective's desk");
    if (!surely(S, area, 'station seats', of5(S, 'station seats'), [2.2, 1.65])) return false; holdFirst(S, area, 'station seats'); mounted(S, area, 'station badge'); mounted(S, area, 'wall of honor'); furnitureWalls(S, area, longer(S, area).slice(0, 2), { next: lowCases(S), deep: 0.4, front: 0.7, hang: false, what: 'the books' }); greenBy(S, area); if (m2 > 24) kits(S, area, 'copier', () => S.make('copier', null), [0], 0.7); return rest5(S, area, mixBays(up5(S, 'case file shelves', 0.95, 1.6), lowCases(S)));
  });
  const chiefRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), cc = S.make('client chair', null), cw = S.deep(cc), dk = (w) => of5(S, "chief's desk")(w), W = longer(S, area), door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), far = (g) => { const m = S.at(g, (g.a + g.b) / 2, 0); return door ? Math.hypot(m[0] - door.at[0], m[1] - door.at[1]) : 0; }, walls = W.sort((p, q) => (/facing/.test(layout) ? far(q) - far(p) : q.len - p.len));
    for (const w of [2.15, 1.92]) for (const g of walls) { const sp = dk(w), D = S.deep(sp), wd = S.wide(sp), mid = (g.a + g.b) / 2; for (const u of range(g.a + wd / 2 + 0.05, g.b - wd / 2 - 0.05, 0.2).sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid))) for (const v of [0.04, 0.3]) { const group = `chief ${area.id}`; if (S.attempt(() => { const p = stood(S, area, sp, "chief's desk", ...S.at(g, u, D / 2 + v), g.ang, { group }); if (!p) return false; p.must = true; let k = 0; for (const e of [-0.5, 0.5]) if (stood(S, area, cc, 'client chair', ...S.at(g, u + e, D + v + 0.12 + cw / 2), g.ang + PI, { group })) k++; return k > 0 && passable(S); })) { for (const p of S.L.pieces) if (p.group === group) p.must = true; mounted(S, area, 'wall of honor'); mounted(S, area, 'station badge'); placed(S, area, one5(S, area, 'station flags'), [0.12, 0.04], corner(area), 8); const nx = lowCases(S, true); furnitureWalls(S, area, longer(S, area).slice(0, 2), { next: (i, room) => (countIn(S, area, 'library shelves') < 2 + m2 / 20 ? nx(i, room) : null), deep: 0.4, front: 0.6, hang: false, what: 'the books' }); if (m2 > 24) kits(S, area, 'station seats', of5(S, 'station seats'), [1.65], 0.7); greenBy(S, area); return rest5(S, area, nx, { deep: 0.4 }); } } }
    return false;
  });
  const conference5 = antiqueFloor((S, area, layout) => { const m2 = m2Of(area); let p = null; for (const w of [5.3, 4.6, 3.9, 3.2, 2.42]) for (const g of [0.95, 0.8, 0.65, 0.5]) p = p || midst(S, area, one5(S, area, 'station table', { w }), g); if (!p) return false; stays(p); mounted(S, area, /screen/.test(layout) ? 'camera wall' : 'beat map', { keep: true }); placed(S, area, one5(S, area, 'station flags'), [0.12, 0.04], corner(area), 8); walls4(S, area, ['camera wall', 'beat map', 'wall of honor'], 1 + Math.floor(m2 / 26)); furnitureWalls(S, area, longer(S, area).slice(0, 2), { next: lowCases(S), deep: 0.4, front: 0.75, hang: false, what: 'the shelves' }); greenBy(S, area); return rest5(S, area, lowCases(S), { deep: 0.4 }); });
  const stationBreak = antiqueFloor((S, area) => { if (!breakRoom(S, area)) return false; const m2 = m2Of(area); panelFirst(S); walls4(S, area, ['wanted board', 'station badge'], 1 + Math.floor(m2 / 40)); if (m2 > 24) kits(S, area, 'station seats', of5(S, 'station seats'), [2.7, 1.65], [0.8, 0.6]); greenBy(S, area); (S.bays = S.bays || {})[area.id] = [lowCases(S), { deep: 0.4, front: 0.7 }]; const isle = (w) => backs(S, area, () => of5(S, 'station seats')(w), 'station seats'); if (m2 > 60) spread(S, area, isle(2.2), 0.95, { loose: true, max: Math.floor(m2 / 30) }); floorOf2(S, area, [upTo(3, isle(1.7))]); return true; });
  const dutyGym = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), tm = one5(S, area, 'treadmill'), W = longer(S, area), walls = /wall/.test(layout) ? W.slice().sort((p, q) => q.outer - p.outer) : W; let n = 0; const want = Math.max(1, Math.min(6, Math.round(m2 / 16))); for (const g of walls) if (!n) { const [lo, hi] = [g.a, g.b], k = Math.min(want, Math.floor((hi - lo - 0.3) / (tm.w + 0.4))); for (let i = 0; i < k; i++) if (S.attempt(() => tm.put(...S.at(g, (lo + hi) / 2 + (i - (k - 1) / 2) * (tm.w + 0.4), tm.d / 2 + 0.55), g.ang) && passable(S))) n++; } if (!n && !atFloor(S, area, thing(S, 'treadmill'), [0.6, 0.45])) return false; holdFirst(S, area, 'treadmill');
    if (!surely(S, area, 'dumbbell rack', (w) => fixture(S, 'dumbbell rack', null, { w }), [1.8, 1.4, 1.0])) return false; holdFirst(S, area, 'dumbbell rack'); const wb = single(S, area, () => [fixture(S, 'weight bench'), 'weight bench']); let b = 0; for (const g of [0.85, 0.65, 0.5]) if (!b) b = spread(S, area, wb, g, { max: 1 + Math.floor(m2 / 22) }); if (!b) return false; holdFirst(S, area, 'weight bench');
    kits(S, area, 'kettlebells', () => fixture(S, 'kettlebells'), [0], [0.7, 0.55]); if (m2 > 40) spread(S, area, single(S, area, () => [fixture(S, 'heavy bag'), 'heavy bag']), 0.9, { loose: true, max: 1 }); const M = (w) => fixture(S, 'mirror wall', null, { w, h: Math.min(2.2, S.H - 0.45) }); for (const g of longer(S, area).slice(0, 1)) alongAll(S, area, g, 'mirror wall', M, 0.8, 2.4); kits(S, area, 'towel stand', (w) => fixture(S, 'towel stand', null, { w }), [0.85, 0.65], [0.6, 0.45]); walls4(S, area, ['wanted board', 'station badge'], 1); return rest5(S, area, null, null, [upTo(2, wb), upTo(2, tm)]);
  });
  const crimeLab = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area); if (!surely(S, area, 'fume hood', sch(S, 'fume hood'), [1.8, 1.5, 1.22], { fronts: [0.95, 0.8, 0.65] }) || !surely(S, area, 'evidence dryer', of5(S, 'evidence dryer'), [0])) return false; holdFirst(S, area, 'fume hood'); holdFirst(S, area, 'evidence dryer'); const bench = (w, d) => () => fixture(S, 'lab bench', null, { w, d }); let n = 0; for (const [w, g] of [[2.3, 1.05], [1.9, 0.9], [1.75, 0.75]]) if (!n) n = spread(S, area, /middle/.test(layout) ? stoolSet(S, area, bench(w, 1.25), 'lab bench', 2, 2) : stoolSet(S, area, bench(w, 0.8), 'lab bench', 0, 2), g, { max: Math.max(1, Math.floor(m2 / 14)) }); if (!n) return false; holdFirst(S, area, 'lab bench');
    kits(S, area, 'evidence bench', of5(S, 'evidence bench'), [2.2, 1.62], [0.85, 0.65]); kits(S, area, 'evidence refrigerator', of5(S, 'evidence refrigerator'), [0], [0.8, 0.6]); kits(S, area, 'hand sink', () => S.make('hand sink', null), [0], [0.75, 0.6]); const cs = bays((w) => [fixture(S, 'lab glassware case', null, { w }), 'lab glassware case'], 0.92, 1.85); furnitureWalls(S, area, longer(S, area), { next: cs, deep: 0.5, front: 0.8, hang: false, what: 'the glassware' }); walls4(S, area, ['camera wall', 'case board'], 1); return rest5(S, area, cs, { front: 0.7 });
  });
  const dutyBays = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), [x0, y0, x1, y1] = area.rect, short = Math.min(x1 - x0, y1 - y0), next = up5(S, 'duty lockers', 0.64, 2.5), o = { deep: 0.95, front: 0.95, hang: false, what: 'the lockers' }; let n = furnitureWalls(S, area, longer(S, area), Object.assign({ next }, o)); if (short > 4.9 && (/rows/.test(layout) || m2 > 40)) for (const w of [2.5, 1.86, 1.24]) n += spread(S, area, backs(S, area, () => of5(S, 'duty lockers')(w), 'duty lockers'), 1.05, { max: Math.max(1, Math.floor(m2 / 14)) });
    if (!n && !surely(S, area, 'duty lockers', of5(S, 'duty lockers'), [2.4, 1.6, 0.9])) return false; holdFirst(S, area, 'duty lockers'); kits(S, area, 'towel stand', (w) => fixture(S, 'towel stand', null, { w }), [0.85, 0.65], [0.6, 0.45]); spread(S, area, single(S, area, () => [fixture(S, 'club locker bench', null, { w: 1.5 }), 'club locker bench']), 0.75, { max: Math.floor(m2 / 18) }); walls4(S, area, ['wanted board'], 1); return rest5(S, area, next, o);
  });
  const stationHall = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area); if (!mounted(S, area, 'wanted board', { must: true, clear: false })) return false; const seq = /maps/.test(layout) ? ['beat map', 'wall of honor', 'wanted board'] : /badges/.test(layout) ? ['wall of honor', 'station badge', 'wanted board'] : ['wall of honor', 'wanted board', 'beat map']; if (/benches/.test(layout) || m2 > 40) for (let i = 0; i < Math.ceil(m2 / 45); i++) kits(S, area, 'station seats', of5(S, 'station seats'), [2.2, 1.65], [1.0, 0.9]); kits(S, area, 'drinking fountains', sch(S, 'drinking fountains'), [0], [0.9]); walls4(S, area, seq, Math.ceil(m2 / 13)); if (m2 > 30) greenBy(S, area); return rest5(S, area, null);
  });
  const STATIONS = { 'station lobby': stationLobby, 'community seating': communityRoom, 'briefing floor': briefingFloor, 'report writing': reportDesks, 'dispatch floor': dispatchFloor, 'records shelves': recordsRoom, 'gun room': gunRoom, 'gear store': gearStore, 'evidence store': evidenceStore, 'evidence intake': evidenceIn, 'holding cells': cellBlock, booking: bookingRoom, 'interview room': interviewRoom, 'vehicle bay': vehicleBay, "detectives' desks": detectives, "chief's office": chiefRoom, "chief's front office": chiefFront, 'conference table': conference5, 'station break room': stationBreak, "sergeants' desks": sergeants, 'duty gym': dutyGym, 'crime lab': crimeLab, 'duty locker bays': dutyBays, 'station hall': stationHall };
  // ---- under the ground floor --------------------------------------------------------------------------------------
  // pipes under the ceiling, from end to end of an area; lines of them where it is wide
  const pipesOver = (S, area, most = 1, obj = 'overhead pipes') => {
    const [x0, y0, x1, y1] = area.rect, w = x1 - x0, d = y1 - y0, ax = w >= d, L = (ax ? w : d) - 0.3, T = ax ? d : w; let n = 0; if (L < 1.5) return 0;
    for (let r = 0; r < most; r++) for (const v of most > 1 ? [0.18 + (0.64 * r) / (most - 1)] : S.shuffle([0.22, 0.78])) { const k = Math.max(1, Math.ceil(L / 5.8)), l = L / k; let m = 0; for (let i = 0; i < k; i++) { const u = (ax ? x0 : y0) + 0.15 + l * (i + 0.5), q = (ax ? y0 : x0) + T * v; if (S0.hang(S, area, fixture(S, obj, null, { w: Math.max(1.4, l - 0.01) }), ax ? u : q, ax ? q : u, ax ? 0 : PI / 2, obj)) m++; } n += m; if (m && most === 1) break; } return n;
  };
  const JUNK = ['sheeted furniture', 'stored boxes', 'old trunks', 'stacked chairs', 'old barrels'], junkBays = (S, l = JUNK) => mixBays(...S.shuffle(l).map((o) => up5(S, o, { 'sheeted furniture': 1.22, 'old barrels': 1.22 }[o] || 1.02, 1.9)));
  const heaps = (S, area, l, max, gap = 0.85) => { const o = S.shuffle(l); let k = 0; return spread(S, area, single(S, area, () => { const q = o[k++ % o.length]; return [fixture(S, q, null, { w: q === 'sheeted furniture' ? 1.6 : 1.3 }), q]; }), gap, { loose: true, max }); };
  const plantRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), two = /two/.test(layout) && m2 > 44; if (!surely(S, area, 'big boiler', of5(S, 'big boiler'), [1.55, 1.32], { fronts: [0.95, 0.8] })) return false; if (two) kits(S, area, 'big boiler', of5(S, 'big boiler'), [1.55, 1.32], [0.95, 0.8]); holdFirst(S, area, 'big boiler');
    for (const [obj, ws] of [['switch cabinets', [2.9, 2.2, 1.5, 0.75]], ['building pumps', [1.95, 1.62]], ['water tanks', [1.7, 1.42]]]) { if (!surely(S, area, obj, of5(S, obj), ws)) return false; holdFirst(S, area, obj); }
    for (const [obj, ws] of [['air handler', [3.5, 2.7, 1.8, 1.42]], ['sprinkler valves', [1.4, 1.22]], ["caretaker's bench", [2.3, 1.62]], ['sump pit', [0.9]], ...(m2 > 70 ? [['building pumps', [1.95]], ['air handler', [2.7]], ['switch cabinets', [1.5]]] : [])]) kits(S, area, obj, of5(S, obj), ws, [0.85, 0.65]);
    if (m2 > 60) spread(S, area, single(S, area, () => [fixture(S, 'air handler', null, { w: 3.0 }), 'air handler']), 1.0, { max: Math.max(1, Math.floor(m2 / 38)) }); pipesOver(S, area, m2 > 40 ? 2 : 1); const nx = mixBays(up5(S, 'switch cabinets', 0.72, 1.6), up5(S, 'stored boxes', 1.02, 1.6), up5(S, 'old barrels', 1.22, 1.8)); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.68, front: 0.9, hang: false, what: 'the machines' }); return rest5(S, area, nx, { deep: 0.66, front: 0.75 }, [upTo(5, single(S, area, () => [fixture(S, 'building pumps', null, { w: 1.7 }), 'building pumps'])), upTo(6, single(S, area, () => [fixture(S, 'water tanks', null, { w: 1.5 }), 'water tanks']))]);
  });
  // The firing line across the short way, by the door; lanes from it to the steel at the far end, a gap at one side of
  // the stalls for whoever goes down there
  // (a door farther down than the line: the way along that side leads back from it)
  const firingRange = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, ax = x1 - x0 >= y1 - y0, L = ax ? x1 - x0 : y1 - y0, T = ax ? y1 - y0 : x1 - x0, dr = S.plan.doors[0], du = dr ? (ax ? (dr.at ? dr.at[0] : dr.wall === 'left' ? 0 : dr.wall === 'right' ? S.W : dr.x) : dr.at ? dr.at[1] : dr.wall === 'front' ? 0 : dr.wall === 'back' ? S.D : dr.x) : x0, low = Math.abs(du - (ax ? x0 : y0)) <= Math.abs((ax ? x1 : y1) - du);
    // (u: from the wall behind the shooters; v across. Down the range is +y of every piece)
    const P = (u, v) => (ax ? [low ? x0 + u : x1 - u, y0 + v] : [x0 + v, low ? y0 + u : y1 - u]), ang = ax ? (low ? -PI / 2 : PI / 2) : low ? 0 : PI, put = (o, sp, u, v, z, a = ang, more = {}) => S.put(area, sp, ...P(u, v), a, z, Object.assign({ role: o, sure: true }, more));
    const need = 3.1, far = du != null ? Math.abs(du - (ax ? (low ? x0 : x1) : low ? y0 : y1)) + 1.6 : need, line = Math.max(need, Math.min(L * 0.34, far)), past = far > line + 0.1 && dr, tw = Math.min(9.6, T - 0.06), k = Math.max(1, Math.floor((T - 1.0) / 1.17)), bw = Math.min(9.6, k * 1.17), gapLow = past && /^(front|back|left|right)$/.test(dr.wall || '') ? dr.wall === (ax ? 'front' : 'left') : /left/.test(layout), v0 = gapLow ? T - 0.02 - bw : 0.02, tv = T / 2, bd = 0.72; if (L - line < 6.05) return false;
    const trap = put('bullet trap', fixture(S, 'bullet trap', null, { w: tw, d: 1.7 }), L - 0.88, tv, 0, ang + 0); if (!trap) return false; trap.must = true; const st = put('shooting stalls', fixture(S, 'shooting stalls', null, { w: bw, d: bd }), line, v0 + bw / 2, 0); if (!st) return false; st.must = true;
    const from = line + bd / 2 + 0.12, to = L - 1.78, len = to - from; for (let i = 0; i < k; i++) { const v = v0 + (bw * (i + 0.5)) / k, m = put('target lane', fixture(S, 'target lane', null, { w: Math.min(1.2, bw / k - 0.02), d: len }), (from + to) / 2, v, 0.001); if (m) m.must = true; const h = Math.max(1.6, Math.min(3.4, S.H - 1.12)), t = put('hanging target', fixture(S, 'hanging target', null, { h, d: len }), (from + to) / 2, v, S.H - h, ang, { free: true, ceil: true }); if (t) { t.hung = true; t.must = true; } }
    S.keep.push(ax ? [Math.min(P(line - 1.5, 0)[0], P(line, 0)[0]), y0 + 0.05, Math.max(P(line - 1.5, 0)[0], P(line, 0)[0]), y1 - 0.05] : [x0 + 0.05, Math.min(P(0, 0)[1], P(line, 0)[1]) + line - 1.5, x1 - 0.05, Math.max(P(line - 1.5, 0)[1], P(line, 0)[1])]);
    // (behind the line: the range desk, ear and eye protection, benches, a rack)
    if (!surely(S, area, 'ear protection', of5(S, 'ear protection'), [2.1, 1.6, 1.1, 0.92], { fronts: [0.7, 0.55, 0.4] })) return false; holdFirst(S, area, 'ear protection'); kits(S, area, 'range desk', of5(S, 'range desk'), [2.0, 1.62], [0.7, 0.55, 0.45]); kits(S, area, 'ammunition shelves', of5(S, 'ammunition shelves'), [1.6, 1.0], [0.7, 0.55]); kits(S, area, 'station seats', of5(S, 'station seats'), [2.2, 1.65], [0.7, 0.5]); return rest5(S, area, null);
  });
  // cells nobody has been held in for years: things put away in front of them
  const oldCells = antiqueFloor((S, area) => {
    if (!cellBlock(S, area)) return false; const m2 = m2Of(area), l = ['stored boxes', 'sheeted furniture', 'stacked chairs', 'old barrels']; if (!surely(S, area, 'stored boxes', of5(S, 'stored boxes'), [1.8, 1.4, 1.02])) { if (!heaps(S, area, ['stored boxes'], 1, 0.7)) return false; } holdFirst(S, area, 'stored boxes'); kits(S, area, 'old safe', of5(S, 'old safe'), [1.6, 1.12], [0.8, 0.6]); heaps(S, area, l, Math.ceil(m2 / 22), 0.9); pipesOver(S, area); const nx = junkBays(S, l); return rest5(S, area, nx, { deep: 0.9, front: 0.75 }, [upTo(3, single(S, area, () => [fixture(S, 'sheeted furniture', null, { w: 1.5 }), 'sheeted furniture']))]);
  });
  const coldCases = antiqueFloor((S, area) => { if (!evidenceStore(S, area)) return false; const m2 = m2Of(area); kits(S, area, 'old safe', of5(S, 'old safe'), [1.6, 1.12], [0.8, 0.6]); if (m2 > 30) kits(S, area, 'stored boxes', of5(S, 'stored boxes'), [1.6, 1.02], [0.75, 0.6]); return true; });
  const foundThings = antiqueFloor((S, area) => {
    const m2 = m2Of(area), bk = (w) => single(S, area, () => [fixture(S, 'found bicycles', null, { w }), 'found bicycles']); let n = 0; for (const [w, g] of [[2.9, 1.0], [2.2, 0.85], [1.5, 0.7]]) if (!n) n = spread(S, area, bk(w), g, { max: Math.max(1, Math.floor(m2 / 26)) }); if (!n && !surely(S, area, 'found bicycles', of5(S, 'found bicycles'), [2.2, 1.45])) return false; holdFirst(S, area, 'found bicycles'); if (!surely(S, area, 'stored boxes', of5(S, 'stored boxes'), [1.8, 1.4, 1.02])) return false; holdFirst(S, area, 'stored boxes');
    const nx = mixBays(up5(S, 'evidence shelves', 1.02, 2.2), up5(S, 'stored boxes', 1.02, 1.8), up5(S, 'old trunks', 0.92, 1.8)); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.64, front: 0.85, hang: false, what: 'the found things' }); return rest5(S, area, nx, { deep: 0.64, front: 0.7 }, [upTo(4, bk(1.5)), upTo(4, single(S, area, () => [fixture(S, 'stored boxes', null, { w: 1.3 }), 'stored boxes']))]);
  });
  const downStores = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), rk = (w) => backs(S, area, () => fixture(S, 'evidence shelves', null, { w }), 'evidence shelves'); if (!surely(S, area, 'stored boxes', of5(S, 'stored boxes'), [1.8, 1.4, 1.02])) return false; holdFirst(S, area, 'stored boxes'); if (/rows/.test(layout)) for (const [w, g] of [[1.5, 0.95], [1.1, 0.8]]) if (countIn(S, area, 'evidence shelves') < m2 / 12) spread(S, area, rk(w), g, { max: Math.ceil(m2 / 18) }); else heaps(S, area, JUNK, Math.ceil(m2 / 16), 0.85);
    const nx = mixBays(bays((w) => [of5(S, 'evidence shelves')(w), 'evidence shelves'], 1.02, 1.8), junkBays(S), junkBays(S)); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.9, front: 0.85, hang: false, what: 'the things put away' }); if (m2 > 24) pipesOver(S, area); return rest5(S, area, nx, { deep: 0.9, front: 0.7 }, [upTo(3, single(S, area, () => [fixture(S, 'sheeted furniture', null, { w: 1.5 }), 'sheeted furniture']))]);
  });
  const exhibitShop = antiqueFloor((S, area) => {
    const m2 = m2Of(area); if (!surely(S, area, "caretaker's bench", of5(S, "caretaker's bench"), [2.4, 2.0, 1.62])) return false; holdFirst(S, area, "caretaker's bench"); if (m2 > 40) kits(S, area, "caretaker's bench", of5(S, "caretaker's bench"), [2.4, 1.8], [0.85, 0.7]); if (!surely(S, area, 'display figures', of5(S, 'display figures'), [2.0, 1.6, 1.22])) return false; holdFirst(S, area, 'display figures'); kits(S, area, 'old sign', of5(S, 'old sign'), [2.5, 1.9, 1.62], [0.75, 0.6]);
    const cr = single(S, area, () => [fixture(S, 'art crates', null, { w: 1.8 }), 'art crates']); for (const g of [1.1, 0.85]) if (countIn(S, area, 'art crates') < Math.max(1, m2 / 34)) spread(S, area, cr, g, { max: Math.max(1, Math.floor(m2 / 30)) }); if (m2 > 45) heaps(S, area, ['sheeted furniture', 'display figures'], Math.ceil(m2 / 28), 0.95); pipesOver(S, area); const nx = mixBays(up5(S, 'stored boxes', 1.02, 1.8), up5(S, "caretaker's bench", 1.62, 2.3), up5(S, 'display figures', 1.22, 1.9), bays((w) => [of5(S, 'evidence shelves')(w), 'evidence shelves'], 1.02, 1.8)); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.8, front: 0.9, hang: false, what: 'the workshop' }); return rest5(S, area, nx, { deep: 0.8, front: 0.7 }, [upTo(6, cr), upTo(4, single(S, area, () => [fixture(S, 'sheeted furniture', null, { w: 1.4 }), 'sheeted furniture']))]);
  });
  const oldVault = antiqueFloor((S, area) => {
    const m2 = m2Of(area), l = ['old barrels', 'old trunks', 'stored boxes', 'sheeted furniture']; if (!surely(S, area, 'old barrels', of5(S, 'old barrels'), [1.9, 1.6, 1.22]) || !surely(S, area, 'old trunks', of5(S, 'old trunks'), [1.85, 1.4, 0.92])) return false; holdFirst(S, area, 'old barrels'); holdFirst(S, area, 'old trunks'); kits(S, area, 'old safe', of5(S, 'old safe'), [1.6, 1.12], [0.8, 0.6]); if (m2 > 30) for (const v of [0.3, 0.7, 0.4]) if (!hasIn(S, area, 'steel cage')) caged(S, area, null, v);
    heaps(S, area, l, Math.ceil(m2 / 18), 0.9); const nx = junkBays(S, l); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.92, front: 0.85, hang: false, what: 'the old things' }); return rest5(S, area, nx, { deep: 0.92, front: 0.7 }, [upTo(3, single(S, area, () => [fixture(S, 'old barrels', null, { w: 1.3 }), 'old barrels']))]);
  });
  // a school's servers: cabinets in rows down the middle, what cools them and keeps them going round the walls
  const serverRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), rk = (w) => single(S, area, () => [fixture(S, 'server cabinets', null, { w }), 'server cabinets']); for (const [w, g] of [[3.1, 1.15], [2.48, 1.0], [1.86, 0.95], [1.24, 0.85]]) if (countIn(S, area, 'server cabinets') < Math.max(1, m2 / (/two/.test(layout) ? 20 : 30))) spread(S, area, rk(w), g, { max: Math.max(1, Math.floor(m2 / 18)) }); if (!hasIn(S, area, 'server cabinets')) return false; holdFirst(S, area, 'server cabinets');
    for (const [obj, ws] of [['room cooler', [1.4, 0.95]], ['battery cabinet', [0.95, 0.62]], ['patch board', [1.9, 1.3, 0.92]]]) { if (!surely(S, area, obj, of5(S, obj), ws)) return false; holdFirst(S, area, obj); } if (m2 > 40) kits(S, area, 'room cooler', of5(S, 'room cooler'), [1.4, 0.95], [0.9, 0.7]); kits(S, area, 'patch board', of5(S, 'patch board'), [1.6, 0.92], [0.8, 0.65]); pipesOver(S, area, m2 > 26 ? 2 : 1, 'cable tray');
    const nx = mixBays(up5(S, 'patch board', 0.92, 1.8), up5(S, 'battery cabinet', 0.62, 1.0), up5(S, 'stored boxes', 1.02, 1.6)); if (m2 > 34) furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.88, front: 0.9, hang: false, what: 'the servers' }); return rest5(S, area, nx, { deep: 0.88, front: 0.8 }, [upTo(3, rk(1.24))]);
  });
  // a school's maker space: machines and benches round the walls, big tables to build at, a field for the robots
  const makerSpace = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area); for (const [obj, ws] of [['3D printers', [2.7, 2.2, 1.65]], ['laser cutter', [1.6, 1.35]], ['electronics bench', [2.5, 2.0, 1.55]], ['parts bins', [1.9, 1.4, 0.95]]]) { if (!surely(S, area, obj, of5(S, obj), ws)) return false; holdFirst(S, area, obj); } for (let i = 0; i < (m2 > 80 ? 2 : m2 > 45 ? 1 : 0); i++) kits(S, area, '3D printers', of5(S, '3D printers'), [2.7, 2.2, 1.65], [0.9, 0.75]); mounted(S, area, 'classroom whiteboard'); kits(S, area, "caretaker's bench", of5(S, "caretaker's bench"), [2.3, 1.62], [0.85, 0.7]);
    if (m2 > 55 || /robots/.test(layout)) for (const [w, d, g] of [[2.7, 2.5, 1.0], [2.2, 1.9, 0.8]]) if (!hasIn(S, area, 'robot field')) spread(S, area, single(S, area, () => [fixture(S, 'robot field', null, { w, d }), 'robot field']), g, { max: 1 }); const tb = (w) => stoolSet(S, area, () => fixture(S, 'maker table', null, { w, d: 1.05 }), 'maker table', 2, 2), n0 = () => countIn(S, area, 'maker table'); for (const [w, g] of [[2.2, 1.0], [1.9, 0.85], [1.72, 0.7]]) if (n0() < 2 || m2 / n0() > 18) spread(S, area, tb(w), g, { max: Math.max(1, Math.floor(m2 / 13) - n0()) }); if (!n0()) return false; holdFirst(S, area, 'maker table');
    const nx = mixBays(up5(S, 'parts bins', 0.92, 1.9), up5(S, 'electronics bench', 1.55, 2.5), up5(S, "caretaker's bench", 1.62, 2.3), up5(S, '3D printers', 1.55, 2.6)); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.8, front: 0.9, hang: false, what: 'the benches' }); return rest5(S, area, nx, { deep: 0.8, front: 0.75 }, [upTo(4, tb(1.72))]);
  });
  const underHall = antiqueFloor((S, area) => { const m2 = m2Of(area); if (!pipesOver(S, area)) { const w = longer(S, area); if (!w.length) return false; } for (const [obj, ws] of [['sprinkler valves', [1.3]], ['switch cabinets', [1.5, 0.75]], ['stored boxes', [1.6, 1.02]], ...(m2 > 50 ? [['stacked chairs', [1.8, 1.1]], ['stored boxes', [1.8, 1.02]], ['old trunks', [1.6, 0.92]]] : [])]) kits(S, area, obj, of5(S, obj), ws, [1.35, 1.2]); return rest5(S, area, null); });
  // ---- a fire station (js/furnish-firehouse.js) ------------------------------------------------------------------
  Object.assign(HANGS, { 'fire badge': [1.1, 0.95, 0.82], 'crew notices': [2.2, 1.7, 1.25], 'alarm board': [2.5, 2.0, 1.6, 1.42], 'ladders on hooks': [4.5, 3.6, 2.85] }); Object.assign(EYE, { 'fire badge': 2.05, 'ladders on hooks': 1.45 });
  // (a room the police have too, done the same way, what hangs in it the fire service's own)
  const FIREWALL = { 'wanted board': 'crew notices', 'station badge': 'fire badge', 'beat map': 'alarm board' }, asFire = (fn) => (S, area) => { const was = S.alias; S.alias = FIREWALL; try { return fn(S, area); } finally { S.alias = was; } };
  const onWallsF = (S, area, next, deep, front, what, n = 9) => furnitureWalls(S, area, longer(S, area).slice(0, n), { next, deep, front, hang: false, what }), inRows = (S, area, obj, ws, per, gap = 0.95) => { for (const [w, g] of ws.map((w, i) => [w, i ? gap - 0.12 : gap])) spread(S, area, backs(S, area, () => of5(S, obj)(w), obj), g, { max: Math.max(1, Math.floor(m2Of(area) / per)) }); };
  // a lane in from each big door to the back wall, the hose for its exhaust beside it; nothing ever stands in a lane
  const engineBays = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, SIDE = { front: 'n', back: 's', left: 'w', right: 'e' }, big = S.plan.doors.filter((d) => d.w > 2.4 && SIDE[d.wall]), s = big.length ? SIDE[big[0].wall] : x1 - x0 >= y1 - y0 ? 'n' : 'w', ax = s === 'n' || s === 's', lo = ax ? x0 : y0, hi = ax ? x1 : y1, deep = ax ? y1 - y0 : x1 - x0, ang = { n: 0, s: PI, w: -PI / 2, e: PI / 2 }[s], many = Math.max(1, Math.min(5, Math.floor((hi - lo - 0.6) / 5.2))), at = big.length ? big.filter((d) => SIDE[d.wall] === s).map((d) => d.x) : Array.from({ length: many }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / many), sg = s === 'n' || s === 'w' ? 1 : -1, base = ax ? (s === 'n' ? y0 : y1) : s === 'w' ? x0 : x1, xy = (u, v) => (ax ? [u, base + sg * v] : [base + sg * v, u]); let n = 0;
    for (const u of at) {
      const L = Math.min(14.4, deep - 1.7), w = Math.min(4.5, 2 * Math.min(u - lo, hi - u) - 0.5); if (L < 6 || w < 3.6) continue; const p = S.put(area, fixture(S, 'engine lane', null, { w, d: L }), ...xy(u, 0.3 + L / 2), ang, 0.001, { role: 'engine lane', sure: true }); if (!p) continue; p.must = true; n++;
      const h = Math.max(2.6, Math.min(7.6, S.H - 0.22)), e = u + w / 2 - 0.42, q = S.put(area, fixture(S, 'exhaust hose', null, { h, d: Math.min(5.4, L - 1) }), ...xy(e, 0.5 + L - Math.min(5.4, L - 1) / 2), ang, S.H - h, { role: 'exhaust hose', free: true, ceil: true, in: area.rect }); if (q) { q.hung = true; q.must = true; }
      const [ax0, ay0] = xy(u - w / 2 + 0.25, 0), [bx, by] = xy(u + w / 2 - 0.25, L + 0.3); S.keep.push([Math.min(ax0, bx), Math.min(ay0, by), Math.max(ax0, bx), Math.max(ay0, by)]);
    }
    if (!n || !hasIn(S, area, 'exhaust hose')) return false; if (!surely(S, area, 'hose and cord reels', of5(S, 'hose and cord reels'), [2.05, 1.55])) return false; holdFirst(S, area, 'hose and cord reels');
    const m2 = m2Of(area); mounted(S, area, 'ladders on hooks'); kits(S, area, 'washdown hose', of5(S, 'washdown hose'), [0], [0.7, 0.5]); for (let i = 0; i < 1 + Math.floor(m2 / 120); i++) kits(S, area, 'tool board', of5(S, 'tool board'), [3.1, 2.3, 1.65], [0.8, 0.6]); kits(S, area, 'air packs', of5(S, 'air packs'), [2.1, 1.6, 1.12], [0.8, 0.6]); if (/work wall/.test(layout) || m2 > 200) { kits(S, area, 'hose rack', of5(S, 'hose rack'), [2.2, 1.6, 1.12], [0.8, 0.6]); kits(S, area, 'hose and cord reels', of5(S, 'hose and cord reels'), [2.05, 1.55], [0.8, 0.6]); }
    mounted(S, area, 'fire badge', { clear: false, eye: S.H > 5 ? 3.6 : 2.4 }); const jambs = big.length ? big.filter((d) => SIDE[d.wall] === s).flatMap((d) => [d.x - d.w / 2 - 0.32, d.x + d.w / 2 + 0.32]) : []; for (const u of jambs) if (u > lo + 0.2 && u < hi - 0.2) S.attempt(() => S.put(area, fixture(S, 'yellow posts'), ...xy(u, 0.35), 0, 0, { role: 'yellow posts' }) && passable(S));
    walls4(S, area, ['crew notices', 'ladders on hooks'], 2); return rest5(S, area, mixBays(up5(S, 'tool board', 1.65, 2.6), up5(S, 'hose rack', 1.12, 2.0), up5(S, 'nozzle shelves', 0.97, 1.8)), { deep: 0.6, front: 0.7 });
  });
  const gearRoomF = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), nx = up5(S, 'turnout racks', 1.26, 3.1), [x0, y0, x1, y1] = area.rect, short = Math.min(x1 - x0, y1 - y0); if (/rows/.test(layout) && short > 4.6) inRows(S, area, 'turnout racks', [2.5, 1.9], 22, 1.05); onWallsF(S, area, nx, 0.64, 0.95, 'the gear'); if (!hasIn(S, area, 'turnout racks') && !surely(S, area, 'turnout racks', of5(S, 'turnout racks'), [2.5, 1.9, 1.26])) return false; holdFirst(S, area, 'turnout racks');
    kits(S, area, 'gear dryer', of5(S, 'gear dryer'), [1.5, 1.12], [0.75, 0.6]); spread(S, area, single(S, area, () => [fixture(S, 'club locker bench', null, { w: 1.5 }), 'club locker bench']), 0.7, { max: Math.max(1, Math.floor(m2 / 18)) }); walls4(S, area, ['crew notices'], 1); return rest5(S, area, nx, { deep: 0.64, front: 0.75 });
  });
  const washDown = antiqueFloor((S, area, layout) => {
    const l = [['wash-down sinks', [2.35, 1.95, 1.52]], ['gear washers', [2.15, 1.05]], ['gear dryer', [1.65, 1.12]]]; if (/washers/.test(layout)) l.push(l.shift()); for (const [obj, ws] of l) { if (!surely(S, area, obj, of5(S, obj), ws)) return false; holdFirst(S, area, obj); } for (const [obj, ws] of [['station eyewash', [0]], ['washdown hose', [0]], ['duty gear shelves', [1.7, 1.25]]]) kits(S, area, obj, of5(S, obj), ws, [0.7, 0.55]); walls4(S, area, ['crew notices'], 1); return rest5(S, area, up5(S, 'duty gear shelves', 1.22, 1.8), { deep: 0.58, front: 0.7 }, [upTo(2, single(S, area, () => [fixture(S, 'club locker bench', null, { w: 1.4 }), 'club locker bench']))]);
  });
  const airRoom = antiqueFloor((S, area, layout) => {
    for (const [obj, ws] of [['air filling station', [1.65, 1.22]], ['air bottle rack', [2.05, 1.5, 0.97]], ['air packs', [2.1, 1.6, 1.12]]]) { if (!surely(S, area, obj, of5(S, obj), ws)) return false; holdFirst(S, area, obj); } if (/rows/.test(layout) && m2Of(area) > 26) inRows(S, area, 'air bottle rack', [1.7, 1.1], 18, 0.9); const nx = mixBays(up5(S, 'air bottle rack', 0.97, 2.0), up5(S, 'air packs', 1.12, 2.1)); onWallsF(S, area, nx, 0.67, 0.85, 'the bottles', 3); walls4(S, area, ['crew notices'], 1); return rest5(S, area, nx, { deep: 0.67, front: 0.75 });
  });
  const watchDesk = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), hung = mounted(S, area, 'alarm board', { must: true, clear: false }); if (!hung) return false; const mk = (w) => one5(S, area, 'dispatch console', { w }), g = hung.wallAt; let ok = false; if (/facing/.test(layout)) for (const w of [2.3, 1.95]) for (const v0 of [1.2, 0.85]) if (!ok) ok = ranks(S, area, g, mk(w), { v0, end: 0.3, max: 1 }) > 0; for (const [w, gp] of [[2.3, 0.85], [1.95, 0.75], [1.95, 0.55]]) if (!ok) ok = spread(S, area, mk(w), gp, { max: 1 }) > 0; if (!ok) return false; holdFirst(S, area, 'dispatch console');
    if (!surely(S, area, 'radio chargers', of5(S, 'radio chargers'), [1.6, 1.2, 0.92])) return false; holdFirst(S, area, 'radio chargers'); kits(S, area, 'radio racks', of5(S, 'radio racks'), [1.25, 0.65], [0.7, 0.55]); walls4(S, area, ['crew notices', 'camera wall'], 1 + Math.floor(m2 / 30)); onWallsF(S, area, up5(S, 'case file shelves', 0.95, 1.6), 0.5, 0.75, 'the files', 2); greenBy(S, area); return rest5(S, area, up5(S, 'case file shelves', 0.95, 1.6), null, [upTo(1, mk(1.95))]);
  });
  const crewWash = antiqueFloor((S, area, layout) => {
    const W = longer(S, area), l = /end/.test(layout) ? W.slice().reverse() : W; let p = null; for (const f of [0.85, 0.7, 0.55]) p = p || kit(S, area, l, 'crew laundry', [2.8, 2.1, 1.42].map(of5(S, 'crew laundry')), { front: f }); if (!p && !surely(S, area, 'crew laundry', of5(S, 'crew laundry'), [2.1, 1.42])) return false; holdFirst(S, area, 'crew laundry'); kits(S, area, 'hand sink', () => S.make('hand sink', null), [0], [0.7, 0.5]); if (m2Of(area) > 20) kits(S, area, 'crew laundry', of5(S, 'crew laundry'), [2.1, 1.42], [0.8]); kits(S, area, 'towel stand', (w) => fixture(S, 'towel stand', null, { w }), [0.85, 0.65], [0.6, 0.45]); walls4(S, area, ['crew notices'], 1); return rest5(S, area, up5(S, 'duty gear shelves', 1.22, 1.9), { deep: 0.58, front: 0.65 }, [upTo(1, single(S, area, () => [fixture(S, 'club locker bench', null, { w: 1.4 }), 'club locker bench']))]);
  });
  const fireLobby = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), seat = (l) => kits(S, area, 'station seats', of5(S, 'station seats'), l, [0.9, 0.7, 0.55]); if (!star(S, area, 'old fire bell', [0], /by the wall/.test(layout))) return false; mounted(S, area, 'fire badge', { keep: true }); if (!seat([2.7, 2.2, 1.65]) && !surely(S, area, 'station seats', of5(S, 'station seats'), [2.2, 1.65])) return false; holdFirst(S, area, 'station seats');
    mounted(S, area, 'wall of honor'); kits(S, area, 'leather buckets', of5(S, 'leather buckets'), [1.9, 1.4, 1.02], [0.8, 0.6]); placed(S, area, one5(S, area, 'station flags'), [0.15, 0.05], corner(area), 8); for (let i = 0; i < m2 / 26; i++) seat([2.7, 1.65]); greenBy(S, area); if (m2 > 30) greenBy(S, area); walls4(S, area, ['crew notices', 'wall of honor'], 1 + Math.floor(m2 / 30)); if (m2 > 60) spread(S, area, backs(S, area, () => of5(S, 'station seats')(2.2), 'station seats'), 1.2, { max: Math.floor(m2 / 45) }); return rest5(S, area, up5(S, 'station seats', 1.62, 2.7), { deep: 0.68, front: 0.8 }, [upTo(4, backs(S, area, () => of5(S, 'station seats')(1.65), 'station seats'))]);
  });
  const trainingRoom = briefed(['camera wall', 'fire badge', 'crew notices'], (S, area, m2) => { mounted(S, area, 'fire badge'); placed(S, area, one5(S, area, 'station flags'), [0.12, 0.04], corner(area), 8); if (m2 > 40) kit(S, area, longer(S, area), 'kitchenette', sizes(S, 'kitchenette', null, null, [2.4, 1.8]), {}); walls4(S, area, ['crew notices', 'wall of honor'], 1 + Math.floor(m2 / 40)); greenBy(S, area); rest5(S, area, up5(S, 'station seats', 1.62, 2.7), { deep: 0.68, front: 0.75 }); });
  // the pole in the very middle of its room, so that the hole in the floor above is over the mat
  const poleRoom = (obj) => antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, h = obj === 'fire pole' ? Math.min(5.3, S.H - 0.02) : Math.min(3.95, S.H - 0.02), p = S.put(area, fixture(S, obj, null, { h }), (x0 + x1) / 2, (y0 + y1) / 2, { n: 0, s: PI, w: -PI / 2, e: PI / 2 }[wayIn(S, area)] || 0, 0, { role: obj, sure: true }); if (!p || !passable(S)) return false; stays(p); walls4(S, area, ['crew notices', 'fire badge'], 1 + Math.floor(m2Of(area) / 16)); if (/shelves/.test(layout) || m2Of(area) > 14) kits(S, area, 'duty gear shelves', of5(S, 'duty gear shelves'), [1.7, 1.24], [0.6, 0.45]); else kits(S, area, 'station seats', of5(S, 'station seats'), [1.65], [0.6, 0.45]); return rest5(S, area, up5(S, 'duty gear shelves', 1.22, 1.7), { deep: 0.58, front: 0.6 });
  });
  const wayIn = (S, area) => { const d = S.plan.doors.find((q) => q.wall !== 'inner'); return d ? { front: 'n', back: 's', left: 'w', right: 'e' }[d.wall] : 'n'; };
  const hoseRoom = antiqueFloor((S, area, layout) => {
    const nx = mixBays(up5(S, 'hose rack', 1.12, 2.4), up5(S, 'hose rack', 1.12, 2.0), up5(S, 'nozzle shelves', 0.97, 1.8)); for (const [obj, ws] of [['hose rack', [2.5, 1.8, 1.12]], ['nozzle shelves', [1.8, 1.3, 0.97]]]) { if (!surely(S, area, obj, of5(S, obj), ws)) return false; holdFirst(S, area, obj); } if (/rows/.test(layout) || m2Of(area) > 34) inRows(S, area, 'hose rack', [2.4, 1.7, 1.12], 16); onWallsF(S, area, nx, 0.6, 0.85, 'the hose'); walls4(S, area, ['crew notices'], 1); return rest5(S, area, nx, { deep: 0.6, front: 0.75 }, [upTo(2, backs(S, area, () => of5(S, 'hose rack')(1.12), 'hose rack'))]);
  });
  const firstAid = antiqueFloor((S, area, layout) => {
    const mk = () => [of5(S, 'ambulance cot')(0), 'ambulance cot']; let p = null; for (const g of [0.6, 0.45]) p = p || kits(S, area, 'ambulance cot', of5(S, 'ambulance cot'), [0], g) || placed(S, area, single(S, area, mk), [g, 0.3], byWall(area), 12); if (!p) return false; holdFirst(S, area, 'ambulance cot'); if (!surely(S, area, 'medical shelves', of5(S, 'medical shelves'), [1.8, 1.3, 1.02])) return false; holdFirst(S, area, 'medical shelves'); if (!hasIn(S, area, 'hand sink') && !kits(S, area, 'hand sink', () => S.make('hand sink', null), [0], [0.7, 0.55, 0.4], true)) return false; if (!/corner/.test(layout) || m2Of(area) > 16) kits(S, area, 'station seats', of5(S, 'station seats'), [1.65], [0.7, 0.5]); walls4(S, area, ['crew notices'], 1); return rest5(S, area, up5(S, 'medical shelves', 1.02, 1.7), { deep: 0.55, front: 0.7 });
  });
  const medicalStores = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), nx = up5(S, 'medical shelves', 1.02, 2.1); if (m2 > 16) { kits(S, area, 'ambulance cot', of5(S, 'ambulance cot'), [0], [0.6, 0.45]); kits(S, area, 'evidence refrigerator', of5(S, 'evidence refrigerator'), [0], [0.75, 0.6]); } if (/rows/.test(layout) || m2 > 34) inRows(S, area, 'medical shelves', [2.0, 1.4], 14, 0.9); onWallsF(S, area, nx, 0.55, 0.85, 'the supplies'); if (!hasIn(S, area, 'medical shelves') && !surely(S, area, 'medical shelves', of5(S, 'medical shelves'), [2.0, 1.4, 1.02])) return false; holdFirst(S, area, 'medical shelves'); walls4(S, area, ['crew notices'], 1); return rest5(S, area, nx, { deep: 0.55, front: 0.7 });
  });
  const toolShop = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area); for (const [obj, ws] of [["caretaker's bench", [2.3, 1.62]], ['tool board', [3.1, 2.3, 1.65]], ['nozzle shelves', [1.9, 1.4, 0.97]]]) { if (!surely(S, area, obj, of5(S, obj), ws)) return false; holdFirst(S, area, obj); } for (let i = 0; i < m2 / 30; i++) kits(S, area, "caretaker's bench", of5(S, "caretaker's bench"), [2.3, 1.62], [0.9, 0.7]); kits(S, area, 'hose and cord reels', of5(S, 'hose and cord reels'), [2.05, 1.55], [0.75, 0.6]); mounted(S, area, 'ladders on hooks'); if (/middle/.test(layout) || m2 > 44) inRows(S, area, 'nozzle shelves', [1.9, 1.3], 24); const nx = mixBays(up5(S, 'tool board', 1.65, 2.6), up5(S, 'hose rack', 1.12, 2.0), up5(S, 'nozzle shelves', 0.97, 1.8)); walls4(S, area, ['crew notices'], 1); return rest5(S, area, nx, { deep: 0.6, front: 0.75 }, [upTo(2, backs(S, area, () => of5(S, 'nozzle shelves')(1.0), 'nozzle shelves'))]);
  });
  const dayRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), ch = one5(S, area, 'recliner'), want = Math.max(3, Math.min(12, Math.floor(m2 / 6.5))); for (const g of frontWalls(S, area, 2.1)) for (const w of [2.4, 1.95]) { const ok = S.attempt(() => { const [lo, hi] = spanOf(area, g), sp = of5(S, 'crew TV')(w), D = S.deep(sp); let p = null; for (const du of [0, 0.5, -0.5, 1.0, -1.0]) p = p || S.attempt(() => { const q = S.onWall(area, g, (lo + hi) / 2 + du, sp, { role: 'crew TV', off: 0.004 }); return q && passable(S) && q; }); if (!p) return false; stays(p); void D; const one = /one row/.test(layout) && hi - lo > 6; const n = ranks(S, area, g, ch, { v0: 2.3, gu: 0.16, gv: 0.62, end: 0.35, side: 0.75, max: one ? Math.floor((hi - lo - 1.4) / 1.15) : want }); return n >= 2; });
      if (ok) { holdFirst(S, area, 'recliner', 2); const nx = lowCases(S, true); furnitureWalls(S, area, longer(S, area).slice(0, 2), { next: nx, deep: 0.4, front: 0.7, hang: false, what: 'the books' }); walls4(S, area, ['wall of honor', 'fire badge', 'crew notices'], 1 + Math.floor(m2 / 30)); greenBy(S, area); if (m2 > 45) greenBy(S, area); return rest5(S, area, nx, { deep: 0.4 }, [upTo(2, one5(S, area, 'mess table', { w: 2.45 }))]); } }
    return false;
  });
  const fireKitchen = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), W = longer(S, area), first = W[0], round = W.filter((g) => ({ n: 'we', s: 'we', w: 'ns', e: 'ns' }[first.side] || '').includes(g.side)), mine = /corner/.test(layout) ? [first, ...round] : W, big = m2 > 70, put = (obj, l) => { for (const f of [1.0, 0.8, 0.65]) { const p = kit(S, area, mine, obj, l.map(of5(S, obj)), { front: f }); if (p) return p; } return surely(S, area, obj, of5(S, obj), l); };
    for (const [obj, l] of [['crew kitchen counter', big ? [3.5, 2.7, 2.1, 1.62] : [2.7, 2.1, 1.62]], ['firehouse range', [1.85, 1.52]], ['crew refrigerators', big ? [2.6, 1.75] : [1.75]]]) { if (!put(obj, l)) return false; holdFirst(S, area, obj); } let p = null; for (const w of [4.5, 3.8, 3.1, 2.45]) for (const g of [0.9, 0.75, 0.6]) p = p || midst(S, area, one5(S, area, 'mess table', { w }), g); if (!p) return false; stays(p); if (big) kits(S, area, 'crew kitchen counter', of5(S, 'crew kitchen counter'), [2.7, 1.8], [0.9]); kits(S, area, 'hand sink', () => S.make('hand sink', null), [0], [0.7, 0.55]); walls4(S, area, ['crew notices', 'fire badge'], 1 + Math.floor(m2 / 40)); greenBy(S, area); return rest5(S, area, up5(S, 'crew kitchen counter', 1.62, 2.8), { deep: 0.72, front: 0.85 }, [upTo(1, one5(S, area, 'mess table', { w: 2.45 }))]);
  });
  // a bed with its head to the wall, the lamp by it, a locker
  const bunkRoom = antiqueFloor((S, area, layout) => {
    const bed = of5(S, 'crew bunk')(0), lamp = of5(S, 'bunk lamp')(0), bw = S.wide(bed), bd = S.deep(bed), lw = S.wide(lamp), ld = S.deep(lamp); let ok = false; const door = S.plan.doors[0], dw = door ? { front: 'n', back: 's', left: 'w', right: 'e' }[door.wall] : null, W = S.shuffle(longer(S, area)).sort((p, q) => (p.side === dw) - (q.side === dw));
    for (const g of W) { const ends = /corner/.test(layout) ? [g.a + bw / 2 + 0.05, g.b - bw / 2 - 0.05, (g.a + g.b) / 2] : [(g.a + g.b) / 2, g.a + bw / 2 + 0.05, g.b - bw / 2 - 0.05]; for (const u of ends) for (const e of S.shuffle([-1, 1])) if (!ok) ok = !!S.attempt(() => { const group = `bed ${area.id}`, p = S.onWall(area, g, u, bed, { role: 'crew bunk', off: 0.01, group }); if (!p) return false; p.must = true; const q = S.onWall(area, g, u + e * (bw / 2 + lw / 2 + 0.05), lamp, { role: 'bunk lamp', off: 0.01, group }); if (!q) return false; q.must = true; return passable(S); }); } void bd; void ld; if (!ok) return false;
    for (const f of [0.8, 0.6, 0.45]) if (!hasIn(S, area, 'duty lockers')) kits(S, area, 'duty lockers', of5(S, 'duty lockers'), [1.24, 0.66], f); const nx = lowCases(S, true); kits(S, area, 'library shelves', (w) => (nx(0, w) || [null])[0], [1.2, 0.9], [0.55, 0.4]); if (m2Of(area) > 15) walls4(S, area, ['crew notices'], 1); return rest5(S, area, up5(S, 'duty lockers', 0.64, 1.3), { deep: 0.95, front: 0.6 });
  });
  const hoseTower = antiqueFloor((S, area, layout) => {
    const h = Math.min(10.8, S.H - 0.15), mk = (w) => S.size(fixture(S, 'drying hoses', null, { w }), { h }), W = longer(S, area); let n = 0; if (/middle/.test(layout)) for (const w of [2.8, 2.2, 1.65]) if (!n) n = spread(S, area, backs(S, area, () => mk(w), 'drying hoses'), 0.8, { max: 1 }); if (!n || m2Of(area) > 30) for (const w of [3.4, 2.8, 2.2, 1.65]) for (const f of [0.8, 0.6]) if (countIn(S, area, 'drying hoses') < 2 + 2 * !!n) { if (kit(S, area, W, 'drying hoses', [mk(w)], { front: f })) n++; } if (!n) return false; holdFirst(S, area, 'drying hoses'); kits(S, area, 'hose rack', of5(S, 'hose rack'), [1.6, 1.12], [0.7, 0.55]); kits(S, area, 'washdown hose', of5(S, 'washdown hose'), [0], [0.6, 0.45]); return rest5(S, area, up5(S, 'hose rack', 1.12, 1.8), { deep: 0.6, front: 0.65 });
  });
  const oldCompany = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area); if (!star(S, area, 'hand pumper', [0], /by the wall/.test(layout), { gaps: [1.2, 0.9, 0.7] }) || !star(S, area, 'old fire bell', [0], true)) return false; if (!surely(S, area, 'leather buckets', of5(S, 'leather buckets'), [1.9, 1.4, 1.02])) return false; holdFirst(S, area, 'leather buckets'); mounted(S, area, 'wall of honor'); if (m2 > 90) kits(S, area, 'leather buckets', of5(S, 'leather buckets'), [1.9, 1.4], [0.8]); kits(S, area, 'old sign', of5(S, 'old sign'), [2.0, 1.5], [0.7, 0.5]);
    pipesOver(S, area); const l = ['old trunks', 'old barrels', 'stored boxes', 'sheeted furniture']; onWallsF(S, area, junkBays(S, l), 1.0, 0.85, 'what is stored', 2); if (m2 > 60) for (const g of [1.15, 0.9]) heaps(S, area, ['sheeted furniture', 'old trunks', 'stored boxes'], Math.floor(m2 / 22), g); walls4(S, area, ['wall of honor', 'crew notices'], 1); return rest5(S, area, junkBays(S, l), { deep: 1.0, front: 0.75 }, [upTo(5, single(S, area, () => [fixture(S, 'sheeted furniture', null, { w: 1.6 }), 'sheeted furniture'])), upTo(5, single(S, area, () => [fixture(S, 'old barrels', null, { w: 1.3 }), 'old barrels']))]);
  });
  const hoseWash = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), ws = [5.8, 4.8, 3.8, 3.2, 2.65]; let p = null; if (/middle/.test(layout)) for (const w of ws) p = p || midst(S, area, one5(S, area, 'hose washer', { w }), 0.85); if (!p && !surely(S, area, 'hose washer', of5(S, 'hose washer'), ws)) return false; holdFirst(S, area, 'hose washer'); if (!surely(S, area, 'hose rack', of5(S, 'hose rack'), [2.4, 1.7, 1.12])) return false; holdFirst(S, area, 'hose rack'); for (const [obj, l] of [['wash-down sinks', [2.35, 1.52]], ['washdown hose', [0]], ['sump pit', [0.9]]]) kits(S, area, obj, of5(S, obj), l, [0.75, 0.55]); pipesOver(S, area); if (m2 > 50) inRows(S, area, 'hose rack', [2.0, 1.4], 26); return rest5(S, area, mixBays(up5(S, 'hose rack', 1.12, 2.2), up5(S, 'nozzle shelves', 0.97, 1.6)), { deep: 0.6, front: 0.75 });
  });
  const mazeFloor = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), [x0, y0, x1, y1] = area.rect, short = Math.min(x1 - x0, y1 - y0); let p = null; for (const w of [7.1, 5.9, 4.8, 3.6, 2.45]) for (const d of [4.7, 3.6, 2.6, 2.25]) if (!p && d < short - 1.3) for (const g of /by the wall/.test(layout) ? [0.7] : [0.9, 0.7]) p = p || midst(S, area, one5(S, area, 'search maze', { w, d }), g); if (!p) return false; stays(p); const dm = one5(S, area, 'rescue dummies'); if (!placed(S, area, dm, [0.5, 0.3], byWall(area), 14)) return false; holdFirst(S, area, 'rescue dummies'); placed(S, area, one5(S, area, 'practice door'), [0.8, 0.6], byWall(area), 14); kits(S, area, 'air packs', of5(S, 'air packs'), [2.1, 1.6, 1.12], [0.75, 0.6]); if (m2 > 70) placed(S, area, dm, [0.5], byWall(area), 14); mounted(S, area, 'ladders on hooks'); walls4(S, area, ['crew notices'], 1 + Math.floor(m2 / 60)); pipesOver(S, area); return rest5(S, area, mixBays(up5(S, 'duty gear shelves', 1.22, 1.9), up5(S, 'air packs', 1.12, 2.1)), { deep: 0.58, front: 0.8 }, [upTo(1, one5(S, area, 'search maze', { w: 2.45, d: 2.25 })), upTo(2, dm)]);
  });
  const FIREHOUSES = { 'engine bays': engineBays, 'turnout racks room': gearRoomF, 'gear washing': washDown, 'air bottles': airRoom, 'watch desk': watchDesk, 'crew washing': crewWash, 'firehouse lobby': fireLobby, 'training seats': trainingRoom, 'pole foot': poleRoom('fire pole'), 'pole head': poleRoom('pole opening'), 'hose racks': hoseRoom, 'first aid room': firstAid, 'medical stores': medicalStores, 'fire tool shop': toolShop, 'day room seats': dayRoom, 'firehouse kitchen': fireKitchen, bunk: bunkRoom, 'hose drying': hoseTower, 'old engine company': oldCompany, 'hose washing': hoseWash, 'maze floor': mazeFloor, "fire chief's desk": asFire(chiefRoom), "officers' desks": asFire(sergeants), 'crew gym': asFire(dutyGym), 'crew lockers': asFire(dutyBays), 'crew hall': asFire(stationHall) };
  // ---- rest areas and truck stops (js/furnish-rest.js) ----------------------------------------------------
  // (rows of stalls: as many as its floor asks for, on one wall or two; women's toilets as many as the men's toilets
  // and urinals together and up to half as many again: Caltrans, Highway Design Manual, chapter 910)
  const STALL = 1.02, stallsIn = (p) => Math.max(1, Math.round((S0w(p) - 0.02) / STALL)), S0w = (p) => Math.max(p.rect[2] - p.rect[0], p.rect[3] - p.rect[1]);
  const toiletRows = (S, area, obj, want, per, most, fronts, W) => { let n = 0; const got = []; for (const f of fronts) for (let i = 0; i < 6 && n < want; i++) { let p = null; for (let k = Math.min(most, want - n); k >= 1 && !p; k--) if (n + k >= Math.min(2, want) || got.length) p = kit(S, area, W || longer(S, area), obj, [of5(S, obj)(k * per + 0.03)], { front: f }); if (!p) break; const k = Math.max(1, Math.round((S.wide(p.spec) - 0.03) / per)); got.push(p); n += k; } return n; };
  const publicToilets = (men) => antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), W = longer(S, area), one = /one side/.test(layout), lane = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]), want = Math.max(2, Math.min(16, Math.round(m2 / (men ? 9 : 5.6)))), ur = Math.max(1, Math.min(9, Math.round(m2 / 10))), wash = Math.max(1, Math.min(8, Math.round(m2 / 9)));
    const go = (stall, urinal, basins, f) => S.attempt(() => {
      const first = toiletRows(S, area, 'toilet stalls', stall, STALL, 7, f, one ? W.slice(0, 1).concat(W.slice(1)) : W); if (first < Math.min(2, stall)) return false; holdFirst(S, area, 'toilet stalls', 9);
      if (men) { if (!toiletRows(S, area, 'urinals', urinal, 0.76, 6, [0.85, 0.7, 0.6])) return false; holdFirst(S, area, 'urinals', 9); }
      // (a wide one: basins back to back down its middle, a mirror between)
      if (lane > 5.4) for (const w of [3.4, 2.6, 1.75]) for (const g of [1.15, 1.0]) if (!hasIn(S, area, 'basin counter')) { const p = midst(S, area, backs(S, area, () => of5(S, 'basin counter')(w), 'basin counter'), g); if (p) stays(p); }
      if (!hasIn(S, area, 'basin counter') && !toiletRows(S, area, 'basin counter', basins, 0.8, 5, [0.9, 0.75, 0.6]) && !kits(S, area, 'basin counter', of5(S, 'basin counter'), [0.95], [0.7, 0.55])) return false; holdFirst(S, area, 'basin counter', 9);
      if (!kits(S, area, 'changing table', of5(S, 'changing table'), [0.9], [0.65, 0.5, 0.4])) return false; holdFirst(S, area, 'changing table');
      kits(S, area, 'hand dryer', of5(S, 'hand dryer'), [1.3, 0.95, 0.62], [0.6, 0.45, 0.35]); return passable(S);
    });
    let ok = false; for (const t of [1, 0.8, 0.6, 0.45, 0.3]) if (!ok) ok = go(Math.max(2, Math.round(want * t)), Math.max(1, Math.round(ur * t)), Math.max(1, Math.round(wash * t)), t > 0.5 ? [1.1, 0.95] : [0.95, 0.8]); if (!ok) return false;
    // (what is left of the walls: more basins, dryers and bins)
    // (none of it across the way to the changing table)
    const more = (...q) => S.attempt(() => { kits(S, area, ...q); return passable(S); });
    if (m2 > 40) for (let i = 0; i < 2; i++) more('hand dryer', of5(S, 'hand dryer'), [1.3, 0.95, 0.62], [0.6, 0.45]); if (m2 > 60) for (const w of [2.6, 1.8, 0.95]) if (more('basin counter', of5(S, 'basin counter'), [w], [0.85, 0.7])) break;
    (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, [upTo(3, backs(S, area, () => of5(S, 'basin counter')(1.75), 'basin counter'))]); return true;
  });
  const familyToilet = antiqueFloor((S, area, layout) => {
    const W = longer(S, area), way = wayIn(S, area), far = W.slice().sort((p, q) => (q.side === acrossS[way]) - (p.side === acrossS[way])), side = W.filter((g) => g.side !== way && g.side !== acrossS[way]).concat(far), L = /back/.test(layout) ? far : side;
    for (const f of [0.75, 0.6, 0.5]) { const ok = S.attempt(() => { const t = kit(S, area, L, 'toilet', S.make('toilet', null), { must: true, front: f, off: 0, step: 0.05 }); if (!t) return false; const b = kits(S, area, 'basin counter', of5(S, 'basin counter'), m2Of(area) > 14 ? [1.75, 0.95] : [0.95], [0.75, 0.6, 0.5], true); if (!b) return false; return !!kits(S, area, 'changing table', of5(S, 'changing table'), [0.9], [0.7, 0.55, 0.4], true) && passable(S) && t; });
      if (ok) { const gb = S.L.roll('restroom', R.OBJECTS.toilet.from.us.styles[0], { kind: ['grabbars'] }, { w: 0.9 }); if (ok.wallAt) S.stand(area, S.walls(area).filter((g) => g.side !== ok.wallAt.side), gb, { role: 'grab bar', off: 0, from: (p) => Math.hypot(p[0] - (ok.rect[0] + ok.rect[2]) / 2, p[1] - (ok.rect[1] + ok.rect[3]) / 2) }); kits(S, area, 'hand dryer', of5(S, 'hand dryer'), [0.95, 0.62], [0.5, 0.35]); if (m2Of(area) > 12) kits(S, area, 'club locker bench', (w) => fixture(S, 'club locker bench', null, { w }), [1.2, 0.95], 0.5); bare(S, area); return true; } }
    return false;
  });
  // machines side by side: snacks and drinks in turn, one that gives change
  const vendBays = (S) => { let n = 0; const seq = ['snack machine', 'drink machine', 'drink machine', 'snack machine', 'change machine', 'drink machine']; return (i, room) => { const o = seq[n % seq.length], sp = o === 'change machine' ? S.make(o, null) : S.make(o, null, { kind: [o === 'drink machine' ? (n % 5 === 2 ? 'coffee' : 'drinks') : 'snacks'], lit: ['yes'], bin: ['no'] }); if (S.wide(sp) + 0.03 > room) return null; n++; return [sp, o]; }; };
  const vendingHall = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), W = longer(S, area), next = vendBays(S), most = Math.max(3, Math.min(14, Math.round(m2 / 4.2))), cap = (i, room) => (countIn(S, area, 'snack machine') + countIn(S, area, 'drink machine') >= most ? null : next(i, room)), l = /corner/.test(layout) ? W : [W[0], ...W.filter((g) => g.side === acrossS[W[0].side]), ...W.filter((g) => g.side !== W[0].side && g.side !== acrossS[W[0].side])];
    for (const g of l) for (const f of [1.0, 0.85]) if (countIn(S, area, 'snack machine') + countIn(S, area, 'drink machine') < most) furnitureWalls(S, area, [g], { next: cap, deep: 0.92, front: f, hang: false, what: 'the machines' });
    for (const o of ['snack machine', 'drink machine']) { if (!hasIn(S, area, o) && !kits(S, area, o, () => S.make(o, null), [0], [0.9, 0.75, 0.6], true)) return false; holdFirst(S, area, o); }
    if (m2 > 24) { kits(S, area, 'litter bins', of5(S, 'litter bins'), [0], [0.6, 0.45]); spread(S, area, backs(S, area, () => of5(S, 'station seats')(1.65), 'station seats'), 1.1, { max: Math.floor(m2 / 26) }); } else kits(S, area, 'litter bins', of5(S, 'litter bins'), [0], [0.5, 0.4]);
    return rest5(S, area, up5(S, 'station seats', 1.62, 2.7), { deep: 0.68, front: 0.7 }, [upTo(3, backs(S, area, () => of5(S, 'station seats')(1.65), 'station seats'))]);
  });
  const leaflets = (S, area, n) => { for (let i = 0; i < n; i++) if (!kits(S, area, 'brochure stand', () => S.make('brochure stand', null), [0], [0.6, 0.45])) break; };
  const seatsFor = (S, area) => { const m2 = m2Of(area); for (let i = 0; i < m2 / 30; i++) kits(S, area, 'station seats', of5(S, 'station seats'), [2.7, 2.2, 1.65], [0.85, 0.65]); if (m2 > 45) spread(S, area, backs(S, area, () => of5(S, 'station seats')(2.2), 'station seats'), 1.3, { max: Math.floor(m2 / 38) }); for (let i = 0; i < 1 + m2 / 45; i++) greenBy(S, area); return rest5(S, area, up5(S, 'station seats', 1.62, 2.7), { deep: 0.68, front: 0.8 }, [upTo(4, backs(S, area, () => of5(S, 'station seats')(1.65), 'station seats'))]); };
  const mapOf = (S, area, l, facing) => { const W = longer(S, area), way = wayIn(S, area), L = facing ? W.slice().sort((p, q) => (q.side === acrossS[way]) - (p.side === acrossS[way])) : W; for (const f of [1.1, 0.9, 0.7]) { const p = kit(S, area, L, 'road map', l.map(of5(S, 'road map')), { front: f }); if (p) { holdFirst(S, area, 'road map'); return p; } } if (!surely(S, area, 'road map', of5(S, 'road map'), [2.4, 1.55])) return false; holdFirst(S, area, 'road map'); return true; };
  const travelLobby = antiqueFloor((S, area, layout) => { if (!mapOf(S, area, [4.4, 3.6, 2.8, 2.0, 1.55], /facing/.test(layout))) return false; const m2 = m2Of(area); kits(S, area, 'drinking fountains', of5(S, 'drinking fountains'), [0], [0.8, 0.6]); leaflets(S, area, 1 + Math.floor(m2 / 50)); if (m2 > 40) kits(S, area, 'litter bins', of5(S, 'litter bins'), [0], [0.6]); return seatsFor(S, area); });
  const mapsWeather = antiqueFloor((S, area, layout) => { const a = () => surely(S, area, 'weather screen', of5(S, 'weather screen'), [2.1, 1.7, 1.25]) && (holdFirst(S, area, 'weather screen'), true), b = () => mapOf(S, area, [3.4, 2.6, 2.0, 1.55]); if (/screen first/.test(layout) ? !a() || !b() : !b() || !a()) return false; leaflets(S, area, 1 + Math.floor(m2Of(area) / 30)); return seatsFor(S, area); });
  const visitorHall = antiqueFloor((S, area, layout) => { if (!deskAt(S, area, layout, 'visitor desk', 2.15, 4.3)) return false; leaflets(S, area, 3); if (!hasIn(S, area, 'brochure stand')) return false; holdFirst(S, area, 'brochure stand'); kits(S, area, 'road map', of5(S, 'road map'), [3.4, 2.4, 1.6], [0.9, 0.7]); if (m2Of(area) > 80) kits(S, area, 'weather screen', of5(S, 'weather screen'), [1.8, 1.3], [0.8]); return seatsFor(S, area); });
  // the sink, what keeps the water going, then racks of paper and soap
  const cleaningRoom = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), W = longer(S, area), l = /back/.test(layout) ? W.slice().reverse() : W; let k = null; for (const f of [0.6, 0.45]) k = k || kit(S, area, l, 'mop sink', S.make('mop sink', area), { front: f, must: true }); if (!k) return false; if (!racks(S, area, W, ['boxes'], 'stockroom', 1)) return false; holdFirst(S, area, 'storage rack');
    if (m2 > 9) kits(S, area, 'water tanks', of5(S, 'water tanks'), m2 > 22 ? [2.2, 1.6, 0] : [0], [0.75, 0.6]); if (m2 > 16) kits(S, area, 'switch cabinets', of5(S, 'switch cabinets'), [1.5, 0], [0.95]); if (m2 > 24) kits(S, area, 'building pumps', of5(S, 'building pumps'), [0], [0.75]); racks(S, area, W, ['boxes', 'cans'], 'stockroom', 1 + Math.ceil(m2 / 7)); (S.bays = S.bays || {})[area.id] = [() => null, {}]; floorOf2(S, area, [upTo(6, backs(S, area, () => S.make('storage rack', area, { kind: ['wire'], goods: ['boxes'] }, { w: 1.4, d: 0.46 }), 'storage rack'))]); return true;
  });
  const goodsStock = antiqueFloor((S, area, layout) => { S.plan.areas.some((a) => a.kind === 'utility'); const m2 = m2Of(area), W = longer(S, area), G = S.shuffle(['boxes', 'cans', 'mixed', 'crates', 'boxes']); if (!racks(S, area, W, G, 'stockroom', 14)) return false; holdFirst(S, area, 'storage rack'); if (/rows/.test(layout) || m2 > 26) for (const g of [0.95, 0.8]) spread(S, area, backs(S, area, () => S.make('storage rack', area, { kind: ['wire'], goods: ['boxes'] }, { w: 1.4, d: 0.46 }), 'storage rack'), g, { max: Math.ceil(m2 / 13) }); bare(S, area); return true; });
  const towelStore = antiqueFloor((S, area, layout) => { const m2 = m2Of(area), mk = (w) => fixture(S, 'linen shelves', null, { w }), nx = bays((w) => [mk(w), 'linen shelves'], 0.95, 1.7); if (!surely(S, area, 'linen shelves', mk, [1.7, 1.3, 1.0])) return false; holdFirst(S, area, 'linen shelves'); if (m2 > 14) kits(S, area, 'crew laundry', of5(S, 'crew laundry'), [2.8, 2.1, 1.42], [0.85, 0.7]); kits(S, area, 'towel warmer', () => fixture(S, 'towel warmer'), [0], [0.6]); onWallsF(S, area, nx, 0.55, 0.75, 'the towels'); if (/rows/.test(layout) || m2 > 28) spread(S, area, backs(S, area, () => S.size(mk(1.3), { h: 1.6 }), 'linen shelves'), 0.9, { max: Math.ceil(m2 / 16) }); return rest5(S, area, nx, { deep: 0.55, front: 0.65 }); });
  const travelOffice = antiqueFloor((S, area, layout) => { if (!desks5(S, area, layout, 11)) return false; holdFirst(S, area, "detective's desk"); const nx = up5(S, 'case file shelves', 0.95, 1.7); furnitureWalls(S, area, longer(S, area), { next: nx, deep: 0.5, front: 0.8, hang: false, what: 'the files' }); walls4(S, area, ['crew notices'], 1 + Math.floor(m2Of(area) / 30)); greenBy(S, area); return rest5(S, area, nx, null, [upTo(1, deskSets5(S, area))]); });
  const driversSeats = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), ch = one5(S, area, 'recliner'), want = Math.max(3, Math.min(12, Math.floor(m2 / 5.5)));
    for (const g of frontWalls(S, area, 2.1)) for (const w of [2.4, 1.95]) { const ok = S.attempt(() => { const [lo, hi] = spanOf(area, g), sp = of5(S, 'crew TV')(w); let p = null; for (const du of [0, 0.5, -0.5, 1.0, -1.0]) p = p || S.attempt(() => { const q = S.onWall(area, g, (lo + hi) / 2 + du, sp, { role: 'crew TV', off: 0.004 }); return q && passable(S) && q; }); if (!p) return false; stays(p); const one = /one row/.test(layout) && hi - lo > 5; return ranks(S, area, g, ch, { v0: 2.1, gu: 0.16, gv: 0.6, end: 0.35, side: 0.75, max: one ? Math.floor((hi - lo - 1.4) / 1.15) : want }) >= 2; });
      if (ok) { holdFirst(S, area, 'recliner', 2); for (const o of ['drink machine', 'snack machine']) kits(S, area, o, () => S.make(o, null, { kind: [o === 'drink machine' ? 'coffee' : 'snacks'] }), [0], [0.85, 0.7]); walls4(S, area, ['crew notices'], 1 + Math.floor(m2 / 30)); greenBy(S, area); return rest5(S, area, up5(S, 'station seats', 1.62, 2.7), { deep: 0.68, front: 0.75 }, [upTo(3, one5(S, area, 'recliner'))]); } }
    return false;
  });
  const privateShower = antiqueFloor((S, area, layout) => {
    const W = longer(S, area), way = wayIn(S, area), far = W.slice().sort((p, q) => (q.side === acrossS[way]) - (p.side === acrossS[way])), mk = (w) => fixture(S, 'shower stall', null, { w, d: 1.15 }), L = /back/.test(layout) ? far : W;
    for (const [f, l] of [[0.75, L], [0.6, L], [0.6, W], [0.5, far], [0.45, W]]) if (S.attempt(() => { if (!kit(S, area, l, 'shower stall', [1.14, 1.0, 0.97].map(mk), { front: f, must: true })) return false; if (!kit(S, area, W, 'toilet', S.make('toilet', null), { front: Math.min(f, 0.55), must: true, off: 0, step: 0.05 })) return false; return !!basin(S, area, W, Math.min(f, 0.55)) && hasIn(S, area, 'washbasin') && passable(S); })) { hookRail(S, area); kits(S, area, 'towel stand', (w) => fixture(S, 'towel stand', null, { w }), [0.85, 0.65], [0.45, 0.35]); kits(S, area, 'club locker bench', (w) => fixture(S, 'club locker bench', null, { w }), [1.2, 0.95], [0.45, 0.35]); bare(S, area); return true; }
    return false;
  });
  const driversLaundry = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), W = longer(S, area), two = /two/.test(layout), want = { washer: Math.max(2, Math.min(6, Math.round(m2 / 5))), dryer: Math.max(1, Math.min(5, Math.round(m2 / 6))) };
    for (const [i, obj] of ['washer', 'dryer'].entries()) { const mk = coinBay(S, obj), nx = (k, room) => (countIn(S, area, obj) < want[obj] ? mk(k, room) : null), D = S.deep(coinOf(S, obj)); furnitureWalls(S, area, two && i ? W.slice(1).concat(W[0]) : W, { next: nx, deep: D + 0.06, front: 0.85, hang: false, what: 'the machines' }); if (!hasIn(S, area, obj) && !surely(S, area, obj, () => coinOf(S, obj), [1])) return false; holdFirst(S, area, obj); }
    if (m2 > 12) for (const w of [1.7, 1.35]) if (!hasIn(S, area, 'laundry table')) kits(S, area, 'laundry table', () => fixture(S, 'laundry table', null, { w, d: 0.7 }), [0], [0.75, 0.6]); kits(S, area, 'change machine', () => S.make('change machine', null), [0], [0.6, 0.5]); if (m2 > 15) kits(S, area, 'station seats', of5(S, 'station seats'), [1.65], [0.6]); return rest5(S, area, up5(S, 'station seats', 1.62, 2.7), { deep: 0.68, front: 0.65 }, m2 > 14 ? [upTo(1, cartOf(S, area))] : []);
  });
  // a pit under each bay's middle, from door to door; the bays stay empty
  const truckBays = antiqueFloor((S, area, layout) => {
    const [x0, y0, x1, y1] = area.rect, SIDE = { front: 'n', back: 's', left: 'w', right: 'e' }, big = S.plan.doors.filter((d) => d.w > 2.6 && SIDE[d.wall]), s = big.length ? SIDE[big[0].wall] : 'n', ax = s === 'n' || s === 's', lo = ax ? x0 : y0, hi = ax ? x1 : y1, a = ax ? y0 : x0, b = ax ? y1 : x1, many = Math.max(1, Math.floor((hi - lo - 1) / 5.2)), at = big.length ? big.filter((d) => SIDE[d.wall] === s).map((d) => d.x) : Array.from({ length: many }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / many), ends = 1.3; let n = 0;
    for (const u of at) { const L = Math.min(12, b - a - 2 * ends), c = (a + b) / 2, p = L > 4.9 && S.put(area, S.size(fixture(S, 'service pit'), { d: L }), ...(ax ? [u, c] : [c, u]), ax ? 0 : PI / 2, 0.001, { role: 'service pit', sure: true }); if (!p) continue; stays(p); n++; const h = 1.45; S.keep.push(ax ? [u - h, a, u + h, b] : [a, u - h, b, u + h]); }
    if (!n) return false; const W = longer(S, area), side = W.filter((g) => (g.side === 'w' || g.side === 'e') === ax), L = /side/.test(layout) ? [...side, ...W.filter((g) => !side.includes(g))] : W, put = (o, mk, ws) => { for (const f of [0.9, 0.7, 0.5]) { const p = kit(S, area, L, o, ws.map(mk), { front: f }); if (p) return p; } return null; };
    const sz = (o) => (w) => S.make(o, area, null, w ? { w } : null); if (!put('truck tires', of5(S, 'truck tires'), [3.4, 2.6, 1.8, 0.95])) return false; holdFirst(S, area, 'truck tires'); for (const o of ['tool chest', 'air compressor']) { if (!put(o, sz(o), [0])) return false; holdFirst(S, area, o); }
    for (const [o, ws] of [['workbench', [2.4, 1.8, 0]], ['oil drums', [0]], ['fluid reels', [0]], ['waste oil tank', [0]], ['tool cart', [0]], ['job board', [0]], ['workbench', [1.8, 0]], ['truck tires', [1.8, 0.95]], ['tool cart', [0]]]) if (R.OBJECTS[o].from.us) put(o, o === 'truck tires' ? of5(S, o) : sz(o), ws); (S.bays = S.bays || {})[area.id] = [() => null, {}]; return true;
  });
  const truckGoods = antiqueFloor((S, area, layout) => { const mk = of5(S, 'trucker goods shelves'), nx = up5(S, 'trucker goods shelves', 0.92, 2.6); if (/aisle/.test(layout) || m2Of(area) > 26) for (const w of [2.4, 1.8, 1.2]) if (spread(S, area, backs(S, area, () => S.size(mk(w), { h: 1.5 }), 'trucker goods shelves'), 0.95, { max: Math.ceil(m2Of(area) / 14), turns: longways(area) })) break; onWallsF(S, area, nx, 0.52, 0.9, 'the goods'); if (!hasIn(S, area, 'trucker goods shelves') && !surely(S, area, 'trucker goods shelves', mk, [1.8, 1.2, 0.92])) return false; holdFirst(S, area, 'trucker goods shelves'); return rest5(S, area, nx, { deep: 0.52, front: 0.85 }, [upTo(1, endOut(S, area))]); });
  const restHall = antiqueFloor((S, area, layout) => {
    const m2 = m2Of(area), wd = Math.min(area.rect[2] - area.rect[0], area.rect[3] - area.rect[1]); if (!mounted(S, area, 'crew notices', { must: true, clear: false })) return false; if (m2 > 12) { if (/fountains/.test(layout) || m2 > 24) kits(S, area, 'drinking fountains', of5(S, 'drinking fountains'), [0], [1.1, 0.95]); if (S.def.signs.includes('SHOWERS')) kits(S, area, 'shower sign-in', of5(S, 'shower sign-in'), [0.8, 0.62], [1.0, 0.85]); if (wd > 2.6 && (/map/.test(layout) || m2 > 20)) kits(S, area, 'road map', of5(S, 'road map'), [2.0, 1.55], [1.4, 1.2]); if (wd > 2.4) kits(S, area, 'station seats', of5(S, 'station seats'), [2.2, 1.65], [1.3, 1.1]); } walls4(S, area, ['crew notices'], 1 + Math.floor(m2 / 24)); if (wd > 2.2) greenBy(S, area); return rest5(S, area, () => null, {});
  });
  const RESTSTOPS = { "women's toilets": publicToilets(false), "men's toilets": publicToilets(true), 'family toilet': familyToilet, 'vending hall': vendingHall, 'travel lobby': travelLobby, 'maps and weather': mapsWeather, 'visitor hall': visitorHall, 'cleaning room': cleaningRoom, 'goods stock': goodsStock, 'towel store': towelStore, 'travel office': travelOffice, "drivers' seats": driversSeats, 'private shower': privateShower, "drivers' laundry": driversLaundry, 'truck bays': truckBays, "truckers' goods": truckGoods, 'rest hall': restHall };
  const BASEMENTS = { 'plant room': plantRoom, 'firing range': firingRange, 'old cells': oldCells, 'cold case shelves': coldCases, 'found property': foundThings, 'basement storage': downStores, 'exhibit shop': exhibitShop, "founders' vault": oldVault, 'basement hall': underHall, 'server cabinet rows': serverRoom, 'maker space': makerSpace };
  const YACHTS = { 'half model gallery': modelGallery, 'chart room': chartRoom, 'race desk': raceDesk, 'results wall': resultsWall, 'flag locker': flagLocker, 'committee table': committee, 'radio room': radioRoom, 'launch desk': launchDesk, 'launch waiting': launchWaiting, 'dock carts': dockCarts, 'school check-in': schoolDesk, 'gear hall': gearHall, 'sailing classroom': sailClass, 'knot corner': knotCorner, 'wet gear room': wetGear, 'sail floor': sailFloor, 'sail racks': sailRacks, 'spars and rigging': sparsRigging, 'sail drop': sailDrop, 'club clothing': crestClothes };
  const CLUBS = { ...YACHTS, 'welcome desk': welcomeDesk, 'grand lobby': grandLobby, 'fireside lounge': firesideLounge, 'trophy hall': trophyHall, 'gallery hall': galleryHall, 'club library': clubLibrary, 'card room': cardRoom, 'locker lounge': lockerLounge, 'shower room': showers, 'grooming counter': groomingWall, 'shoe service': shoeService, 'locker bays': lockerBays, 'golf club wall': golfClubs, 'fitting bay': fittingBay, 'putting green': puttingGreen, 'golf bags': golfBags, 'balls and gloves': ballsGloves, 'hats and shoes': hatsShoes, 'golf clothing': golfClothes, 'bag drop': bagDrop, 'club cleaning': clubCleaning, 'bag racks': bagRacks, 'foyer': foyerOf, 'function bar': functionBar, 'chair store': chairStore, 'ballroom': ballRoom };
  const DO = { ...YARDS, ...CLUBS, ...SCHOOLS, ...MUSEUMS, ...STATIONS, ...FIREHOUSES, ...RESTSTOPS, ...BASEMENTS, ...GASWORKS, 'phones on show': phonesOut, 'cases and chargers': fitWall('phone case wall', 0.82, 1.8, { dims: { d: 0.36 }, floor: ['phone case spinner', {}, 2, /spinner/, 4], what: 'the cases' }), 'sign-up desks': signUps, 'tablets and watches': tabletsOut, 'headphones and speakers': fitWall('headphone wall', 0.82, 1.7, { dims: { d: 0.36 }, what: 'the headphones' }), 'home internet': netHome, 'prepaid phones': fitWall('prepaid phone wall', 0.82, 1.75, { dims: { d: 0.34 }, what: 'the prepaid phones' }), 'phone repair counter': phoneFix, 'phone repair room': phoneBenches, 'therapy gym': therapyGym, 'treatment tables': treatTables, 'exam room': examRoom, 'hand therapy': handTherapy, 'hot and cold packs': packCorner, "therapists' desks": chartDesks, "children's therapy": kidsTherapy, 'braces and bands': fitWall('brace shelves', 0.92, 1.75, { dims: { d: 0.37 }, what: 'the braces' }), 'pool therapy room': poolRoom, 'black box': blackBox, 'backstage': backstage, 'dressing room': actorsRoom, 'props and costumes': propRoom, 'scene shop': sceneShop, 'rehearsal room': rehearsal, 'box office': boxOffice, 'lobby bar': lobbyBar, 'theater lobby': theaterLobby, 'signing table': signings, 'new comics': newComics, 'rare comics': rareComics, 'pull boxes': fitWall('pull box shelves', 0.82, 1.7, { dims: { d: 0.39 }, what: 'the pull boxes' }), 'statues and figures': statuesOut, "kids' comics": kidsComics, 'comic shirts': comicShirts, 'posters and prints': postersOut, 'dollar boxes': dollarBoxes, 'manga': fitWall('manga shelves', 0.82, 1.8, { dims: { d: 0.31 }, what: 'the manga' }), 'graphic novels': graphicNovels, 'back issue bins': backIssues, 'comic window display': comicWindow, 'concert stage': openStage, 'standing floor': crowdFloor, 'sound desk': soundDesk, 'ticket desk': ticketDesk, 'merch table': merchTable, 'green room': greenRoom, 'gear room': gearRoom, 'card counter': cardCounter, 'sports cards': singles('card wall', SPORTS), 'monster cards': singles('pack wall', MONSTERS), 'sealed boxes': sealedBoxes, 'graded cards': cardGoods('graded card case', null, [1.6, 1.25, 0.85]), 'bargain boxes': bargains, 'card supplies': cardGoods('supply pegboard'), 'memorabilia': memorabilia, 'pack bar': packBar, 'live studio': liveStudio, 'massage room': massageRoom, 'facial room': facialRoom, 'relaxation lounge': relaxing, 'nail studio': nailStudio, 'spa changing room': spaChanging, 'sauna': saunaRoom, 'soaking room': soaking, 'linen room': linens, 'chair massage': chairMassage, 'foot massage': footMassage, 'spa shop': spaShop, 'popcorn counter': popCounter, 'popcorn kitchen': popKitchen, 'flavor wall': flavorWall, 'popcorn tins': popTins, 'seasoning bar': seasoning, 'yoga room': yogaRoom, 'quiet studio': yogaRoom, 'yoga shop': matShop, 'tea corner': teaCorner, 'manicure tables': manicures(), 'nail art desk': manicures(2), 'pedicure chairs': pedicures, 'private pedicure room': footRoom, 'polish wall': polishWall, 'nail dryers': nailDryers, 'waxing room': waxingRoom, 'towels and tools': toolRoom, 'paint aisles': paintAisles, 'brush bar': artWall('brush display', { what: 'the brushes' }), 'paper and pads': artWall('paper shelves', { table: true, what: 'the paper' }), 'pens and pencils': artWall('pen rack', { what: 'the pens' }), 'clay and carving': artWall('sculpting shelves', { what: 'the clay' }), 'young artists': artWall("children's art shelves", { table: true, what: 'the crayons' }), 'flat file corner': fineFiles, 'canvas racks': canvasRacks, 'easels on show': easelsOut, 'arcade cabinets': cabinets, 'pinball row': pinballs, 'big machines': bigGames, 'ball alleys': alleys, 'table games': tableGames, 'tokens and prizes': tokens, 'machine repair': machineRepair, 'game aisles': gameAisles, 'play tables': playTables, miniatures, 'battle tables': battles, 'trading cards': tradingCards, 'dice and rulebooks': rulebooks, 'games and role-playing': gamesCorner, 'game library': gameLibrary, 'model painting': modelPainting, 'private game room': gameRoom, 'painting class': paintClass, 'small class': paintClass, 'wash-up': washUp, 'drying racks': drying, 'art supplies': artSupplies, 'student art': studentArt, 'aprons and coats': aprons, 'pottery shelves': potteryShelves, 'painting tables': paintTables, 'paint wall': glazeWall1, 'birthday room': birthday, 'kiln room': kilnRoom, 'ready shelves': readyShelves, 'handprint corner': handprints, 'clay wheels': wheels, 'tattoo stations': tattooStations, 'flash wall': flashWall, 'private tattoo room': inkRoom, 'piercing room': piercing, 'body jewelry': bodyJewelry, 'drawing desk': drawing, 'clean room': cleanRoom, washers, dryers, 'big washers': bigWashers, 'laundry tables': laundryTables, 'soap and change': soapChange, 'drop-off counter': dropOff, 'fold room': foldRoom, 'water heaters': heaters, 'pet food aisles': petAisles, 'fish tanks': fishTanks, 'small pets': smallPets, birds, reptiles, 'leashes and collars': leashes, 'pet beds and toys': bedsToys, 'treat bar': treatBar, 'adoption corner': adoption, 'grooming desk': groomDesk, 'grooming room': groomRoom, 'kennel room': kennels, 'dog wash': dogWash, 'bikes on show': bikesShown, "kids' bikes": kidsBikes, 'electric bikes': electric, 'service counter': serviceDesk, 'bike workshop': bikeWorkshop, helmets, 'bike parts': bikeParts, 'cycling clothes': cycling, 'bike fitting': bikeFitting, 'bike rentals': bikeRentals, 'deli counter': deliCounter, 'sandwich kitchen': sandwichKitchen, 'chips and pickles': chipsPickles, 'fudge counter': fudgeCounter, 'fudge making': fudgeMaking, 'caramel corn': caramelCorn, 'boxed candy': boxedCandy, 'dance room': danceRoom, 'small studio': danceRoom, cubbies: cubbiesAt, 'changing room': changing, dancewear, 'mat floor': matFloor, 'heavy bags': bags, 'weapons wall': weaponsWall, 'gear shop': gearShop, 'weights corner': weights, 'sparring ring': sparring, bar: bars, dining: tables, tables, lounge, games, kitchen, storage, office, utility, restroom, waiting, hostess, hall: () => true, 'front desk': frontDesk, 'coat check': coatCheck, 'singing room': singing, 'drink station': drinks, stage, 'host corner': hostDesk, 'dance floor': dance, 'dj booth': djBooth, vip, booths: boothRows, banquettes, 'private room': privateRoom, 'raw bar': rawBar, 'server station': serverStation, 'kitchen counter': eatCounter, 'sushi counter': eatCounter, 'horseshoe counter': eatCounter, 'sushi lanes': lanes, 'belt booths': lanes, zashiki, 'ticket machine': tickets, 'water station': water, 'order counter': orderCounter, 'buffet line': buffetLine, 'long tables': longTables, 'pit room': pitRoom, 'tray return': trays, 'window counter': windowCounter, checkout: payHere, 'front tables': (S, area) => (sells(S) ? sellTables : frontTables)(S, area), 'gift displays': giftDisplays, cards, 'local goods': localGoods, 'candles and soap': candles, 'toy corner': toys, 'Christmas room': christmas, 'gift wrap': giftWrap, 'picture walls': pictureWalls, 'standing walls': standingWalls, sculpture: sculptures, 'gallery room': galleryRoom, framing, "artist's studio": studio, 'viewing room': viewing, 'clothes racks': clothesRacks, 'fitting rooms': fittingRooms, shoes, accessories, 'dress room': dressRoom, alterations, 'gear aisles': gearAisles, 'rope wall': ropeWall, 'parts desk': partsDesk, 'foul weather gear': foulWeather, 'charts and books': chartsBooks, 'motors and boats': motorsBoats, paint: paintWall, fishing, 'rigging shop': riggingShop, bookshelves, 'book alcoves': alcoves, 'book room': bookRoom, "children's room": kids, "children's corner": kids, 'reading nook': (S, area) => (sells(S) === 'comics' ? comicNook : nook)(S, area), reception, 'sitting area': sitting, 'agent desks': agentDesks, 'listings wall': listingsWall, 'meeting table': meetingTable, 'meeting room': meetingRoom, 'private office': privateOffice, 'copy corner': copyCorner, 'break room': breakRoom, 'furniture floor': furnitureFloor, 'room setting': roomSetting, 'glass cases': glassCases, 'maps and prints': mapsAndPrints, "ship's corner": shipsCorner, 'clock wall': clockWall, 'dealer booths': dealerBooths, 'furnished room': furnishedRoom, 'repair shop': repairShop, showcases, 'ring corner': ringCorner, watches, 'silver and gifts': silverGifts, "goldsmith's shop": goldsmith, vault, 'consulting room': consulting, 'ice cream counter': iceCream, 'candy wall': candyWall, 'candy tables': candyTables, 'chocolate counter': chocolates, 'fudge kitchen': fudge, 'taffy window': taffy, 'ice cream tables': iceTables, 'soda fountain': sodaFountain, 'cut flowers': cutFlowers, 'flower cooler': coolers, 'potted plants': potted, 'vases and pots': vases, 'dried flowers': dried, 'design bar': designBar, workroom: flowerWork, 'wedding corner': wedding, 'toy aisles': toyAisles, 'play corner': playCorner, 'games and puzzles': gamesPuzzles, 'dolls and bears': dollsBears, 'building blocks': blockFloor, 'craft corner': craftFloor, 'model trains': modelTrains, 'toy room': toyRoom, 'party room': partyRoom, 'cheese counter': cheeseCounter, 'wine wall': wineWall, 'wine racks': wineRacks, pantry, 'bread and meats': breads, 'tasting bar': tastingBar, 'tasting tables': tastingTables, 'cheese cave': cheeseCave, 'wine cellar': wineCellar, 'barber chairs': barberChairs, 'waiting chairs': waitingChairs, shampoo, 'grooming shelf': grooming, 'shoe shine': shoeShine, 'shave room': shaveRoom, 'yarn wall': yarnWall, 'yarn tables': yarnTables, 'fabric bolts': fabricBolts, 'cutting counter': cuttingCounter, 'quilts on show': quilts, notions, 'fat quarters': fatQuarters, 'knitting circle': knitting, 'sewing machines': sewing, 'sewing classroom': classroom, 'tea counter': teaCounter, 'spice wall': spiceWall, 'bulk bins': bulk, 'aroma tables': aromaTables, 'teapots and cups': teapots, 'tea bar': teaBar, 'tea tables': teaTables, 'dried herbs': herbs, 'blending room': blending, 'bread counter': breadCounter, 'bread wall': breadWall, 'cake display': cakeDisplay, 'morning table': morning, 'bakery tables': bakeryTables, 'coffee counter': coffeeCounter, bakehouse, 'cake room': cakeRoom, 'hardware aisles': hardwareAisles, 'tool wall': toolWall, 'nails and screws': nailsScrews, 'paint desk': paintDesk, 'key cutting': keyCutting, 'pipes and wire': pipesWire, 'garden corner': gardenCorner, housewares, 'stoves and grills': stovesGrills, 'lumber room': lumberRoom, 'cutting shop': cuttingShop, 'pharmacy counter': pharmacyCounter, dispensary, 'medicine aisles': medicineAisles, 'apothecary wall': apothecary, 'soap and lotions': soaps, 'home care': homeCare, 'consultation room': consultRoom, 'store aisles': storeAisles, 'cold drinks': coldDrinks, 'self checkout': selfCheckout, 'beauty aisle': beautyAisle, 'candy and snacks': candySnacks, 'seasonal aisle': seasonal, 'photo counter': photoCounter, 'walk-in clinic': clinic, 'bait tanks': baitTanks, 'rods and reels': rodsReels, 'lure wall': luresWall, 'tackle aisles': tackleAisles, 'fly bench': flyBench, 'nets and traps': netsTraps, 'ice and drinks': iceDrinks, 'rod shop': rodShop, 'bait room': baitRoom, 'banking hall': bankingHall, 'teller line': tellers, "bankers' desks": agentDesks, 'cash machines': cashMachines, 'cash room': cashRoom, 'bank vault': bankVault };
  // (where food is served, js/venue-rules.js serves)
  const SERVED = { kitchen: fullKitchen, hostess: hostStand };
  const ORDER = [...Object.keys(YARDS), 'school stage', ...Object.keys(SCHOOLS).filter((k) => k !== 'school stage'), ...Object.keys(MUSEUMS), ...Object.keys(STATIONS), ...Object.keys(FIREHOUSES), ...Object.keys(RESTSTOPS).filter((k) => k !== "truckers' goods"), ...Object.keys(BASEMENTS), 'tokens and prizes', 'ball alleys', 'big machines', 'table games', 'pinball row', 'arcade cabinets', 'machine repair', 'tattoo stations', 'soap and change', 'drop-off counter', 'grooming desk', 'service counter', 'dryers', 'washers', 'big washers', 'laundry tables', 'body jewelry', 'drawing desk', 'electric bikes', 'bikes on show', 'bike rentals', "kids' bikes", 'cycling clothes', 'fish tanks', 'reptiles', 'birds', 'small pets', 'adoption corner', 'treat bar', 'pet beds and toys', 'leashes and collars', 'helmets', 'bike parts', 'flash wall', 'pet food aisles', 'deli counter', 'fudge counter', 'fudge making', 'kitchen counter', 'sushi counter', 'horseshoe counter', 'belt booths', 'sushi lanes', 'zashiki', 'ticket machine', 'water station', 'order counter', 'buffet line', 'dj booth', 'concert stage', 'sound desk', 'ticket desk', 'stage', 'host corner', 'drink station', 'tray return', 'window counter', 'teller line', 'pharmacy counter', 'comic window display', 'checkout', 'customer lounge', 'drink machines', 'tires for sale', 'hot food counter', 'coffee and fountain', 'cooler wall', 'walk-in cooler', 'beer cave', 'eat-in seats', "travelers' goods", "truckers' goods", 'car supplies', 'card counter', 'popcorn counter', 'popcorn kitchen', 'flavor wall', 'seasoning bar', 'popcorn tins', 'nail studio', 'massage room', 'facial room', 'relaxation lounge', 'soaking room', 'sauna', 'spa changing room', 'linen room', 'foot massage', 'chair massage', 'black box', 'yoga room', 'quiet studio', 'tea corner', 'yoga shop', 'spa shop', 'pedicure chairs', 'manicure tables', 'trading cards', 'phones on show', 'cases and chargers', 'sign-up desks', 'tablets and watches', 'headphones and speakers', 'home internet', 'prepaid phones', 'phone repair counter', 'phone repair room', 'backstage', 'dressing room', 'props and costumes', 'scene shop', 'rehearsal room', 'box office', 'lobby bar', 'theater lobby', 'signing table', 'new comics', 'rare comics', 'pull boxes', 'statues and figures', "kids' comics", 'comic shirts', 'posters and prints', 'dollar boxes', 'manga', 'graphic novels', 'back issue bins', 'battle tables', 'painting class', 'small class', 'wash-up', 'paint wall', 'clay wheels', 'painting tables', 'play tables', 'birthday room', 'private game room', 'kiln room', 'model painting', 'handprint corner', 'miniatures', 'dice and rulebooks', 'games and role-playing', 'game library', 'pack bar', 'live studio', 'graded cards', 'memorabilia', 'monster cards', 'sports cards', 'card supplies', 'bargain boxes', 'sealed boxes', 'nail dryers', 'nail art desk', 'private pedicure room', 'waxing room', 'towels and tools', 'polish wall', 'drying racks', 'ready shelves', 'aprons and coats', 'student art', 'art supplies', 'paint aisles', 'brush bar', 'pens and pencils', 'flat file corner', 'easels on show', 'young artists', 'clay and carving', 'canvas racks', 'paper and pads', 'pottery shelves', 'game aisles', 'self checkout', 'photo counter', 'cold drinks', 'walk-in clinic', 'bread counter', 'coffee counter', 'paint desk', 'cheese counter', 'tea counter', 'barber chairs', 'tasting bar', 'tea bar', 'shampoo', 'shoe shine', 'cutting counter', 'waiting chairs', 'bakery tables', 'cash machines', 'fly bench', 'bait tanks', 'key cutting', 'ice and drinks', 'shave room', 'knitting circle', 'sewing classroom', 'sewing machines', 'wine cellar', 'tasting tables', 'tea tables', 'quilts on show', 'bread and meats', 'bulk bins', 'dried herbs', 'grooming shelf', 'notions', 'fat quarters', 'yarn tables', 'aroma tables', 'pantry', 'teapots and cups', 'wine racks', 'wine wall', 'yarn wall', 'spice wall', 'ice cream counter', 'caramel corn', 'sparring ring', 'mat floor', 'heavy bags', 'weights corner', 'dancewear', 'cubbies', 'soda fountain', 'chocolate counter', 'showcases', 'flower cooler', 'design bar', 'consulting room', 'party room', 'toy room', 'taffy window', 'ring corner', 'wedding corner', 'play corner', 'watches', 'silver and gifts', 'potted plants', 'vases and pots', 'dried flowers', 'games and puzzles', 'dolls and bears', 'building blocks', 'craft corner', 'model trains', 'ice cream tables', 'chips and pickles', 'boxed candy', 'candy wall', 'candy tables', 'weapons wall', 'gear shop', 'parts desk', 'fitting rooms', 'gift wrap', 'framing', 'Christmas room', 'gallery room', 'dress room', 'viewing room', 'motors and boats', 'rope wall', 'paint', 'cards', 'shoes', 'accessories', 'charts and books', 'fishing', 'cake display', 'morning table', 'bread wall', 'nails and screws', 'stoves and grills', 'garden corner', 'tool wall', 'pipes and wire', 'housewares', 'lumber room', 'apothecary wall', 'home care', 'soap and lotions', 'beauty aisle', 'candy and snacks', 'seasonal aisle', 'consultation room', 'nets and traps', 'rods and reels', 'lure wall', 'candles and soap', 'toy corner', 'local goods', 'foul weather gear', "artist's studio", 'standing walls', 'sculpture', 'book alcoves', "children's room", 'book room', 'reading nook', "children's corner", 'front tables', 'bookshelves', 'furnished room', 'dealer booths', 'room setting', 'clock wall', 'glass cases', 'maps and prints', "ship's corner", 'furniture floor', 'gift displays', 'picture walls', 'clothes racks', 'gear aisles', 'hardware aisles', 'medicine aisles', 'store aisles', 'snack aisles', 'tackle aisles', 'cut flowers', 'toy aisles', 'repair shop', 'alterations', 'rigging shop', 'fabric bolts', "goldsmith's shop", 'vault', 'bank vault', 'cash room', 'bakehouse', 'cake room', 'dispensary', 'bait room', 'rod shop', 'cutting shop', 'cheese cave', 'blending room', 'clean room', 'piercing room', 'private tattoo room', 'fold room', 'water heaters', 'grooming room', 'kennel room', 'dog wash', 'bike workshop', 'bike fitting', 'fudge kitchen', 'sandwich kitchen', ...Object.keys(CLUBS), 'dance room', 'small studio', 'changing room', 'workroom', 'reception', 'therapy gym', 'treatment tables', 'exam room', 'hand therapy', 'hot and cold packs', "therapists' desks", "children's therapy", 'braces and bands', 'pool therapy room', 'copy corner', 'listings wall', 'meeting room', 'private office', 'break room', 'meeting table', 'sitting area', 'agent desks', "bankers' desks", 'banking hall', 'bar', 'raw bar', 'hostess', 'server station', 'front desk', 'coat check', 'dance floor', 'standing floor', 'merch table', 'green room', 'gear room', 'singing room', 'vip', 'waiting', 'private room', 'kitchen', 'pit room', 'storage', 'office', 'utility', 'restroom', 'hall', 'games', 'booths', 'banquettes', 'lounge', 'long tables', 'dining', 'tables']; Object.assign(DO, TRADEKINDS); ORDER.unshift('truck bay', 'install bay', 'material bay', 'loading bay'); ORDER.push(...Object.keys(TRADEKINDS).filter((k) => !ORDER.includes(k))); const FIRST = ORDER.indexOf('hostess'); // (then what the type always has out on its floor)

  // ---- step 6: each area's walls, floor and light ----------------------------------------------------------
  const lib = () => MB.furnishMaterials.lib, guests = (k) => k === 'private room' || ((!!R.AREAS[k].opening || !!R.AREAS[k].door) && !R.AREAS[k].work); // (a walled room the public use)
  const dress = (S) => {
    const { plan, mood, rnd, pick } = S, light = (S.def.style || {}).light || 'warm', hallWall = pick([0xd8d2c4, 0xc8c2b4, 0xe2ddd0]);
    // (a wood floor another stain than the bar's, never the reddest or the blackest: the bar stands out on it)
    const boards = pick((mood.stains || ['natural', 'honey', 'walnut', 'espresso']).filter((s) => s !== S.wood && F.STAIN[s] != null));
    const floorOf = (pat) => { const L0 = lib(), only = (mood.mats || {})[pat], k = Object.keys(L0).filter((q) => q.startsWith('floor.' + pat + '.') && (!only || only.includes(+q.split('.')[2]))), m = pick(k); return { floorMat: m, floor: L0[m] && L0[m].tint ? (/wood|parquet/.test(pat) ? F.STAIN[boards] : pat === 'carpet' && mood.carpet ? S.carpet || (S.carpet = pick(mood.carpet)) : pick(pat !== 'carpet' && mood.tint ? mood.tint : [0x8a8680, 0x77736c, 0x9a958a])) : undefined }; };
    const main = floorOf(S.floors[0]), second = floorOf(S.floors[1] || S.floors[0]), wall = S.wallColor = pick(S.fresh(mood.wall, 'wall')), low = rnd() < mood.low ? (mood.dado ? { color: pick(mood.dado), top: mood.panel } : { color: F.STAIN[S.wood === 'natural' || S.wood === 'hinoki' ? S.wood : pick([S.wood, 'espresso'])], top: 1.05 }) : null, other = pick(mood.wall.filter((c) => c !== wall)), gain = { dim: 0.85, warm: 1, bright: 1.2 }[light] || 1, dark = light === 'dim' && rnd() < 0.5;
    let roomN = 0; const roomFrom = Math.floor(rnd() * 5);
    for (const a of plan.areas) {
      if (a.inset) continue;
      const own = a.part ? plan.areas.find((q) => q.id === a.part) : a, k = own.kind, wet = k === 'restroom' || k === 'kitchen', staff = R.AREAS[k].walled && !guests(k);
      if (a !== own && own.finish) { a.finish = own.finish; continue; }
      if (k === 'singing room') { const l = mood.rooms || mood.wall, i = roomN++; a.finish = Object.assign({ wall: l[(roomFrom + i) % l.length], light: { gain: gain * (mood.lights || 1) } }, dark || mood.dark ? { ceiling: 0x232226 } : {}, i % 2 ? second : main); continue; }
      if (k === 'sauna') { const c = '#' + F.STAIN.natural.toString(16).padStart(6, '0'); a.finish = Object.assign({ wall: 0xd8b888, light: { gain: 1.1 }, low: { color: F.STAIN.natural, top: Math.min(2.3, S.H - 0.35), mat: 'floor:floor.wood-strip.0' + c } }, floorOf('tile')); continue; }
      if (/^(massage room|facial room|relaxation lounge|soaking room)$/.test(k)) { const l = mood.rooms || mood.wall, i = roomN++; a.finish = Object.assign({ wall: l[(roomFrom + i) % l.length], light: { gain: gain * 1.15 } }, k === 'soaking room' ? floorOf(pick(['tile', 'hex'])) : main); continue; }
      // (its halls are part of the show where rooms open off them)
      if (k === 'hall' && mood.rooms && S.plan.areas.some((q) => q.kind === 'singing room')) { a.finish = Object.assign({ wall, light: { gain: mood.dark ? 2.2 : 1.3 } }, mood.dark ? { ceiling: 0x232226 } : {}, main); continue; }
      if (staff) { const f = floorOf(k === 'kitchen' ? 'quarry' : k === 'restroom' ? pick(['hex', 'tile', 'penny']) : k === 'hall' ? S.floors[0] : 'sealed-concrete'); a.finish = Object.assign({ wall: wet ? 0xe4e2da : hallWall, light: { gain: 1.1 } }, k === 'hall' ? main : f, k === 'restroom' ? { low: { color: pick([0x5a6a62, 0x3a4650, 0x6a4a3e, 0xb8c4bc]), top: 1.2 } } : {}); continue; }
      // (a black box: black walls, ceiling and floor)
      if (k === 'black box' || k === 'backstage') { a.finish = Object.assign({ wall: k === 'backstage' ? 0x2c2c30 : 0x1d1d20, light: { gain: k === 'backstage' ? 0.9 : 1.15 }, ceiling: 0x17171a }, floorOf('sealed-concrete'), { floor: 0x2a2a2d }); continue; }
      // (a dance floor its own, laid into the rest)
      if (R.AREAS[k].big) { const L0 = lib(), was = S.sprung = S.sprung || Object.assign({ floorMat: pick(Object.keys(L0).filter((q) => q.startsWith('floor.wood-strip.'))) }, { floor: F.STAIN[pick(mood.dance || ['natural'])] }); a.finish = Object.assign({ wall, light: { gain: gain * (mood.lights || 1) } }, was); continue; }
      if (R.AREAS[k].open && k !== 'mat floor') { const p = pick(S.shuffle(mood.dance || S.floors).filter((q) => !(main.floorMat || '').includes('.' + q + '.')).concat(S.floors[0])); a.finish = Object.assign({ wall, light: { gain: 0.55 } }, dark || mood.dark ? { ceiling: 0x1c1b1f } : {}, S.danceFloor || (S.danceFloor = floorOf(p))); continue; }
      // (one floor through the open areas; a lounge or the games may have the other, and other walls)
      const apart = (k === 'lounge' || k === 'games' || k === 'vip' || k === 'private room' || k === 'book room' || k === "children's room" || k === 'meeting room' || k === 'private office' || k === 'furnished room' || k === 'Christmas room' || k === 'dress room' || k === 'viewing room' || k === 'consulting room' || k === 'toy room' || k === 'party room' || k === 'birthday room' || k === 'private game room' || k === 'small class' || k === 'consultation room' || k === 'walk-in clinic' || k === 'lumber room') && rnd() < 0.55;
      a.finish = Object.assign({ wall: apart ? other : wall, light: { gain: k === 'front desk' || k === 'waiting' ? 1.7 : gain * (mood.lights || 1) * (R.AREAS[k].works ? 1.4 : 1) } }, low && !apart ? { low } : {}, dark || mood.dark ? { ceiling: 0x232226 } : {}, apart ? second : main);
    }
    // (a rich one: joinery on every wall the guests see)
    if (mood.rich) {
      const st = F.STAIN[S.wood], dim = (c, k) => [16, 8, 0].reduce((v, b) => v | (Math.round(Math.min(255, ((c >> b) & 255) * k)) << b), 0), hex = (c) => '#' + c.toString(16).padStart(6, '0'), J = mood.joinery, gray = (c, k) => { const m = (((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255)) / 3; return [16, 8, 0].reduce((v, b) => v | (Math.round(((c >> b) & 255) * (1 - k) + m * k) << b), 0); }, body = J === 'black' ? 0x1c1a1c : gray(dim(st, 0.5), 0.35), rail = J === 'marble' ? mood.metal : body;
      for (const a of plan.areas) {
        const f = a.finish, own = a.part ? plan.areas.find((q) => q.id === a.part) : a;
        if (!f || f.trim || (R.AREAS[own.kind].walled && own.kind !== 'hall' && !guests(own.kind))) continue;
        f.wall = own.kind === 'hall' ? wall : f.wall;
        f.low = { color: body, top: mood.panel, mat: J === 'marble' ? 'floor:floor.marble.' + (mood.dark ? 1 : 0) : J === 'wood' ? 'floor:floor.wood-strip.0' + hex(st) : undefined };
        if (!f.low.mat) delete f.low.mat;
        if (mood.paper) f.paper = { color: dim(f.wall, 0.84), w: mood.paper };
        f.trim = Object.assign({ base: J === 'marble' ? dim(mood.metal, 0.5) : body, cornice: J === 'marble' ? f.wall : body, rail, line: mood.metal, wood: J === 'black' ? mood.metal : gray(dim(st, 0.4), 0.35) }, J === 'marble' ? {} : { panels: 0.75 }, mood.frames ? { frames: mood.frames === 'metal' ? mood.metal : dim(f.wall, 0.86) } : {});
        if (f.ceiling != null) f.ceiling = 0x2c2826;
      }
    }
    // (a yacht club: paneling round every room the public use, stone at its front and boards past it, linen or a chart
    // over the paneling of the quiet ones)
    if (mood.joined) {
      const J = mood.joined, hex = (c) => '#' + c.toString(16).padStart(6, '0'), of = (re) => S.floors.find((f) => re.test(f)), stone = of(/marble|travertine/), wood = of(/wood|teak/), fs = {}, floorIn = (f) => fs[f] || (fs[f] = floorOf(f)), chart = pick([0, 1]);
      for (const a of plan.areas) {
        const f = a.finish, own = a.part ? plan.areas.find((q) => q.id === a.part) : a, k = own.kind;
        if (!f || f.trim || (R.AREAS[k].walled && k !== 'hall' && !guests(k)) || k === 'restroom') continue;
        const front = /^(welcome desk|grand lobby|gallery hall|half model gallery|trophy hall|locker lounge|foyer|hall|coat check)$/.test(k), fl = front ? stone || wood : wood || stone; if (fl) Object.assign(f, { floor: undefined }, floorIn(fl));
        f.low = Object.assign({}, (/^(welcome desk|grand lobby|gallery hall)$/.test(k) && J.stone) || J.low); f.trim = Object.assign({}, J.trim); if (f.low !== J.low && J.stone && /marble/.test(f.low.mat)) delete f.trim.panels;
        if (k === 'chart room') f.wallMat = 'floor:floor.wall-chart.' + chart; else if (/^(half model gallery|trophy hall|fireside lounge|card room|club library)$/.test(k)) f.wallMat = 'floor:floor.wall-grass.0' + hex(f.wall);
      }
    }
    // (under the ground floor: painted block with a band of color round it, or the old bricks; the slab overhead)
    if (mood.under) for (const a of plan.areas) { const f = a.finish; if (!f) continue; const hex = (c) => '#' + c.toString(16).padStart(6, '0'); if (mood.under === 'brick') { f.wallMat = 'floor:floor.wall-brick.' + (S.under5 = S.under5 == null ? Math.floor(S.rnd() * 3) : S.under5); delete f.low; } else { f.wallMat = 'floor:floor.wall-cmu.0' + hex(f.wall); f.low = { color: mood.band, top: 1.2, mat: 'floor:floor.wall-cmu.0' + hex(mood.band) }; } f.ceiling = mood.lid || 0xb4b1a8; }
    plan.wall = wall; plan.accent = null;
    plan.rooms.forEach((r, i) => { const a = plan.areas.find((q) => q.room === i && !q.inset); if (a) r.floorMat = a.finish.floorMat; });
  };

  // no ticket machine in a place that has them at the seats instead: an order tablet to two stools or so
  // along each counter, by the condiments, and one on every table
  const tablets = (S) => {
    const { L } = S; if (!S.def.tablets || L.pieces.some((p) => p.role === 'ticket machine')) return;
    const spec = L.roll('dressing', 'ordering', null), w = S.wide(spec), put = (p, x, y, a = p.a) => { const q = S.put(S.plan.areas.find((q) => q.id === p.area), spec, p.x + Math.cos(p.a) * x - Math.sin(p.a) * y, p.y + Math.sin(p.a) * x + Math.cos(p.a) * y, a, p.spec.topH != null ? p.spec.topH + 0.002 : p.z1, { role: 'order tablet', on: p, sure: true, group: p.group }); if (q) q.must = true; };
    for (const p of L.pieces.slice()) {
      if (/^(kitchen|sushi) counter$/.test(p.role || '')) {
        const f = L.fp(p.spec), len = f.mx[0] - f.mn[0], n = Math.max(1, Math.round(len / 1.25)), busy = L.pieces.filter((q) => q.on === p).map((q) => [(q.x - p.x) * Math.cos(p.a) + (q.y - p.y) * Math.sin(p.a), S.wide(q.spec)]);
        for (let i = 0; i < n; i++) { const x0 = f.mn[0] + (len * (i + 0.5)) / n, x = [0, 0.15, -0.15, 0.3, -0.3, 0.42, -0.42].map((d) => x0 + d).find((v) => v > f.mn[0] + 0.2 && v < f.mx[0] - 0.2 && busy.every(([b, bw]) => Math.abs(b - v) > (bw + w) / 2 + 0.05)); if (x != null) put(p, x, f.mn[1] + 0.24); }
      } else if (/^(booth )?table$/.test(p.role || '')) put(p, 0, 0);
    }
  };

  // ---- step 8: lamps, walls, the rest ------------------------------------------------------------------------
  const lights = (S) => {
    const { L, plan, H, mood } = S, look = S.opt.look || (S.region === 'jp' ? 'jp-urban' : 'suburban'), roll = (kind, forms, dims) => L.roll('light', look, F.lightFix(kind, look, forms), dims);
    const hang = (...q) => S0.hang(S, ...q);
    // over each bar, a row of one lamp (mood.oneLamp: the only kind that hangs, over the tables too)
    const lamp = L.roll('ceiling', S.region === 'jp' ? 'izakaya' : 'tavern', { kind: [mood.lamp[0]], finish: mood.lamp[1] }, { h: Math.min(1.0, H - 2.15) });
    if (mood.paper && lamp.kind === 'lantern') lamp.colors = Object.assign({}, lamp.colors, { paper: mood.paper });
    for (const [area, run] of S.lamps || []) { if (!run) continue; const [p, q] = run, n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.3)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; hang(area, lamp, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0, 'lamp'); } }
    const spot = roll('downlight'), main = S.mood.track ? 'track' : S.mood.dark ? S.pick(['downlight', 'track']) : S.pick(['downlight', 'pendant', S.moodId === 'modern' || S.moodId === 'shot' ? 'track' : 'pendant']), even = roll(main, null, main === 'pendant' ? { h: Math.min(1.0, H - 2.15) } : main === 'track' ? { h: 0.28 } : null), gen = mood.oneLamp ? S.pick([lamp, spot]) : even, batten = roll('batten', ['tubes', 'wrap']), bulk = roll('bulkhead', ['oval']);
    const fx = mood.fixture, fk = fx && (S.pick(fx.kinds.filter((k) => k !== 'chandelier' || H > 2.9)) || 'pendant'), fancy = fx && L.roll('light', look, Object.assign(F.lightFix(fk, look, fk === 'chandelier' ? ['arms', 'globes', 'candle', 'drumshade', 'metal'] : ['globe', 'schoolhouse', 'opal', 'cylinder', 'bell', 'cone']), { finish: fx.finish }, fx.temp ? { temp: fx.temp, glow: ['white'] } : {}), { h: Math.max(0.5, Math.min(0.9, H - 2.2)) });
    // (a workshop's floor: big shades or long tubes, one kind all over it, up under its roof)
    const works = S.def.works ? S.pick([L.roll('light', null, { kind: ['batten'], form: ['tubes'], temp: ['neutral'] }, { w: 2.4 }), L.roll('light', null, { kind: ['pendant'], form: ['dome'], temp: ['neutral'], finish: mood.lamp[1] }, { w: 0.6, d: 0.6, h: Math.max(0.5, Math.min(1.2, H - 3.2)) })]) : null;
    const NUDGE = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]];
    for (const a of plan.areas) {
      if (a.inset) continue;
      const w = a.rect[2] - a.rect[0], d = a.rect[3] - a.rect[1], big = w * d > 9, sing = a.kind === 'singing room', dance = a.kind === 'dance floor', staff = R.AREAS[a.kind].walled && !guests(a.kind), low0 = R.AREAS[a.kind].big || a.kind === 'mat floor', step = dance ? 3.6 : a.kind === 'front desk' || a.kind === 'waiting' ? 1.7 : R.AREAS[a.kind].works ? 3.2 : staff ? 2.7 : 2.3, l = dance ? [] : works && R.AREAS[a.kind].works ? [works, bulk, spot] : low0 ? [spot] : a.kind === 'front desk' ? [spot] : staff ? (sing || a.kind === 'hall' || a.kind === 'restroom' ? [spot] : big ? [batten, bulk, spot] : [bulk, spot]) : a.kind === 'bar' || a.kind === 'order counter' || (mood.oneLamp && (S.lamps || []).some((q) => q[0] === a)) ? [spot] : [gen, spot]; // (nothing hung before the menu)
      if (fancy && !staff && !low0 && a.kind !== 'bar') {
        const far = fk === 'chandelier' ? 3.8 : 2.6, mx = Math.max(1, Math.round(w / far)), my = Math.max(1, Math.round(d / far));
        for (let i = 0; i < mx; i++) for (let j = 0; j < my; j++) { const x = a.rect[0] + (w * (i + 0.5)) / mx, y = a.rect[1] + (d * (j + 0.5)) / my; for (const [u, v] of NUDGE) if (hang(a, fancy, x + u, y + v, 0, 'light')) break; }
        if (fk === 'troffer') continue; // (panels in the ceiling: all its light)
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
  oneGame['fixings bar'] = wallGame('fixings bar'); oneGame['sample case'] = wallGame('sample case'); oneGame['soft serve'] = wallGame('soft serve');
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
    if (trades(S.def)) return tradesRest(S);
    if (S.def.works === true) return yardRest(S);
    if ((S.def.shop || house(S) || sells(S) === 'theater') && sells(S)) return sellRest(S);
    if (S.def.shop) return antiqueShop(S) ? antiqueRest(S) : shopRest(S); // (its own have their places)
    if (S.def.office) return agency(S) ? officeRest(S) : bankRest(S);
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
    if (R.calls(S.def) || house(S) || sells(S) === 'theater') return;
    for (const a of S.plan.areas) {
      if (a.inset || a.room || R.AREAS[a.kind].open) continue;
      if (['front desk', 'waiting', 'coat check'].includes(a.kind)) { if (S.waits !== a.id) benches(S, a, 6); S.waits = a.id; }
      if (a.kind === 'coat check') continue;
      if (ARCADE.has(a.kind)) for (const s of (S.sets2 || {})[a.id] || []) spread(S, a, s, 0.9, { loose: true, max: s.max || 12 });
      // (nowhere to eat in: a bench or two to wait on, never tables)
      if (a.kind === 'order counter' && !S.plan.areas.some((q) => ['dining', 'long tables', 'booths', 'tables'].includes(q.kind))) { if (S.waits !== a.id) benches(S, a, 1 + Math.floor((S.W * S.D) / 60)); S.waits = a.id; continue; }
      if (serves(S) && !['bar', 'lounge'].includes(a.kind)) { const s = setsFor(S, a, false), b = [a.rect[0] + 0.06, a.rect[1] + 0.06, a.rect[2] - 0.06, a.rect[3] - 0.06]; spaced(S, (g) => { for (const q of [s[1], s[0]]) for (const [x, y, turn] of pairs(S, b, q, g, [])) q.put(x, y, turn); }, [gap, 0.75]); continue; }
      if (['lounge', 'vip', 'front desk', 'waiting'].includes(a.kind)) { const s = clubs(S, a), b = [a.rect[0] + 0.06, a.rect[1] + 0.06, a.rect[2] - 0.06, a.rect[3] - 0.06]; for (const [x, y, turn] of pairs(S, b, s, gap + 0.1, [])) s.put(x, y, turn); continue; }
      const sets = setsFor(S, a, true), b = [a.rect[0] + 0.06, a.rect[1] + 0.06, a.rect[2] - 0.06, a.rect[3] - 0.06];
      for (const s of [sets[1], sets[0]]) for (const [x, y, turn] of pairs(S, b, s, gap, [])) s.put(x, y, turn);
    }
  };
  // wall lamps with a hand's width and more to the frames and the windows beside them: the rest go
  const thinLamps = (S) => {
    const lamp = (p) => p.role === 'wall sconce', near = (p, r, by) => p.rect[0] - by < r[2] && p.rect[2] + by > r[0] && p.rect[1] - by < r[3] && p.rect[3] + by > r[1], { L, plan, W, D } = S;
    const panes = (plan.windows || []).map((w) => ({ front: [w.a, 0, w.b, 0.1], back: [w.a, D - 0.1, w.b, D], left: [0, w.a, 0.1, w.b], right: [W - 0.1, w.a, W, w.b] }[w.wall]));
    for (let i = L.pieces.length - 1; i >= 0; i--) { const p = L.pieces[i]; if (!lamp(p) || L.pieces.filter((q) => lamp(q) && q.area === p.area).length < 3) continue; if (panes.some((r) => r && near(p, r, 0.22)) || L.pieces.some((q) => q !== p && q.hung && q.rect && !lamp(q) && q.role !== 'light' && q.role !== 'exit sign' && (q.z1 || 9) > 1.35 && (q.z0 || 0) < 2.1 && near(p, q.rect, 0.2))) L.pieces.splice(i, 1); }
  };
  const decor = (S) => {
    if (S.mood.under) return; // (nothing grows or hangs under the ground floor)
    const { L, plan, mood, H } = S, st = F.families.walldecor.styles[mood.decor[0]] ? mood.decor[0] : null, open = plan.areas.filter((a) => !a.inset && (!a.room || a.kind === 'hall' || a.kind === 'singing room' || guests(a.kind)));
    const look = S.opt.look || (S.region === 'jp' ? 'jp-urban' : 'suburban');
    // a mat at the door
    if (!S.def.inner) { const d = plan.doors[0], m = L.roll('floorkit', look, { kind: ['mat'], mat: ['entry'] }, { w: Math.min(1.5, d.w + 0.2) }), f = L.fp(m); S.put(null, m, d.x, 0.12 - f.mn[1], 0, 0, { role: 'mat', free: true }); }
    // plants in the corners left
    let plants = 0;
    const plant = [0, 1].map(() => { let q; for (let k = 0; k < 6; k++) { q = L.roll('plant', look, { mount: ['floor'] }); if (!mood.rich || !/cact|succ|agave|saguaro|barrel|prickly|column/.test(JSON.stringify(q))) break; } return q; });
    for (const a of S.shuffle(open.filter((q) => !q.room))) for (const g of S.shuffle(S.walls(a, false))) for (const u of [g.a + 0.3, g.b - 0.3]) { if (plants > 1 + (S.W * S.D) / 90 || ['mat floor', 'gym floor', 'auditorium seating', 'school stage', 'team lockers', 'band floor'].includes(a.kind) || (sells(S) === 'deli' && plan.staff.some((q) => over(q, S.rect(g, u - 0.3, u + 0.3, 0.02, 0.62))))) continue; const sp = plant[plants % 2], r = S.rect(g, u - 0.3, u + 0.3, 0.02, 0.62); if (openFor(S, a.rect, r, 0.08) && S.onWall(a, g, u, sp, { role: 'plant' })) plants++; }
    // the walls: something every couple of metres, each kind in turn
    const framed = (a, g) => {
      if (!a.finish || !a.finish.trim || a.finish.trim.frames == null) return null;
      const cut = [...plan.doors.map((d) => [d.wall === 'inner' ? (g.ax ? d.at[0] : d.at[1]) : d.x, d.w]).flatMap(([c, w]) => [c - w / 2, c + w / 2]), ...plan.windows.flatMap((w) => [w.a, w.b])], end = (u, s) => { for (const m of [0.1, 0.05]) if (cut.some((c) => Math.abs(c - (u - s * m)) < 0.003)) return u - s * m; return u; };
      const p = end(g.a, 1), q = end(g.b, -1), n = Math.max(1, Math.round((q - p) / 1.25)), c = (q - p) / n;
      return c > 0.7 ? { w: c - 0.34, at: Array.from({ length: n }, (_, i) => p + c * (i + 0.5)) } : null;
    };
    let i = 0, clocks = 0;
    // (no neon sign twice while there are others)
    const signs = new Set(), unlit = (q) => { if (q.kind !== 'neon') return q; const l = F.families.walldecor.slots.neon, k = l.indexOf(q.neon); if (signs.size >= l.length) signs.clear(); for (let j = 0; j < l.length; j++) { const v = l[(k + j) % l.length]; if (!signs.has(v)) { signs.add(v); return Object.assign({}, q, { neon: v }); } } return q; };
    // (neon: five signs at most, at spots rolled from all its walls, hung before the rest; pictures and the like take the others)
    const NEONS = 5, lit = mood.decor[1].filter((k) => k === 'neon').length, dull = mood.decor[1].filter((k) => k !== 'neon'), bare = lit && !dull.includes('frame') ? ['frame', ...dull, 'frame'] : dull;
    const kinds = S.shuffle(lit ? bare : mood.decor[1]), others = kinds.filter((k) => k !== 'clock'), taken = new Set(), spots = [];
    const sung = lit > 0, wallsFor = (each) => { for (const a of open) if (a.kind !== 'sauna') for (const g of S.walls(a)) each(a, g); };
    const wall = (a, g, spot) => {
      if (a.kind === 'hall' && g.len < 1.2) return;
      if (/^(small studio|black box|backstage|props and costumes|scene shop)$/.test(a.kind)) return;
      // (a country club's: the course in oils, old prints and charts in turn, no two side by side alike)
      // (a school's: a clock in each room, pinboards where there is wall)
      if (atSchool(S)) { if (/^(shower room|gym floor|school stage|auditorium seating)$/.test(a.kind)) return; if (clocks++) return; const sp = L.roll('walldecor', st, { kind: ['clock'] }), f = L.fp(sp); for (const u of range(g.a + 0.5, g.b - 0.5, 0.3)) if (S.onWall(a, g, u, sp, { role: 'decor', z: Math.min(H - 0.12 - f.mx[2], 2.3 - f.mn[2]), off: 0, hung: true, free: true })) return true; clocks = 0; return; }
      if (R.clubby(S.def)) {
        if (/^(shower room|locker bays|bag racks|chair store|club cleaning|sail racks|spars and rigging|wet gear room|dock carts|gear hall)$/.test(a.kind)) return;
        const n = Math.max(1, Math.floor(g.len / 2.1)); let any = false;
        for (let k = 0; k < n; k++) { if (taken.has(a.id + g.side + g.base.toFixed(2) + g.a.toFixed(2) + k)) continue; const c = g.len / n, sp = i++ % 2 ? oldPrint(S, i) : art1(S, Math.min(0.62 + 0.12 * (i % 4), Math.max(0.62, c - 0.2))), f = L.fp(sp), z = Math.min(H - 0.15 - f.mx[2], 1.6 - (f.mx[2] - f.mn[2]) / 2 - f.mn[2]); if (S.wide(sp) > g.len - 0.12) continue; for (const dx of [0, 0.35, -0.35]) { const u = g.a + c * (k + 0.5) + dx, w = S.wide(sp) / 2; if (u - w < g.a + 0.06 || u + w > g.b - 0.06) continue; if (S.onWall(a, g, u, sp, { role: 'decor', z, off: 0, hung: true, free: true, gap: 0.1 })) { any = true; break; } } }
        return any;
      }
      if (a.kind === 'mat floor') return;
      if (sells(S) === 'dojo' && ['heavy bags', 'weights corner', 'sparring ring'].includes(a.kind)) { const bn = S.make('school banners', null), f = L.fp(bn), k = Math.floor(g.len / Math.max(S.wide(bn) + 0.5, 2.6)) || (g.len > S.wide(bn) + 0.4 ? 1 : 0); for (let j = 0; j < k; j++) S.onWall(a, g, g.a + (g.len * (j + 0.5)) / k, stocked(bn, nth(S)), { role: 'school banners', z: Math.min(H - 0.12 - f.mx[2], 1.85 - f.mn[2]), off: 0.004, hung: true, free: true }); return; }
      if (S.def.shop && sells(S) === 'art') return; // (its pictures are what it sells)
      if (a.kind === 'singing room' && (g.side === a.screen || g.len < 1)) return;
      if (['order counter', 'kitchen counter', 'sushi counter', 'horseshoe counter'].includes(a.kind) && plan.staff.some((r) => over(r, S.rect(g, g.a, g.b, 0, 0.3)))) return; // (the wall behind the counter: its staff's)
      if (R.AREAS[a.kind].works && g.len < 2.4) return; // (a workshop's walls are its racks')
      const n = a.kind === 'singing room' || R.AREAS[a.kind].big || R.AREAS[a.kind].works ? 1 : Math.max(1, Math.floor(g.len / (S.antiques ? 1.2 : 1.9)));
      if (spot === 'list') { if (a.kind !== 'hall' && a.kind !== 'singing room') for (let k = 0; k < n; k++) spots.push([a, g, k]); return; }
      let hung = false;
      for (let k = 0; k < n; k++) {
        if (spot != null ? k !== spot : taken.has(a.id + g.side + g.base.toFixed(2) + g.a.toFixed(2) + k)) continue;
        const kind = spot != null ? 'neon' : a.kind === 'concert stage' && kinds[i % kinds.length] === 'menuboard' ? (i++, 'frame') : S.antiques && a.kind !== 'hall' && kinds[i % kinds.length] === 'frame' ? (i++, 'old print') : a.kind === 'hall' ? 'frame' : a.kind === 'singing room' ? (sung && (i++ + k) % 2 ? 'neon' : 'frame') : ((q) => ((q === 'clock' || (agency(S) && q !== 'frame')) && others.length && clocks++ ? (agency(S) ? 'frame' : others[i % others.length]) : q))(kinds[i++ % kinds.length]), sp = kind === 'old print' || (S.antiques && kind === 'frame') ? oldPrint(S, i + k) : kind === 'frame' && agency(S) ? homePic(S, { w: 0.66 + 0.1 * ((i * 7 + k) % 4), h: 0.56 }) : kind === 'mirror' ? L.roll('wallkit', null, { kind: ['mirror'] }) : unlit(L.roll('walldecor', st, { kind: [kind] })), f = L.fp(sp), h = f.mx[2] - f.mn[2], z = Math.min(H - 0.15 - f.mx[2], (kind === 'neon' || kind === 'tv' || kind === 'clock' || kind === 'head' ? 2.15 : 1.6) - f.mn[2] - (kind === 'frame' || kind === 'old print' || kind === 'mirror' || kind === 'menuboard' ? h / 2 : 0));
        // (hung within the wall's own frames, where it has them: the frames run between openings, as the shell cuts them)
        const mid = framed(a, g);
        if (mid) { const u = mid.at[Math.floor(((k + 0.5) * mid.at.length) / n)], q = S.wide(sp) > mid.w ? S.size(sp, { w: mid.w }) : sp; if (S.wide(q) <= mid.w + 0.02 && u - S.wide(q) / 2 > g.a + 0.04 && u + S.wide(q) / 2 < g.b - 0.04) hung = !!S.onWall(a, g, u, q, { role: 'decor', z, off: 0, hung: true, free: true }) || hung; continue; }
        for (const dx of [0, 0.35, -0.35, 0.7, -0.7]) { const u = g.a + (g.len * (k + 0.5)) / n + dx; if (u - S.wide(sp) / 2 < g.a + 0.08 || u + S.wide(sp) / 2 > g.b - 0.08) continue; if (S.onWall(a, g, u, sp, { role: 'decor', z, off: 0, hung: true, free: true })) { hung = true; break; } }
      }
      return hung;
    };
    if (lit) { wallsFor((a, g) => wall(a, g, 'list')); let left = Math.min(NEONS, Math.max(1, Math.round((spots.length * lit) / mood.decor[1].length))); for (const [a, g, k] of S.shuffle(spots)) if (left > 0 && wall(a, g, k)) { taken.add(a.id + g.side + g.base.toFixed(2) + g.a.toFixed(2) + k); left--; } }
    wallsFor((a, g) => wall(a, g));
    // the doors' signs, on their latch side
    const jp = S.region === 'jp';
    for (const d of plan.doors) {
      if (d.wall !== 'inner' || d.fixed || !['restroom', 'office', 'staff', 'kitchen', 'utility'].includes(d.kind)) continue;
      const from = plan.areas.find((a) => a.id === d.from); if (!from || /^meeting room/.test(d.into || '')) continue;
      const w = plan.walls[d.wi], ax = w.x1 - w.x0 >= w.y1 - w.y0, sp = L.roll('sign', jp ? 'jp' : 'us', Object.assign({ mount: ['flat'] }, d.kind === 'restroom' ? { kind: ['restroom'], pict: [jp ? 'pair' : 'allgender'] } : d.kind === 'office' ? { kind: ['office'] } : { kind: ['staff'] }, jp ? { braille: ['none'] } : {})), f = L.fp(sp);
      for (const s of d.hinge === 'end' ? [-1, 1] : [1, -1]) { const u = d.x + s * (d.w / 2 + 0.38), g = S.walls(from).find((q) => q.ax === ax && Math.abs(q.base - (ax ? d.at[1] : d.at[0])) < 0.1 && u - 0.15 > q.a && u + 0.15 < q.b); if (g && S.onWall(from, g, u, sp, { role: 'door sign', z: 1.5 - (f.mn[2] + f.mx[2]) / 2, off: 0, hung: true, free: true })) break; }
    }
  };

  // ---- all of it -----------------------------------------------------------------------------------------
  // what a place is still without: an area's needs, the type's own must-haves, seats nobody can reach
  V.lacks = (plan, def) => {
    const out = [], has = (o, a) => plan.pieces.some((p) => p.role === o && (!a || p.area === a.id));
    for (const a of [...plan.areas, ...(plan.insets || [])]) { if ((a.inset && !a.on) || a.part) continue; const A = R.AREAS[a.kind]; if ((a.kind === 'dining' || a.kind === 'tables') && ['table', 'high table', 'booth table'].some((o) => has(o, a))) continue; for (const o of A.needs) if (!has(o, a)) out.push(`${a.id}: no ${o}`); if (a.kind === 'games' && !A.may.some((o) => has(o, a))) out.push(`${a.id}: no game`); if (a.kind === 'sitting area' && !has('sofa', a) && !has('club chair', a)) out.push(`${a.id}: nothing to sit on`); }
    for (const o of def.must || []) if (!has(o)) out.push(`no ${o}`);
    // (a drive-through window always has its station inside)
    if ((plan.windows || []).some((w) => w.drive) && plan.areas.some((a) => (R.AREAS[a.kind] || {}).drives || (R.AREAS[a.kind] || {}).hands) && !has('drive-up window')) out.push('no drive-up window');
    // (listings its windows always have: in every one on the street)
    if ((def.extras || {})['window listings'] === 1) for (const w of V.bareWindows(plan)) out.push(`no listings in the front window at ${w.a.toFixed(1)}`);
    for (const o in FLIERS) if ((def.extras || {})[o] === 1 && !has(o) && clearPanes(plan).some((w) => w.b - w.a >= 0.75 && w.head - Math.max(w.sill, CARDLOW) > 0.8)) out.push('no fliers in the front window');
    if ((def.extras || {})['show posters'] === 1) if (V.bareWindows(plan, 'show posters').length && !has('show posters')) out.push('no posters in the front window');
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
    // (a museum's hall two floors high: glass over it, white bars between the panes; its shop and café lit for the height)
    if (sells(S) === 'museum' && S.H > 6.5) for (const a of plan.areas) if (a.finish) Object.assign(a.finish, { ceiling: 0xb4d3e2, laylight: true });
    if (opt.of === 'museum' && !def.inner && S.H > 3.6) for (const a of plan.areas) if (a.finish && a.finish.light) a.finish.light = Object.assign({}, a.finish.light, { gain: a.finish.light.gain * 1.5 });
    if ((def.extras || {})['window listings'] === 1) windowCards(S);
    if ((def.extras || {})['show posters'] === 1) showPosters(S);
    for (const o in FLIERS) if ((def.extras || {})[o] === 1) showPosters(S, o, FLIERS[o]);
    if ((def.extras || {})['phone window poster'] && S.rnd() < def.extras['phone window poster']) windowPoster(S, 'phone window poster');
    // (a shop with no back room: the panel has its wall once the counter stands, before the shelves take them all)
    const table = ['tabletop', 'paintclass', 'pottery', 'cards', 'comics', 'phones', 'nails', 'artstore'].includes(sells(S)), early = (WARES[sells(S)] || table) && !plan.areas.some((a) => ['storage', 'utility', 'office', 'kitchen', 'break room'].includes(a.kind));
    for (const kind of [...ORDER.slice(0, FIRST), '+', ...ORDER.slice(FIRST)]) {
      if (early && kind === (table ? 'trading cards' : 'tasting bar')) plan.areas.filter((q) => !q.room && !q.inset).some((a) => panel(S, a));
      if (kind === 'customer lounge' && !plan.areas.some((a) => a.kind === 'storage') && plan.areas.some((a) => a.kind === kind)) [...plan.areas.filter((q) => q.kind === 'office'), ...plan.areas.filter((q) => !q.room && !q.inset)].some((a) => panel(S, a)); // (before its sofas and tires take the walls)
      if (kind === '+') { always(S); if (!house(S) && !(sinkFirst(S) && plan.areas.some((a) => a.kind === 'utility')) && !plan.areas.some((a) => a.kind === 'storage')) for (const a of [...plan.areas.filter((q) => ['utility', 'office', 'kitchen', 'break room'].includes(q.kind)), ...(def.office ? plan.areas.filter((q) => ['hall', 'private office', 'copy corner'].includes(q.kind)) : []), ...plan.areas.filter((q) => !q.room && !q.inset)]) if (panel(S, a)) break; } else for (const a of plan.areas) if (a.kind === kind && (!a.inset || a.on) && !a.part) if (!((S.food && SERVED[kind]) || DO[kind])(S, a)) { if (opt.quick && (def.areas.some((q) => q.must && q.type === kind) || (def.spares && ['checkout', 'reception'].includes(kind)))) return null; failed.push(a.id); }
    }
    // (no room for the panel among the stores: another staff room's wall)
    for (const a of [...plan.areas.filter((q) => ['utility', 'office', 'kitchen', 'break room'].includes(q.kind)), ...(def.office ? plan.areas.filter((q) => ['hall', 'private office', 'copy corner'].includes(q.kind)) : []), ...plan.areas.filter((q) => !q.room && !q.inset)]) if (panel(S, a)) break;
    // (a games corner nothing fits, a lounge too tight: tables there)
    for (const id of failed.slice()) { const a = plan.areas.find((q) => q.id === id); if (!['games', 'lounge', 'vip', 'coat check'].includes(a.kind)) continue; if (house(S)) { a.kind = 'foyer'; if (foyerOf(S, a)) failed.splice(failed.indexOf(id), 1); continue; } a.kind = 'tables'; if (tables(S, a)) failed.splice(failed.indexOf(id), 1); }
    for (const id of failed.slice()) { const a = plan.areas.find((q) => q.id === id); if (a.kind !== 'zashiki') continue; a.kind = 'dining'; if (tables(S, a)) failed.splice(failed.indexOf(id), 1); }
    // (a counter and nothing else: a small bar whose tables find no floor is all bar)
    for (const a of plan.areas) if (['tables', 'dining'].includes(a.kind) && S.W * S.D < 45 && !L.pieces.some((p) => p.area === a.id && p.set)) { const b = plan.areas.find((q) => q.kind === 'bar' && !q.part && q.layout); if (b && !L.pieces.some((p) => p.area === a.id && p.role === 'booth table')) { a.kind = 'bar'; a.part = b.id; } }
    for (const a of S.plan.areas) if (a.kind === 'lounge' && !a.inset) rugs(S, a);
    extras(S);
    fill(S);
    // (tables too close to be got to go again, and others stand there further apart)
    if (prune(S)) { fill(S, 0.85); prune(S); }
    I.exitSigns(L, plan.room, plan.doors, plan.rooms);
    for (const p of L.pieces) if (p.role === 'exit sign') p.zone = Math.max(0, plan.rooms.findIndex((r, i) => i && p.x > r.rect[0] && p.x < r.rect[2] && p.y > r.rect[1] && p.y < r.rect[3]));
    tablets(S);
    lights(S);
    decor(S);
    thinLamps(S);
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
  // a club's gallery hall by itself: any rectangle, doors wherever they are on its four walls (wall: front/back/left/
  // right, or s/n/w/e as drawn: s is the front, y 0; x along that wall from its low end). The same shape as V.furnish.
  const HALLWALL = { s: 'front', n: 'back', w: 'left', e: 'right', south: 'front', north: 'back', west: 'left', east: 'right' };
  V.HALL = { id: 'club-hall', label: 'Gallery hall', within: ['golf-clubhouse', 'yacht-club'], replaces: 'shop', inner: true, signs: [], areas: [{ type: 'gallery hall', must: true }], must: [], moods: 'clublobby', extras: {}, restroom: 0, style: { light: 'warm', floor: ['wood-strip', 'parquet', 'carpet'], wood: ['walnut', 'honey', 'natural'] } };
  // (a school's: lockers and pinboards)
  V.SCHOOLHALL = { id: 'school-hall', label: 'School hall', within: ['civic-school'], replaces: 'shop', inner: true, signs: [], areas: [{ type: 'school hall', must: true }], must: [], moods: 'schoolroom', extras: {}, restroom: 0, style: { light: 'bright', floor: ['vct', 'terrazzo'], wood: ['honey', 'maple', 'natural'] } };
  // (a museum's: panels, benches and a case or two)
  V.MUSEUMHALL = { id: 'museum-hall', label: 'Museum hall', within: ['civic-museum'], replaces: 'shop', inner: true, signs: [], areas: [{ type: 'museum hall', must: true }], must: [], moods: 'museumhall', extras: {}, restroom: 0, style: { light: 'bright', floor: ['terrazzo', 'wood-strip'], wood: ['natural', 'honey', 'walnut'] } };
  // (a police station's: boards, maps and the wall of honor)
  V.POLICEHALL = { id: 'police-hall', label: 'Station hall', within: ['civic-police-station'], replaces: 'shop', inner: true, signs: [], areas: [{ type: 'station hall', must: true }], must: [], moods: 'policework', extras: {}, restroom: 0, style: { light: 'bright', floor: ['vct', 'terrazzo'], wood: ['honey', 'walnut', 'natural'] } };
  // (a fire station's: the crew's notices, the cross and the map of its streets)
  V.FIREHALL = { id: 'fire-hall', label: 'Crew hall', within: ['civic-fire-station'], replaces: 'shop', inner: true, signs: [], areas: [{ type: 'crew hall', must: true }], must: [], moods: 'policework', extras: {}, restroom: 0, style: { light: 'bright', floor: ['vct', 'terrazzo'], wood: ['honey', 'walnut', 'natural'] } };
  // (a rest area's: notices, water to drink; a truck stop's: where a driver waits for a shower)
  V.RESTHALL = { id: 'rest-hall', label: 'Hall', within: ['rest-area', 'service-plaza', 'truck-stop'], replaces: 'shop', inner: true, signs: [], areas: [{ type: 'rest hall', must: true }], must: [], moods: 'roadfront', extras: {}, restroom: 0, style: { light: 'bright', floor: ['terrazzo', 'tile', 'vct'], wood: ['honey', 'natural', 'maple'] } };
  V.SHOWERHALL = Object.assign({}, V.RESTHALL, { id: 'shower-hall', signs: ['SHOWERS'] });
  // (under the ground floor: pipes overhead)
  V.CELLARHALL = { id: 'cellar-hall', label: 'Basement hall', within: ['civic-police-station', 'civic-fire-station', 'civic-museum'], replaces: 'shop', inner: true, signs: [], areas: [{ type: 'basement hall', must: true }], must: [], moods: 'underworks', extras: {}, restroom: 0, style: { light: 'bright', floor: ['sealed-concrete', 'polished-concrete'], wood: ['honey', 'walnut', 'natural'] } };
  V.hall = (o) => {
    const def = o.of === 'cellar' ? V.CELLARHALL : o.of === 'school' ? V.SCHOOLHALL : o.of === 'museum' ? V.MUSEUMHALL : o.of === 'police' ? V.POLICEHALL : o.of === 'fire' ? V.FIREHALL : o.of === 'rest' ? V.RESTHALL : o.of === 'showers' ? V.SHOWERHALL : V.HALL, kind = def.areas[0].type;
    const doors = (o.doors || []).map((d) => ({ wall: HALLWALL[d.wall] || d.wall || 'front', x: d.x, w: d.w || 1, leaves: 1, open: 'none' })), rnd = C.rng(((o.seed || 1) >>> 0) * 131 + 7), W = o.W, D = o.D; if (!doors.length) doors.push({ wall: D >= W ? 'front' : 'left', x: Math.min(W, D) / 2, w: 1, leaves: 1, open: 'none', made: true });
    let best = null;
    for (let k = 0; k < 6; k++) {
      const seed = ((o.seed || 1) + k * 7907) >>> 0, plan = { type: def.id, venue: def.id, seed, room: { W, D, region: o.region || 'us' }, doors: doors.map((d) => Object.assign({}, d)), windows: (o.windows || []).map((w) => Object.assign({}, w)), walls: [], rooms: [{ kind, rect: [0, 0, W, D] }], areas: [{ id: kind, kind, rect: [0, 0, W, D], room: 0 }], ways: [], keep: o.keep || [] };
      const p = V.furnish(plan, def, { seed, H: o.H, look: o.look || 'urban', mood: o.mood, layout: Math.floor(rnd() * 3) }); if (!p) continue;
      p.pieces = p.pieces.filter((q) => q.role !== 'exit sign' && q.role !== 'mat'); p.doors.forEach((d) => { d.kind = 'opening'; d.glass = false; }); p.doors = p.doors.filter((d) => !d.made); p.problems = (p.problems || []).filter((q) => !/exit sign/.test(q)); p.wrong = p.problems.slice();
      if (!best || p.wrong.length < best.wrong.length) best = p; if (!p.wrong.length) break;
    }
    return best;
  };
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
      // (a closet its sink won't fit: the sink stands in the storeroom, js/venue-rules.js areasFor)
      if (def.spares && !d.noCloset && p.wrong.some((e) => e.rule === 'needs' && /^utility/.test(e.what)) && lacking.set('closet', (lacking.get('closet') || 0) + 1).get('closet') >= 3) d = Object.assign({}, d, { noCloset: true });
      const out = d.areas.filter((a) => !a.must && lacking.get(a.type) >= 3);
      return out.length ? Object.assign({}, d, { areas: d.areas.filter((a) => !out.includes(a)) }) : d;
    };
    let others = null;
    const go = (d, n, turns, stage) => {
      for (let i = 0; i < n && !hopeless; i++, k++) {
        const seed = ((opt.seed || 1) + k * 7907) >>> 0, c = (others && others()) || C.carve(small && k > 3 && k % 2 ? bare : d, space, { seed, avoid: k < (space.W * space.D < R.ONEWAY ? 3 : tries / 2) ? kin : [] });
        if (!c) { if (++none >= 3 && !some) hopeless = true; continue; } // (carving drops what it can by itself: no plan three times over, none at all)
        some = true; if (c.spare) { others = c.spare; delete c.spare; }
        for (let t = 0; t < turns; t++) {
          // (a chain's big store takes a second or more a try: one that can't have what it must is left there)
          const p = V.furnish(c, d, Object.assign({}, opt, { near, seed: (seed + t * 104729) >>> 0, quick: !!best && !!(def.last || def.spares) && space.W * space.D >= 100 })); if (!p && def.spares) break; if (!p) { made++; lacking.set('must', (lacking.get('must') || 0) + 1); if (made >= 12 && lacking.get('must') >= made) hopeless = true; continue; }
          p.wrong = K.rules(p, d); p.card = K.card(p, d); p.unlike = K.unlike(p.card, near); p.tried = k + 1; p.stage = stage;
          const v = p.wrong.length * 100 + p.unlike.length;
          if (p.wrong.length) { const was = d; d = learn(d, p); if (d !== was) others = null; }
          if (!best || v < best.v) best = { v, p };
          if (!v || (best.v < 100 && k >= tries / 2)) return true;
          // (nothing wrong but the arrangement itself: furnishing it again won't help)
          if (p.wrong.length === 0 && p.unlike.every((u) => u.rule === 'arrangement')) break;
          if (def.spares && p.wrong.some((e) => e.rule === 'needs')) break; // (nor where the counter has no room to stand)
        }
      }
      return best && best.v < 100 && k >= tries / 2;
    };
    if (!go(def, tries, 2, 'whole')) for (let n = 1; n <= spare; n++) if (go(less(def, n), n === spare ? 4 : 2, 1, n === spare ? 'must-haves' : 'fewer areas')) break;
    return best && best.p;
  };
})();
