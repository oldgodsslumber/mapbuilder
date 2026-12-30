// The builder's steps 4 and 5 (VENUE_ENGINE_PLAN.md): the areas of one place, and its space divided
// into them. Data in, data out: no page, no furniture catalog. Every size, spacing and access rule is
// js/venue-rules.js's; nothing here knows a bar from a bank.
//
// C.carve(def, space, opt): space {W, D, region, door: {x, w}, windows, backAt?} (the room's frame: x
// along the front, y in; js/interior-kinds.js K.roomBox), opt {seed, avoid: [signatures of the places
// beside it]}. Out, in js/interiors.js's own form:
//   {room, rooms: [{id, kind, rect}] (0 the open floor; the rest walled), walls, doors, windows,
//    areas: [{id, kind, room, rect, inset?, part?}] (the pieces, tiling the floor; an inset lies on
//    another; a part is more floor of the area it names, round a corner),
//    ways: [rects kept clear to walk], plan: how it is divided, sig, dropped: [areas left out]}
// or null when not even what it must have fits.
//
// It tries many divisions, throws out every one that breaks a rule, and rolls among the best few.
// C.build(space, cells) makes walls, doors and ways from areas already drawn (each {type, rect},
// tiling the floor), so a hand-drawn division takes the same path as a rolled one.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = (G.MB = G.MB || {}), R = MB.venueRules;
  const C = (MB.venueCarve = {});
  const T = (C.WALL_T = 0.12), EPS = 1e-6;
  const rd = (v) => Math.round(v * 1000) / 1000, snap = (v) => Math.round(v * 20) / 20;
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  C.rng = rng;
  const areaOf = (r) => (r[2] - r[0]) * (r[3] - r[1]);
  const shuffled = (l, rnd) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const typeOf = (c) => R.AREAS[c.type];
  // (every kind of open floor: listed once, not for every room of every try)
  const rankOf = new WeakMap(), rankIn = (l, k) => { let m = rankOf.get(l); if (!m) { m = new Map(); for (let i = l.length - 1; i >= 0; i--) m.set(l[i], i); rankOf.set(l, m); } const i = m.get(k); return i === undefined ? -1 : i; }; // (l.indexOf(k), the list read once)
  let openList = null; const openKinds = () => openList || (openList = Object.keys(R.AREAS).filter((k) => !R.AREAS[k].walled && k !== 'entry'));

  // ---- step 4: the pieces, each with the floor it wants ----------------------------------------------
  // [{type, id, lo, hi, want, short, walled, must}]
  C.pieces = (def, space, rnd) => {
    const m2 = space.W * space.D, reg = space.region, out = [];
    for (const a of R.areasFor(def, m2, reg, rnd)) {
      const A = R.AREAS[a.type];
      for (let i = 0; i < a.n; i++) {
        const [lo, hi] = a.each || A.m2[reg], want = a.each ? (lo + hi) / 2 : Math.min(hi, Math.max(lo * 1.1, (a.share || A.share || 0) * m2));
        out.push(Object.assign({ type: a.type, id: a.n > 1 ? `${a.type}-${i + 1}` : a.type, lo: a.type === 'hall' ? 0 : lo, hi, want, short: (A.short || {})[reg] || 0, walled: !!A.walled, must: a.must }, a.type === 'kitchen' && a.share ? { serves: true } : {}, a.off ? { off: a.off } : {}, A.lies ? { lies: true } : {}, A.rooms ? { rooms: true } : {}));
      }
    }
    return out;
  };

  // (more floor than its open areas may fill: another of the kind that goes anywhere; never a second
  // counter that has to stand at the kitchen)
  const again = (p) => typeOf(p).at === 'any' && !typeOf(p).onto && !typeOf(p).once;
  const fillOut = (space, pieces) => {
    const out = pieces.slice(), open = () => out.filter((p) => !p.walled && p.type !== 'entry'), room = space.W * space.D - out.filter((p) => p.walled).reduce((s, p) => s + (p.want || 0), 0);
    for (let n = 2; n < 5 && open().length && open().reduce((s, p) => s + p.hi, 0) < room * 1.1; n++) { const p = open().find(again); if (!p) break; out.push(Object.assign({}, p, { id: p.type + '-more' + n, extra: true })); }
    return out;
  };

  // ---- step 5: dividing ------------------------------------------------------------------------------
  // a line's place moved beside the window or door it would meet at the outer walls it reaches (lo, hi:
  // does it reach the front or left one, the back or right one), or null
  // (asked again and again for the same few places while many divisions are tried: each worked out once)
  const met = new WeakMap();
  const beside = (space, side, u, lo, hi, h = T / 2) => {
    let M = met.get(space); if (!M || M.w !== space.windows || M.b !== space.backAt || M.d !== space.door.x || M.n !== space.windows.length) met.set(space, (M = { w: space.windows, b: space.backAt, d: space.door.x, n: space.windows.length, at: new Map() }));
    const key = ((Math.round(u * 1000) * 2 + (side === 'x' ? 1 : 0)) * 2 + (lo ? 1 : 0)) * 2 + (hi ? 1 : 0); if (h === T / 2 && Math.abs(u * 1000 - Math.round(u * 1000)) < 1e-9) { if (!M.at.has(key)) M.at.set(key, beside1(space, side, u, lo, hi, h)); return M.at.get(key); }
    return beside1(space, side, u, lo, hi, h);
  };
  const beside1 = (space, side, u, lo, hi, h) => {
    const doors = [{ wall: 'front', x: space.door.x, w: space.door.w }, ...(space.backAt != null ? [{ wall: 'back', x: space.backAt, w: 0.9 }] : []), ...(space.bays || []).map((b) => ({ wall: 'front', x: b.x, w: b.w }))];
    const walls = side === 'x' ? [lo && 'front', hi && 'back'] : [lo && 'left', hi && 'right'], ok = (v) => walls.every((w) => !w || R.wallOk(space.windows, doors, w, v - h, v + h));
    for (let k = 0; k < 40; k++) for (const v of [u - k * 0.05, u + k * 0.05]) if (ok(v)) return rd(v);
    return null;
  };
  // a rect cut in two, again and again, till each piece has its own: [{...piece, rect}]
  const cut = (rect, items, rnd, space) => {
    if (items.length === 1) return [Object.assign({}, items[0], { rect })];
    // (where the kitchen and its counter set the plan: the best shaped of a few ways to cut it)
    if (space.shaped) {
      // (plain loops, as below: tried thousands of times a place)
      const sum = (q) => { let s = 0; for (let i = 0; i < q.length; i++) s += q[i].want; return s; };
      const least = (q, o) => { let v = q.length === 1 && q[0].walled ? o / 3.4 : 0; for (let i = 0; i < q.length; i++) { const p = q[i], n = (p.part ? 0.9 : p.short || 0) + (p.walled ? T + 0.03 : 0); if (n > v) v = n; } return v; };
      const w = rect[2] - rect[0], d = rect[3] - rect[1], thin = (u, v, q) => { const s = Math.min(u, v), r = Math.max(u, v) / s; return q.length === 1 ? Math.max(0, r - 2.4) * 2 + (s < (q[0].short || 0) + (q[0].walled ? T : 0) ? 4 : 0) : Math.max(0, r - 3); };
      let best = null;
      for (let i = 0; i < 5; i++) {
        const l = shuffled(items, rnd), k = 1 + Math.floor(rnd() * (l.length - 1)), a = l.slice(0, k), b = l.slice(k), sA = sum(a), t0 = (sA / (sA + sum(b))) * (0.9 + 0.2 * rnd()), aX = least(a, d), bX = least(b, d), aY = least(a, w), bY = least(b, w);
        for (let z = 0; z < 2; z++) { const byX = !z, n = byX ? w : d, t = Math.max((byX ? aX : aY) / n, Math.min(1 - (byX ? bX : bY) / n, t0)), v = (byX ? thin(w * t, d, a) + thin(w * (1 - t), d, b) : thin(w, d * t, a) + thin(w, d * (1 - t), b)) + rnd() * 0.8; if (!best || v < best.v) best = { v, a, b, t, byX }; }
      }
      const { a, b, t, byX } = best, u = byX ? snap(rect[0] + w * t) : snap(rect[1] + d * t), at = !items.some((p) => p.walled) ? u : byX ? beside(space, 'x', u, rect[1] < 0.01, rect[3] > space.D - 0.01) : beside(space, 'y', u, rect[0] < 0.01, rect[2] > space.W - 0.01);
      if (at == null || (byX ? at < rect[0] + 0.5 || at > rect[2] - 0.5 : at < rect[1] + 0.5 || at > rect[3] - 0.5)) return null;
      const p = cut(byX ? [rect[0], rect[1], at, rect[3]] : [rect[0], rect[1], rect[2], at], a, rnd, space), q = p && cut(byX ? [at, rect[1], rect[2], rect[3]] : [rect[0], at, rect[2], rect[3]], b, rnd, space);
      return q && [...p, ...q];
    }
    const l = shuffled(items, rnd), k = 1 + Math.floor(rnd() * (l.length - 1));
    let sa = 0, sb = 0, la = -Infinity, lb = -Infinity; for (let i = 0; i < l.length; i++) { const p = l[i], n = (p.part ? 0.9 : p.short || 0) + (p.walled ? T : 0); if (i < k) { sa += p.want; if (n > la) la = n; } else { sb += p.want; if (n > lb) lb = n; } } // (plain sums: tried thousands of times a place)
    const w = rect[2] - rect[0], d = rect[3] - rect[1], t = (sa / (sa + sb)) * (0.88 + 0.24 * rnd());
    // (never narrower than the narrowest side of what goes there; the other way if this one can't)
    let byX = rnd() < (w * w) / (w * w + d * d);
    if ((byX ? w : d) < la + lb) byX = !byX;
    if ((byX ? w : d) < la + lb) return null;
    const a = l.slice(0, k), b = l.slice(k);
    const lay = (from, len) => snap(from + Math.max(la, Math.min(len - lb, len * t)));
    let at = byX ? lay(rect[0], w) : lay(rect[1], d);
    if (items.some((p) => p.walled)) at = byX ? beside(space, 'x', at, rect[1] < 0.01, rect[3] > space.D - 0.01) : beside(space, 'y', at, rect[0] < 0.01, rect[2] > space.W - 0.01);
    if (at == null) return null;
    if (byX ? at < rect[0] + 0.5 || at > rect[2] - 0.5 : at < rect[1] + 0.5 || at > rect[3] - 0.5) return null;
    const p = cut(byX ? [rect[0], rect[1], at, rect[3]] : [rect[0], rect[1], rect[2], at], a, rnd, space), q = p && cut(byX ? [at, rect[1], rect[2], rect[3]] : [rect[0], at, rect[2], rect[3]], b, rnd, space);
    return q && [...p, ...q];
  };
  // pieces shared out over several rects, each getting one at least and about what it can hold
  const deal = (rects, items, rnd, space, how = cut) => {
    if (!rects.length || rects.length > items.length) return null;
    const share = () => {
      const bins = rects.map((r) => ({ r, m: areaOf(r), l: [], sum: 0 })), l = shuffled(items, rnd);
      bins.forEach((b, i) => { b.l.push(l[i]); b.sum = l[i].want; });
      for (const p of l.slice(rects.length)) { const b = bins.reduce((u, v) => (v.m - v.sum > u.m - u.sum ? v : u)); b.l.push(p); b.sum += p.want; }
      return bins;
    };
    let bins = share();
    // (the closest to what each holds of a few)
    if (space.shaped) { const off = (q) => { let v = -Infinity; for (let i = 0; i < q.length; i++) { const o = Math.abs(Math.log(q[i].sum / q[i].m)); if (o > v) v = o; } return v; }; for (let i = 0, o = off(bins); i < 6; i++) { const q = share(), v = off(q); if (v < o) { bins = q; o = v; } } }
    const out = [];
    for (const b of bins) { const c = how(b.r, b.l, rnd, space); if (!c) return null; out.push(...c); }
    return out;
  };
  // def.redeal: the floor dealt again, a few times, till each walled room lies along something its door may
  // open to (a dispensary at its counter), before the rooms themselves are cut another way
  const redeal = (rects, items, rnd, space, rooms) => {
    const need = rooms.filter((c) => typeOf(c).next && c.type !== 'hall').map((c) => ({ c, next: typeOf(c).next, w: R.REGIONS[space.region].door[c.type === 'restroom' ? 1 : 0] + 0.24 + T })), meets = (n, l) => l.some((o) => { if (o === n.c || !n.next.includes(o.type)) return false; const t = touch(n.c, o); return t && t.b - t.a >= n.w; });
    if (rooms.some((c) => (c.rect[2] - c.rect[0] - T) * (c.rect[3] - c.rect[1] - T) > c.hi * 1.02 + 0.05)) return null; // (a room too large already)
    const open = need.filter((n) => !meets(n, rooms)); let got = null;
    for (let i = 0; i < 10; i++) { space.deals = (space.deals || 0) + 1; got = deal(rects, items, rnd, space); if (got && got.every((c) => c.part || !((typeOf(c).at === 'front' && c.rect[1] > 0.01) || (typeOf(c).at === 'back' && c.rect[1] < Math.min(3, space.D * 0.3)))) && open.every((n) => meets(n, got))) return got; }
    return null;
  };
  // rooms one behind the other, front to back, each its share of the depth
  const column = (rect, items, rnd, space) => {
    const l = shuffled(items, rnd), d = rect[3] - rect[1], out = [], sum = l.reduce((s, p) => s + p.want, 0); let y = rect[1];
    for (let i = 0; i < l.length; i++) {
      const v = i === l.length - 1 ? rect[3] : beside(space, 'y', snap(y + Math.max((l[i].short || 0) + T + 0.05, (l[i].want / sum) * d)), rect[0] < 0.01, rect[2] > space.W - 0.01);
      if (v == null || v > rect[3] + 0.001 || v - y < (l[i].short || 0) + T) return null;
      out.push(Object.assign({}, l[i], { rect: [rect[0], y, rect[2], v] })); y = v;
    }
    return out;
  };
  // (beside a hall: the restrooms and the small rooms in a row along it, the kitchen and the rest past them)
  const alongHall = (r, items, hallRight, rnd, space) => {
    const far = items.filter((p) => p.type === 'kitchen' || p.type === 'pit room' || (p.type === 'storage' && rnd() < 0.4)), near = items.filter((p) => !far.includes(p));
    if (!near.length || !far.length) return near.length ? column(r, near, rnd, space) || cut(r, items, rnd, space) : cut(r, items, rnd, space);
    const w = snap(Math.max(Math.max(...near.map((p) => p.short)) + T + 0.05, near.reduce((s, p) => s + p.want, 0) / (r[3] - r[1]))), x = beside(space, 'x', hallRight ? r[2] - w : r[0] + w, r[1] < 0.01, r[3] > space.D - 0.01);
    if (x == null || x < r[0] + 1.5 || x > r[2] - 1.5) return null;
    const a = column(hallRight ? [x, r[1], r[2], r[3]] : [r[0], r[1], x, r[3]], near, rnd, space);
    const b = a && cut(hallRight ? [r[0], r[1], x, r[3]] : [x, r[1], r[2], r[3]], far, rnd, space);
    return b && [...a, ...b];
  };
  // a block of studios (big rooms): one hall from the lobby to the back, the studios down one side of it, one
  // behind the other, the small rooms down the other, the restroom first. Every one of them opens off the hall
  const studios = (rect, items, space, rnd) => {
    const reg = R.REGIONS[space.region], hall = items.find((p) => p.type === 'hall'), wings = items.find((p) => typeOf(p).wings), big = shuffled(items.filter((p) => typeOf(p).big), rnd), few = shuffled(items.filter((p) => !typeOf(p).big && p !== hall && p !== wings), rnd), [x0, y0, x1, y1] = rect, H = y1 - y0, out = [];
    if (!hall || !few.length) return null;
    const SHOW = /^(black box|movie auditorium|stage auditorium)$/, show = big.some((p) => SHOW.test(p.type)), rank = (p) => ({ restroom: 0, 'changing room': 1, ...(show ? { office: 1, utility: 2, 'props and costumes': 3, 'dressing room': 3, 'projection room': 3, 'scene shop': 4 } : {}) }[p.type] ?? 2); few.sort((a, b) => rank(a) - rank(b)); if (rnd() < 0.25 && !show) few.reverse(); if (show) big.sort((a, b) => SHOW.test(b.type) - SHOW.test(a.type)); // (a theater: the audience's rooms by the lobby, the actors' at the far end)
    const own = (p) => p.type === 'restroom' || p.type === 'utility', sum = few.reduce((s, p) => s + p.want, 0), right = rnd() < 0.5, w = hall.width + T;
    let m = Math.max(Math.max(...few.map((p) => p.short)) + T + 0.05, Math.min(show ? 4.9 : 3.1, sum / H * (show ? 1.06 : 1))) + 0.3 * rnd();
    // (now and then the hall ends at the back door, where there is room for it)
    const b = space.backAt; if (b != null && rnd() < (wings ? 0.85 : 0.5)) { const q = (right ? x1 - b : b - x0) - w / 2; if (q > m && q < m + 1.6) m = q; } // (backstage: its own door to the street behind)
    const a = snap(right ? x1 - m : x0 + m), h = rd(right ? a - w : a + w), ok = (u) => u > x0 + 1 && u < x1 - 1 && R.wallOk([], b != null ? [{ wall: 'back', x: b, w: 0.9 }] : [], 'back', u - T / 2, u + T / 2);
    if (!ok(a) || !ok(h)) return null;
    out.push(Object.assign({}, hall, { rect: right ? [h, y0, a, y1] : [a, y0, h, y1] }));
    const stack = (l, xa, xb, sizes) => { let v = y0; for (const [i, p] of l.entries()) { const e = i === l.length - 1 ? y1 : beside(space, 'y', snap(v + sizes[i]), xa < 0.01, xb > space.W - 0.01); if (e == null || e - v < p.short + T) return false; out.push(Object.assign({}, p, { rect: [xa, v, xb, e] })); v = e; } return true; };
    const wide = right ? x1 - a : a - x0, least = few.map((p) => Math.max(p.short + T + 0.03, wings ? (wide - T) / 3.4 + T : 0, p.type === 'restroom' ? Math.max(p.want / (wide - T) + T + 0.04, wide - T < reg.restroom.size[1] ? reg.restroom.size[1] + T + 0.03 : 0) : 0)), spare = H - least.reduce((s, v) => s + v, 0), grow = few.reduce((s, p) => s + (own(p) ? 0 : p.want), 0);
    if (spare < 0 || !grow) return null;
    if (!stack(few, right ? a : x0, right ? x1 : a, few.map((p, i) => least[i] + (own(p) ? 0 : (spare * p.want) / grow)))) return null;
    // (wings: the far end of the hall shut off by a door, the rooms that open only off it at that end)
    if (wings) { const first = out.filter((c) => (typeOf(c).next || []).includes(wings.type) && !typeOf(c).big).reduce((v, c) => Math.min(v, c.rect[1]), 1e9), i = out.findIndex((c) => c.type === 'hall'), h0 = out[i].rect; if (!(first > y0 + 1.5 && first < y1 - 1.5)) return null; out[i] = Object.assign({}, out[i], { rect: [h0[0], h0[1], h0[2], first] }); out.push(Object.assign({}, wings, { rect: [h0[0], first, h0[2], y1] })); }
    const S0 = big.reduce((s, p) => s + p.want, 0); return stack(big, right ? x0 : h, right ? h : x1, big.map((p, i) => Math.max(p.short + T + 0.05, Math.min(H - big.reduce((s, q) => s + (q === p ? 0 : q.short + T + 0.05), 0), (H * p.want) / S0)))) ? out : null;
  };
  // the walled rooms in their block (rect; open: which of its sides face the floor), round their hall
  const block = (rect, items, open, space, rnd) => {
    const hall = items.find((p) => p.type === 'hall'), rest = items.filter((p) => p !== hall);
    if (!rest.length) return null;
    if (rest.some((p) => typeOf(p).big) && !rest.some((p) => p.rooms)) return studios(rect, items, space, rnd);
    if (!hall) return cut(rect, rest, rnd, space);
    const [x0, y0, x1, y1] = rect, w = hall.width + T, sides = Object.keys(open).filter((k) => open[k]), from = sides[Math.floor(rnd() * sides.length)];
    let h, left;
    if (from === 'front') {
      const thru = space.backAt != null && (space.exit2 || rnd() < 0.6), end = thru || rnd() < 0.6 ? y1 : snap(y0 + (y1 - y0) * (0.4 + 0.35 * rnd()));
      const c = thru ? space.backAt : x0 + w / 2 + rnd() * (x1 - x0 - w), a = snap(Math.max(x0, Math.min(x1 - w, c - w / 2)));
      h = [a, y0, rd(Math.min(x1, a + w)), end];
      left = [[x0, y0, a, y1], [h[2], y0, x1, y1], [a, end, h[2], y1]];
      // (a room across the hall's end may run past its sides)
      if (end < y1 && rnd() < 0.6) left = [[x0, y0, a, end], [h[2], y0, x1, end], [x0, end, x1, y1]];
    } else {
      const thru = space.exit2 && space.backAt != null, b = thru ? rd(y1 - w) : snap(y0 + rnd() * (y1 - y0 - w)), len = thru || rnd() < 0.6 ? 1 : 0.45 + 0.35 * rnd(), end = from === 'left' ? snap(x0 + (x1 - x0) * len) : snap(x1 - (x1 - x0) * len);
      h = from === 'left' ? [x0, b, len === 1 ? x1 : end, rd(b + w)] : [len === 1 ? x0 : end, b, x1, rd(b + w)];
      left = [[x0, y0, x1, b], [x0, h[3], x1, y1], from === 'left' ? [h[2], b, x1, h[3]] : [x0, b, h[0], h[3]]];
    }
    left = left.filter((r) => r[2] - r[0] > 0.02 && r[3] - r[1] > 0.02);
    if (left.some((r) => Math.min(r[2] - r[0], r[3] - r[1]) < 0.9)) return null;
    const c = deal(left, rest, rnd, space, space.shaped && from === 'front' && rnd() < 0.7 ? (r, l) => (r[2] <= h[0] + 0.01 ? alongHall(r, l, true, rnd, space) : r[0] >= h[2] - 0.01 ? alongHall(r, l, false, rnd, space) : cut(r, l, rnd, space)) : cut);
    return c && [Object.assign({}, hall, { rect: h }), ...c];
  };
  // def.last (a counter at the very back): a band across the back. The counter at one side with its own
  // room behind or beside it and a room to talk in at its end; then short columns side by side: the
  // storeroom at the back door, the restroom with the closet behind it, the staff's rooms. {cells, floor, last} or null
  const band = (space, walled, last, rnd) => {
    const { W, D } = space, own = walled.find((p) => (typeOf(p).next || []).length === 1 && typeOf(p).next[0] === last.type), talk = walled.filter((p) => p !== own && typeOf(p).door === 'office'), store = walled.find((p) => p.type === 'storage'), rest = walled.filter((p) => p !== own && p !== store && !talk.includes(p));
    if (!store || rest.some((p) => p.type === 'hall')) return null;
    const win = (space.windows || []).find((w) => w.drive), right = win ? win.wall === 'right' : rnd() < 0.5, back = space.backAt == null ? null : right ? space.backAt : W - space.backAt; // (all of it as if the counter were at the right; turned over at the end)
    const X = (x) => (right ? x : rd(W - x)), R4 = (x0, y0, x1, y1) => (right ? [x0, y0, x1, y1] : [rd(W - x1), y0, rd(W - x0), y1]).map(rd), sum = (l) => { let s = 0; for (const p of l) s += p.want; return s; }, narrow = new Map(), least = (l) => { let v = narrow.get(l); if (v === undefined) { v = -Infinity; for (const p of l) v = Math.max(v, p.short, (typeOf(p).long || {})[space.region] || 0); narrow.set(l, (v += T + 0.05)); } return v; };
    const lineX = (x) => { const v = beside(space, 'x', snap(X(x)), false, true); return v == null ? null : X(v); }, lineY = (y, far, near) => beside(space, 'y', snap(y), right ? far : near, right ? near : far);
    const one = rnd() < 0.5; // (the staff's rooms behind the closet, or a column of their own)
    let wet = rest.filter((p) => p.type === 'restroom' || p.type === 'utility').sort((a, b) => (a.type === 'restroom' ? 0 : 1) - (b.type === 'restroom' ? 0 : 1)), staff = shuffled(rest.filter((p) => !wet.includes(p)), rnd); if (one && wet.length) { wet = [...wet, ...staff]; staff = []; }
    const grow = 0.9 + 0.3 * rnd(), mW = sum(wet) * grow, mS = store.want * grow;
    const behind = rnd() < 0.75, room = talk.length && rnd() < 0.85 ? talk[Math.floor(rnd() * talk.length)] : null, extra = talk.filter((p) => p !== room);
    // how deep: the counter's part past the drive-up window; the rooms' by what is in them; both deeper till
    // all of it goes in across the floor
    const S = [store], lists = [S, wet, staff, ...extra.map((p) => [p])].filter((l) => l.length), full = last.want + (own ? own.want : 0) + (room ? room.want : 0); let mC = full * grow;
    let dC = win ? Math.min(D - win.a + 0.1 + 0.8 * rnd(), Math.max(D - win.a + 0.06, D - Math.min(3, D * 0.3) - 0.08)) : D * (0.28 + 0.24 * rnd()), dR = Math.max(2.3, Math.sqrt(mS / 2.6), Math.min(D * 0.46, Math.sqrt(mS * 2.6), wet.length ? mW / (1.75 + 0.9 * rnd()) : Math.sqrt(mS) * (0.75 + 0.5 * rnd())));
    const forC = () => Math.max(last.short + T + 0.1, mC / dC), forL = (l) => Math.max(least(l), l === S ? dR / 3.2 : 0, (sum(l) * grow) / dR), deepest = Math.max(dC, Math.min(D * (win && D < 13 ? 0.76 : 0.56), D - Math.min(3, D * 0.3) - 0.08)), most = Math.min(D * 0.54, ...lists.filter((l) => l !== S).map((l) => (l.reduce((s, p) => s + p.hi, 0) * 0.93) / least(l))); dR = Math.min(dR, most); // (no deeper than its rooms may be large)
    if (dC > D * 0.76) return null;
    for (let k = 0; k < 9 && forC() + lists.reduce((s, l) => s + forL(l), 0) > W + 0.3; k++) { dR = Math.min(most, dR * 1.09); dC = Math.min(deepest, dC * 1.07); }
    // (and the counter's no wider than leaves the back door to the storeroom)
    if (back != null) for (let k = 0; k < 14 && W - forC() < back + 0.8; k++) { dC = Math.min(deepest, dC * 1.03); if (k > 1) mC = Math.max(full * 0.62, mC * 0.95); }
    const yC = lineY(D - dC, false, true); if (yC == null || (win && yC > win.a - 0.02)) return null;
    let yR = lineY(D - dR, true, false); if (yR == null) return null; if (yR > yC ? yR - yC < 2 : yC - yR < 2 && !win) yR = yC; // (no strip of floor left between them)
    dC = D - yC; dR = D - yR; const x2 = lineX(W - forC()); if (x2 == null) return null;
    // the columns, from the counter on: the closet's beside the storeroom, the storeroom at the back door
    if (x2 - lists.reduce((s, l) => s + forL(l), 0) < -1.3) return null; // (more rooms than the floor is wide)
    const ways = shuffled(wet.length ? [[wet, S, staff], [staff, S, wet], [S, wet, staff], [staff, wet, S]] : [[S, staff], [staff, S]], rnd); let cols, at;
    for (const w of ways) {
      cols = [...w.filter((l) => l.length), ...extra.map((p) => [p])]; at = [x2];
      for (const l of cols) { const u = at[at.length - 1], v = u == null ? null : lineX(u - forL(l)); at.push(v); }
      const i = cols.indexOf(S); if (!at.includes(null) && (back == null || (back > (i === cols.length - 1 && at[i + 1] < 1.9 ? 0 : at[i + 1]) + 0.62 && back < at[i] - 0.62))) break; at = null;
    }
    if (!at) return null;
    // (what little is left over at the far wall is the last one's)
    let end = at[cols.length]; if (end < -1) return null; if (end < 1.9) end = 0; at[cols.length] = end;
    const cells = [];
    for (let i = 0; i < cols.length; i++) {
      const l = cols[i], x1 = at[i], x0 = at[i + 1]; if (x1 - x0 < least(l) - 0.05) return null;
      if (l === S && back != null && (back < x0 + 0.62 || back > x1 - 0.62)) return null;
      let y = yR; for (let k = 0; k < l.length; k++) {
        const v = k === l.length - 1 ? D : lineY(y + Math.max(l[k].short + T + 0.05, Math.min((l[k].want / sum(l)) * dR, (l[k].hi * 0.93) / (x1 - x0 - T) + T)), x0 < 0.01, false);
        if (v == null || v > D + 0.001 || v - y < l[k].short + T) return null; cells.push(Object.assign({}, l[k], { rect: R4(x0, y, x1, v) })); y = v;
      }
    }
    // the counter's part: its own room across behind it, or beside it on the side of the rooms
    let c = [x2, yC, W, D];
    if (own) {
      const m = (own.want / (last.want + own.want + (room ? room.want : 0))) * (W - x2) * dC;
      // (never so long behind it that it is a corridor)
      if (behind) { let y = snap(D - Math.max(own.short + T + 0.05, (W - x2) / 3.2, m / (W - x2))); if (win) y = Math.max(y, snap(win.b + 0.1)); y = lineY(y, false, true); if (y == null || D - y < own.short + T || (win && y < win.b + 0.02)) return null; cells.push(Object.assign({}, own, { rect: R4(x2, y, W, D) })); c = [x2, yC, W, y]; }
      else {
        // (beside it: the room to talk in before it, its door on the floor)
        const w = Math.max(own.short, room ? room.short : 0) + T + 0.05, x = lineX(x2 + Math.max(w, (m + (room ? room.want : 0)) / dC)); if (x == null || x > W - last.short - T) return null;
        let v = yC; if (room) { v = snap(yC + Math.max(room.short + T + 0.05, room.want / (x - x2))); if (D - v < own.short + T) return null; cells.push(Object.assign({}, room, { rect: R4(x2, yC, x, v) })); }
        cells.push(Object.assign({}, own, { rect: R4(x2, v, x, D) })); c = [x, yC, W, D];
      }
    }
    if (room && (!own || behind)) {
      const h = c[3] - c[1], x = snap(c[0] + Math.max(room.short + T + 0.05, room.want / h)); if (h < room.short + T || (x - c[0] - T) * (h - T) > room.hi || x > c[2] - last.short - T || x - c[0] > h * 2.4) return null;
      cells.push(Object.assign({}, room, { rect: R4(c[0], c[1], x, c[3]) })); c = [x, c[1], c[2], c[3]];
    }
    // (each room the size it may be: quicker found out here than by the rules)
    if ([...cells, { ...last, rect: c }].some((q) => { const m = (q.rect[2] - q.rect[0] - T) * (q.rect[3] - q.rect[1] - T); return m > q.hi || m < q.lo * 0.9; })) return null;
    const y = Math.min(yC, yR), floor = [[0, 0, W, y]];
    if (yR > y + 0.01) floor.push(R4(end, y, x2, yR)); if (yC > y + 0.01) floor.push(R4(x2, y, W, yC)); if (end > 0.01) floor.push(R4(0, y, end, D));
    return { cells, floor, last: Object.assign({}, last, { rect: R4(...c) }) };
  };
  // the floor before a band: what has to be at the front in a strip along it, the checkout by the door,
  // what hangs on a wall down both side walls, the aisles between them. [cells] or null
  const aisles = (space, floor, list, rnd) => {
    const [main, ...bits] = floor, D = space.D, W = main[2], y = main[3], out = [], kind = (p) => typeOf(p).at, hiOf = (p) => (p.hi || 99) * 0.95;
    // (what each wants, brought to the floor there is)
    const part = floor.reduce((s, r) => s + areaOf(r), 0) / list.reduce((s, p) => s + p.want, 0); let items = list.map((p) => Object.assign({}, p, { want: Math.max(p.lo * 1.1, Math.min(hiOf(p), p.want * part)) })); const take = (p) => { items = items.filter((q) => q !== p); return p; }, mid = () => shuffled(items.filter((p) => kind(p) === 'any'), rnd);
    // (a corner beside the band: one area, about its size)
    for (const b of bits) { const m = areaOf(b), p = items.filter((q) => ['any', 'side'].includes(kind(q)) && !typeOf(q).greets && hiOf(q) > m && q.want < m * 2.2 && Math.min(b[2] - b[0], b[3] - b[1]) > q.short + T).sort((u, v) => Math.abs(u.want - m) - Math.abs(v.want - m))[0]; if (!p || items.length < 3) return null; out.push(Object.assign({}, take(p), { rect: b })); }
    const front = items.filter((p) => kind(p) === 'front' || typeOf(p).greets); front.forEach(take);
    if (!front.length || !mid().length) return null;
    const f = snap(Math.max(...front.map((p) => p.short + T + 0.05), Math.min(3.8, y * 0.42, Math.max(front.reduce((s, p) => s + p.want, 0) / W, Math.sqrt(W * D) * 0.175) * (0.95 + 0.3 * rnd())))); const free = (p) => p.short * 1.7 + 0.05, wide = (p) => Math.max(p.short + T + 0.05, p.want / f, typeOf(p).greets && f >= free(p) ? free(p) : 0); // (the checkout big enough to stand free, or at a side wall)
    // (more for the side walls than fits down them: one at an end of the front)
    const walls = () => items.filter((p) => kind(p) === 'side'); if (walls().length > 2 * Math.floor((y - f) / 2.45)) front.push(take(shuffled(walls(), rnd)[0]));
    // (width left over along the front: the smaller aisles come up to it)
    for (const p of mid().sort((u, v) => u.want - v.want)) { const over = W - front.reduce((s, q) => s + wide(q), 0); if (over < 1.8 || mid().length < 2) break; if (wide(p) < over * 1.35) front.push(take(p)); }
    if (y - f < 3.2) return null;
    const total = front.reduce((s, p) => s + wide(p), 0), k = W / total; if (k < 0.8) return null;
    let strip = null;
    for (let n = 0; n < 24 && !strip; n++) {
      const l = shuffled(front, rnd), cells = []; let x = 0;
      for (let i = 0; i < l.length; i++) { const v = i === l.length - 1 ? W : snap(x + wide(l[i]) * k); if (v - x < l[i].short + T || (v - x) * f > hiOf(l[i]) + 1.5) { x = null; break; } cells.push(Object.assign({}, l[i], { rect: [x, 0, v, f] })); x = v; }
      if (x == null) continue;
      const i = cells.findIndex((c) => typeOf(c).greets), at = cells.findIndex((c) => space.door.x > c.rect[0] && space.door.x < c.rect[2]);
      if (cells.some((c, j) => typeOf(c).first && j !== at)) continue;
      if (cells.some((c, j) => kind(c) === 'side' && !typeOf(c).greets && j > 0 && j < cells.length - 1)) continue;
      if (i >= 0) { const [x0, , x1] = cells[i].rect, far = Math.max(0, x0 - space.door.x, space.door.x - x1); if (Math.abs(i - at) > 1 || far > ((space.def.nearer || {})[cells[i].type] || 5) || (i > 0 && i < cells.length - 1 && Math.min(x1 - x0, f) < free(cells[i]))) continue; }
      strip = cells;
    }
    if (!strip) return null; out.push(...strip);
    // the side walls: a column down each, or down one of them
    const H = y - f, side = shuffled(items.filter((p) => kind(p) === 'side'), rnd); side.forEach(take);
    const small = mid().filter((p) => p.want < 26); while (side.length < 2 && small.length && mid().length > 1) side.push(take(small.pop()));
    const cols = [[], []], one = side.length < 2 || (side.length < 4 && W < 13) ? Math.floor(rnd() * 2) : -1; side.forEach((p, i) => cols[one < 0 ? i % 2 : one].push(p));
    let a = 0, b = W;
    for (const s of [0, 1]) {
      const l = cols[s]; if (!l.length) continue;
      const w = Math.max(Math.max(...l.map((p) => p.short)) + T + 0.05, l.reduce((q, p) => q + p.want, 0) / H), cells = []; let v0 = f; const x = snap(s ? W - w : w);
      for (let i = 0; i < l.length; i++) { const rest = l.slice(i), v = i === l.length - 1 ? y : snap(v0 + (l[i].want / rest.reduce((q, p) => q + p.want, 0)) * (y - v0)); if (v - v0 < l[i].short + T || (typeOf(l[i]).along && v - v0 < w * 1.05) || (v - v0) * w > hiOf(l[i]) + 1) return null; cells.push(Object.assign({}, l[i], { rect: s ? [x, v0, W, v] : [0, v0, x, v] })); v0 = v; }
      out.push(...cells); if (s) b = x; else a = x;
    }
    if (b - a < 3 || !items.length) return null;
    const m = (b - a) * H, sum = items.reduce((s, p) => s + p.want, 0), c = cut([a, f, b, y], items.map((p) => Object.assign({}, p, { want: (p.want * m) / sum })), rnd, space);
    return c && [...out, ...c];
  };
  // works: true is a workshop round one bay (boats, cars); works: { stands } a trade with trucks
  const trucks = (def) => !!(def && def.works && def.works !== true);
  // ---- a workshop (def.works): the bay first, square behind the big doors (space.bays: [{x, w}] on the front
  // wall), what is round it down the sides and across the back; the public's part inside the front door, at the
  // side of the bays it is on. Worked out as if that were the right, turned over if it is not. {plan, cells} or null
  const runOf = (c, space) => { const r = typeOf(c).run; return typeof r === 'object' ? r[space.region] : r; }; // (how deep a bay is, at least)
  const boatWorks = (space, pieces, rnd) => {
    const { W, D } = space, bays = space.bays || [], bay = pieces.find((p) => typeOf(p).bay); if (!bays.length || !bay) return null;
    const turn = space.door.x < Math.min(...bays.map((b) => b.x)), X = (v) => (turn ? rd(W - v) : v), R4 = (x0, y0, x1, y1) => (turn ? [rd(W - x1), y0, rd(W - x0), y1] : [x0, y0, x1, y1]).map(rd);
    const b0 = Math.min(...bays.map((b) => X(b.x) - b.w / 2)), b1 = Math.max(...bays.map((b) => X(b.x) + b.w / 2)), dx = X(space.door.x), dw = space.door.w;
    const lineX = (x, front, back) => { const v = beside(space, 'x', snap(X(x)), front, back); return v == null ? null : X(v); }, lineY = (y, x0, x1) => beside(space, 'y', snap(y), turn ? x1 > W - 0.01 : x0 < 0.01, turn ? x0 < 0.01 : x1 > W - 0.01);
    const sum = (l) => l.reduce((s, p) => s + p.want, 0), narrow = (l) => Math.max(0, ...l.map((p) => (p.short || 0) + T + 0.05)), grow = () => 0.88 + 0.3 * rnd();
    // (what a block of floor has over goes to the benches and the stores, never to the restroom or the closet)
    const fill = (l, x0, y0, x1, y1) => { const own = (p) => ['restroom', 'utility', 'lockers and sink', 'service desk'].includes(p.type), few = sum(l.filter(own)), m = sum(l) - few, k = m ? ((x1 - x0) * (y1 - y0) - few) / m : 0; return k > 1 ? l.map((p) => (own(p) ? p : Object.assign({}, p, { want: p.want * k }))) : l; };
    const open = pieces.filter((p) => !p.walled && p.type !== 'entry' && p !== bay), rear = pieces.filter((p) => typeOf(p).rear), fore = open.filter((p) => !typeOf(p).works), rest = [];
    for (const p of pieces) if (p !== bay && p.type !== 'entry' && !fore.includes(p) && !rear.includes(p)) { if (fore.length && ((typeOf(p).fore && rnd() < 0.75) || (p.type === 'restroom' && rnd() < 0.3))) fore.push(p); else rest.push(p); }
    // the lines either side of the bay: the front part's beside the last big door; the other side's, where
    // there is width for a bench, or none, the bay out to that wall
    const lo = b1 + 0.12, hi = dx - dw / 2 - 0.14; if (hi < lo) return null;
    const xr = lineX(lo + (hi - lo) * (fore.length > 1 ? rnd() * 0.6 : rnd()), true, false); if (xr == null || xr < lo - 0.03 || xr > hi + 0.03) return null;
    let xl = 0; if (b0 > 1.62 && rnd() < 0.8) { xl = lineX(b0 - 0.12 - Math.max(0, b0 - 1.75) * rnd() * rnd(), true, false); if (xl == null || xl > b0 - 0.02 || xl < 1.45) return null; }
    // who goes where: down the far side, down the near side behind the front part, across the back
    const right = [], left = [], back = [], room = { right: (W - xr) * D * 0.8 - sum(fore), left: xl * D * 0.85, back: W * D * (0.08 + 0.2 * rnd()) };
    for (const p of rest.sort((a, b) => b.want - a.want)) {
      const l = []; if (narrow([p]) <= W - xr && room.right > p.want * 0.5) l.push([right, 'right']); if (xl && narrow([p]) <= xl && room.left > p.want * 0.5 && !(p.walled && xl < 2)) l.push([left, 'left']); if (room.back > p.want * 0.5) l.push([back, 'back']); if (!l.length) l.push([back, 'back']);
      const t = l.reduce((s, q) => s + Math.max(0.1, room[q[1]]), 0); let u = rnd() * t, q = l[0]; for (q of l) if ((u -= Math.max(0.1, room[q[1]])) < 0) break;
      q[0].push(p); room[q[1]] -= p.want;
    }
    if (xl && !left.length) return null;
    // the back: across all of it, or stopping at either side's line, that side running on to the back wall
    let y1 = D, c0 = 0, c1 = W; const cells = [];
    if (back.length) {
      if (xl && rnd() < 0.35) c0 = xl; if (right.length && rnd() < 0.4) c1 = xr;
      y1 = lineY(D - Math.max(narrow(back), (sum(back) / (c1 - c0)) * grow()), c0, c1); if (y1 == null || D - y1 < narrow(back) - 0.05 || y1 < D * 0.55) return null; // (never so deep that it is a warren of rooms, and the bay a stub)
      const c = cut(R4(c0, y1, c1, D), fill(back, c0, y1, c1, D), rnd, space); if (!c) return null; cells.push(...c);
    }
    // the near side
    const yr = c1 < W ? D : y1, yl = c0 > 0 ? D : y1; let y0 = 0;
    if (fore.length) {
      y0 = right.length ? lineY(Math.max(narrow(fore), Math.min(yr - narrow(right), Math.max(narrow(fore), (sum(fore) / (W - xr)) * grow()) * (rnd() < 0.3 ? 1 + rnd() : 1))), xr, W) : yr; if (y0 == null || y0 > yr) return null;
      const c = W - xr < 3.4 ? stack(R4(xr, 0, W, y0), [...fore.filter((p) => !p.walled), ...fore.filter((p) => p.walled)], space) : cut(R4(xr, 0, W, y0), fill(fore, xr, 0, W, y0), rnd, space); if (!c) return null; cells.push(...c);
    } else if (!right.length) return null;
    const pile = (x0, a, x1, b, l0, l = fill(l0, x0, a, x1, b)) => (b - a < 1 ? null : x1 - x0 > 3.6 && rnd() < 0.6 ? cut(R4(x0, a, x1, b), l, rnd, space) : stack(R4(x0, a, x1, b), !a ? [...shuffled(l.filter((p) => !p.walled), rnd), ...shuffled(l.filter((p) => p.walled), rnd)] : shuffled(l, rnd), space));
    if (right.length) { const c = pile(xr, y0, W, yr, right); if (!c) return null; cells.push(...c); }
    if (xl) { const c = pile(0, 0, xl, yl, left); if (!c) return null; cells.push(...c); }
    // the bay itself, and what is straight behind it
    let yb = y1; if (rear.length) { yb = lineY(y1 - (sum(rear) / (xr - xl)) * grow(), xl, xr); if (yb == null || y1 - yb < narrow(rear)) return null; const c = cut(R4(xl, yb, xr, y1), rear, rnd, space); if (!c) return null; cells.push(...c); }
    if (yb < runOf(bay, space)) return null;
    cells.push(Object.assign({}, bay, { rect: R4(xl, 0, xr, yb) }));
    return { plan: 'works' + (xl ? ' three' : ' two') + (back.length ? ' back' : ''), cells };
  };
  // (one behind another from the front, in the order given, each its share)
  const stack = (rect, l, space) => {
    const d = rect[3] - rect[1], all = l.reduce((s, p) => s + p.want, 0), out = []; let y = rect[1];
    for (let i = 0; i < l.length; i++) { const v = i === l.length - 1 ? rect[3] : beside(space, 'y', snap(y + Math.max((l[i].short || 0) + T + 0.05, (l[i].want / all) * d)), rect[0] < 0.01, rect[2] > space.W - 0.01); if (v == null || v > rect[3] + 0.001 || v - y < (l[i].short || 0) + T) return null; out.push(Object.assign({}, l[i], { rect: [rect[0], y, rect[2], v] })); y = v; }
    return out;
  };

  // def.works: a bay behind the overhead doors, most of the place; the office end's strip beside it, the public's
  // floor and the offices at its front; the workers' rooms behind those, behind the bay, in a band right across the
  // back, or down the far side past the last door. {plan, cells} or null
  C.standOf = (space, i, deep) => { const l = space.def.works.stands, n = R.STANDS, gap = R.STANDGAP; return [l[i % l.length], ...l, 'van', 'pickup'].find((s) => n[s][1] + gap.door + gap.end <= deep) || null; };
  // (what the rooms want, brought down to what the bay leaves them)
  const roomy = (space, pieces) => {
    pieces = pieces.map((p) => (typeOf(p).greets ? Object.assign({}, p, { want: Math.min(p.want, p.hi * 0.72) }) : p));
    const l = pieces.filter((p) => !typeOf(p).bay && p.type !== 'entry'), k = (space.W * space.D * 0.57) / l.reduce((s, p) => s + p.want, 0);
    return k >= 1 ? pieces : pieces.map((p) => (l.includes(p) ? Object.assign({}, p, { want: Math.max(p.lo * 1.12, p.want * k) }) : p));
  };
  const works = (space, pieces, rnd) => {
    const { W, D } = space, OV = space.windows.filter((w) => w.overhead), bay = pieces.find((p) => typeOf(p).bay); if (!OV.length || !bay) return null;
    const right = space.door.x > OV[0].a, X = (x) => (right ? rd(W - x) : x), R4 = (x0, y0, x1, y1) => (right ? [X(x1), y0, X(x0), y1] : [x0, y0, x1, y1]).map(rd);
    const a0 = Math.min(...OV.map((w) => (right ? W - w.b : w.a))), b1 = Math.max(...OV.map((w) => (right ? W - w.a : w.b))), dr = X(space.door.x) + space.door.w / 2, sum = (l) => l.reduce((s, p) => s + p.want, 0), short = (l) => Math.max(0, ...l.map((p) => p.short)) + T + 0.05;
    const lineX = (x, far) => { const v = beside(space, 'x', snap(X(x)), true, far); return v == null ? null : X(v); }, lineY = (y) => beside(space, 'y', snap(y), true, true);
    const others = pieces.filter((p) => p !== bay && p.type !== 'entry'), pub = others.filter((p) => !p.walled || typeOf(p).door === 'office'), across = rnd() < 0.22, wide = W - b1 - 0.35, mid = (dr + a0) / 2;
    let F, S, K, far;
    // (shared out till each part is as long as its rooms are wide, and holds no more than it can)
    const long = (l) => l.reduce((s, p) => s + (p.want < 11 ? 0 : p.short + T + 0.05), l.some((p) => p.want < 11) ? 1.95 : 0), room = () => (across || (long(S) + Math.max(3, sum(F) / mid) < D && sum(F) + sum(S) < (a0 - 0.3) * D * 1.15)) && K.reduce((s, p) => s + p.short + T + 0.05, 0) < (across ? W : W - mid) && long(far) < D * 0.75;
    for (let n = 0; n < 14 && (!n || !room()); n++) {
      F = pub.slice(); S = []; K = []; far = [];
      for (const p of shuffled(others.filter((q) => !pub.includes(q)), rnd)) {
        const A = typeOf(p), small = !A.work && !A.crew, fits = wide >= p.short + T + 0.05 && !A.wet, to = across ? [[K, 1], [far, fits && !small ? 0.35 : 0]] : [[S, small ? 3 : 1.6], [K, small ? 0.5 : 1.7], [F, small && p.type !== 'storage' ? 0.8 : 0], [far, fits && !small ? 1.6 : 0]];
        let t = rnd() * to.reduce((s, q) => s + q[1], 0); for (const [l, w] of to) if ((t -= w) < 0) { l.push(p); break; }
      }
    }
    const lo = dr + 0.2, hi = a0 - 0.3, need = R.STANDS[space.def.works.stands[0]][1] + R.STANDGAP.door + R.STANDGAP.end + T, grow = 0.85 + 0.4 * rnd(); if (hi < lo) return null;
    let yb = D; if (K.length) { yb = lineY(D - Math.max(short(K), (sum(K) * grow) / (across ? W : W - (lo + hi) / 2))); if (yb == null || yb < need) return null; }
    const xw = lineX(Math.max(lo, Math.min(hi, ((sum(F) + sum(S)) * grow) / (across ? yb : D) + (rnd() - 0.4) * 1.2)), true); if (xw == null || xw < lo - 0.1 || xw > hi + 0.1) return null;
    let xf = W; if (far.length) { xf = lineX(W - Math.max(short(far), (sum(far) * grow) / yb), true); if (xf == null || xf < b1 + 0.2) return null; }
    // (a restroom with no small room to share its row stands in the public's part)
    for (const l of [S, K]) { const i = l.findIndex((p) => p.type === 'restroom'); if (i >= 0 && !across && !l.some((p) => p.type !== 'restroom' && p.want < 26 && p.short < 2.7) && (l === S || l.some((p) => p.short > 3.4))) F.push(l.splice(i, 1)[0]); }
    // (rooms behind the bay as well: the public's part stops short enough for the last room of the strip to reach the bay)
    const past = () => { const l = S.slice().sort((p, q) => p.want - q.want), q = l.pop(); return ((typeOf(q).opening || {})[space.region] || 0.9) + 0.42 + long(l); };
    let yo = across ? yb : D; if (S.length) { yo = lineY(Math.max(short(F), Math.min(D - short(S), (D * sum(F)) / (sum(F) + sum(S)) * (0.9 + 0.2 * rnd()), K.length ? yb - past() : D))); if (yo == null || yo < 2.4 || D - yo < 1.5) return null; if (K.length && Math.abs(yo - yb) < 0.6) yo = yb; }
    if (!F.length) return null;
    const cells = [Object.assign({}, bay, { rect: R4(xw, 0, xf, yb) })];
    // (side by side or one behind the other, each its share of the length and no less than its narrowest: every one
    // of them on the bay, or on the public's floor)
    const stack = (l, [x0, y0, x1, y1], up) => {
      const len = up ? y1 - y0 : x1 - x0, least = l.map((p) => p.short + (p.walled ? T + 0.05 : 0.02)), spare = len - least.reduce((s, v) => s + v, 0), over = l.map((p, i) => Math.max(0.01, p.want / (up ? x1 - x0 : y1 - y0) - least[i])), all = over.reduce((s, v) => s + v, 0); if (spare < 0) return null;
      const out = []; let at = up ? y0 : x0;
      for (let i = 0; i < l.length; i++) { let v = i === l.length - 1 ? (up ? y1 : x1) : at + least[i] + (spare * over[i]) / all; if (i < l.length - 1) v = up ? beside(space, 'y', snap(v), true, true) : (() => { const q = beside(space, 'x', snap(X(v)), y0 < 0.01, y1 > D - 0.01); return q == null ? null : X(q); })(); if (v == null || v - at < least[i] - 0.06) return null; out.push(Object.assign({}, l[i], { rect: up ? R4(x0, at, x1, v) : R4(at, y0, v, y1) })); at = v; }
      return out;
    };
    // (with rooms behind the bay, the last room down the strip runs forward past them, to have its door on the bay)
    const down = (l, r) => {
      if (!K.length || across || !l.length) return stack(l, r, true);
      const q = l.slice().sort((a, b) => a.want - b.want), last = q.pop(), v = lineY(Math.min(r[3] - Math.max(last.short + T + 0.05, last.want / (r[2] - r[0])), yb - ((typeOf(last).opening || {})[space.region] || 0.9) - 0.42)); if (v == null || (!q.length && v < r[1] - 0.01)) return null;
      if (!q.length) return stack([last], r, true); if (v - r[1] < 1.5) return null;
      const a = stack(shuffled(q, rnd), [r[0], r[1], r[2], v], true), b = a && stack([last], [r[0], v, r[2], r[3]], true); return b && [...a, ...b];
    };
    // (the small rooms side by side between the public's floor and the workers' rooms)
    const strip = (l, r) => { const few = l.filter((p) => p.want < 11), big = shuffled(l.filter((p) => !few.includes(p)), rnd); if (few.length === 1 && big.length > 1 && few[0].type === 'restroom') { const i = big.findIndex((p) => p.want < 26 && p.short < 2.7); if (i >= 0) few.push(big.splice(i, 1)[0]); } if (few.length < 2 || !big.length) return down(shuffled(l, rnd), r); const d = Math.max(1.98, sum(few) / (r[2] - r[0]) + T), v = lineY(r[1] + d); if (v == null || r[3] - v < 1.5) return null; const a = stack(shuffled(few, rnd), [r[0], r[1], r[2], v], false), b = a && down(big, [r[0], v, r[2], r[3]]); return b && [...a, ...b]; };
    // (the offices in a row down the outer wall, the public's floor along them from the front door in)
    const spine = (l, r) => { const o = shuffled(l.filter((p) => p.walled), rnd), open = shuffled(l.filter((p) => !p.walled), rnd), c = lineX(Math.max(short(o), Math.min(r[2] - Math.max(...open.map((p) => p.short)) - T, X(space.door.x) - space.door.w / 2 - 0.3, ((r[2] * sum(o)) / sum(l)) * (0.9 + 0.2 * rnd()))), false); if (!o.length || c == null || c < short(o) - 0.06) return null; const a = stack(o, [0, r[1], c, r[3]], true), b = a && stack(open, [c, r[1], r[2], r[3]], true); return b && [...a, ...b]; };
    // (the counter and something small beside it across the strip, the rest behind them, or before them)
    const desk = (l, r) => {
      const c = l.find((p) => typeOf(p).greets), m = shuffled(l.filter((p) => p !== c && !p.walled && p.want < 30), rnd)[0], rest = l.filter((p) => p !== c && p !== m); if (!c || !m || !rest.length) return null;
      const d = Math.max(short([c, m]), ((c.want + m.want) / (r[2] - r[0])) * (0.8 + 0.3 * rnd())), first = rnd() < 0.6 || rest.every((p) => p.walled), v = lineY(first ? r[1] + d : r[3] - d); if (v == null || Math.min(v - r[1], r[3] - v) < 1.9) return null;
      const lo2 = [r[0], r[1], r[2], v], hi2 = [r[0], v, r[2], r[3]], a = stack(shuffled([c, m], rnd), first ? lo2 : hi2, false), b = a && cut(R4(...(first ? hi2 : lo2)), rest, rnd, space); return b && [...a, ...b];
    };
    const how = (l, r) => (rnd() < 0.3 ? null : l === F ? (F.length > 2 ? (F.some((p) => p.walled) && rnd() < 0.5 ? spine(l, r) : desk(l, r)) : null) : l === K ? stack(across ? shuffled(l, rnd).sort((p, q) => !!(typeOf(p).work || typeOf(p).crew) - !!(typeOf(q).work || typeOf(q).crew)) : shuffled(l, rnd), r, false) : strip(l, r));
    for (const [l, r] of [[F, [0, 0, xw, yo]], [S, [0, yo, xw, D]], [K, [across ? 0 : xw, yb, W, D]], [far, [xf, 0, W, yb]]]) if (l.length) { const q = how(l, r) || cut(R4(...r), l, rnd, space); if (!q) return null; cells.push(...q); }
    return { plan: across ? 'works, across' : 'works ' + [S.length && 'strip', K.length && 'back', far.length && 'far'].filter(Boolean).join(' '), cells };
  };
  // one way to divide the whole floor: the walled rooms across the back, in a back corner, or in both;
  // the open areas on what is left. {plan, cells} or null
  const divide = (space, pieces, rnd) => {
    if (space.def && trucks(space.def)) return works(space, pieces, rnd);
    const { W, D } = space, walled = pieces.filter((p) => p.walled), open = pieces.filter((p) => !p.walled && p.type !== 'entry');
    if (!open.length) return null;
    const need = (l) => l.reduce((s, p) => s + (p.type === 'hall' ? 0 : p.want), 0) * (0.9 + 0.4 * rnd());
    // (never shallower than its rooms are narrow)
    // (nor so deep that the counter before the kitchen has no room to be served at)
    const before = Math.max(0, ...open.flatMap((p) => ((typeOf(p).onto || {}).kitchen ? [typeOf(p).onto.kitchen.deep[space.region] + T] : [])));
    const deep = (l, d) => { const least = Math.max(...l.map((p) => p.short)) + T; return snap(Math.max(before ? Math.min(d, D - before) : d, before ? least + Math.min(0.35 * rnd(), Math.max(0, D - before - least)) : least + 0.35 * rnd())); };
    const hallIn = (l) => l.find((p) => p.type === 'hall');
    const plans = walled.length ? ['back', ...(before ? ['back', 'back'] : []), 'left', 'right', 'left', 'right', ...(walled.length > 3 && W > 9 ? ['both'] : [])] : ['none'], roll = plans[Math.floor(rnd() * plans.length)], plan = (before && open.length === 1 && walled.length) || walled.some((p) => typeOf(p).big) ? 'back' : roll; // (one public room: all of the front, no floor left over beside the rooms)
    const cells = [], floor = [], end = space.def && open.length > 1 && open.find((p) => p.type === space.def.last), many = walled.some((p) => p.type === 'storage') ? 30 : 0;
    let across = null; for (let i = 0; end && !across && i < many; i++) across = band(space, walled, end, rnd);
    if (many && end && !across) return null;
    // (more kitchen than floor for the public, as at a takeout: the rooms may run further forward)
    const far = Math.max(0.55, Math.min(0.78, open.some((p) => typeOf(p).onto) || walled.some((p) => typeOf(p).big) ? (walled.reduce((s, p) => s + p.want, 0) / (W * D)) * 1.3 : 0));
    const corner = (l, right, wMax) => {
      const h = hallIn(l), m = need(l), least = before ? Math.min(1, m / (0.66 * D * wMax)) : 0.3, w = snap(Math.max(Math.min(1.6, wMax), wMax * (least + (1 - least) * rnd()))), d = deep(l, h && rnd() < 0.7 ? m / Math.max(1, w - h.width - T) : (m + (h ? w * (h.width + T) : 0)) / w);
      if (d > D * Math.max(0.72, walled.some((p) => typeOf(p).big) ? far : 0) || w > wMax + 0.01) return null;
      const xe = beside(space, 'x', right ? W - w : w, false, true), ye = beside(space, 'y', D - d, !right, right);
      if (xe == null || ye == null || xe < 1 || xe > W - 1) return null;
      const r = right ? [xe, ye, W, D] : [0, ye, xe, D], c = block(r, l, { front: true, left: right, right: !right }, space, rnd);
      return c && { r, c };
    };
    if (across) { cells.push(...across.cells); floor.push(...across.floor); }
    else if (plan === 'none') floor.push([0, 0, W, D]);
    else if (plan === 'back') {
      const h = hallIn(walled), big = walled.some((p) => typeOf(p).big), d = big ? snap(D - Math.max(2.8, open.reduce((s, p) => s + p.want, 0) / W) * (0.95 + 0.3 * rnd())) : deep(walled, need(walled) / Math.max(1, W - (h ? h.width + T : 0))); // (studios: all behind the lobby)
      if (d > D * (big ? 0.88 : far)) return null;
      const ye = beside(space, 'y', D - d, true, true), c = ye != null && block([0, ye, W, D], walled, { front: true }, space, rnd);
      if (!c) return null;
      cells.push(...c); floor.push([0, 0, W, ye]);
    } else if (plan === 'both') {
      // (staff at one side, the hall and the restrooms at the other)
      const a = walled.filter((p) => typeOf(p).who === 'public'), b = walled.filter((p) => !a.includes(p)), aRight = rnd() < 0.5;
      if (!a.length || !b.length) return null;
      const p = corner(a, aRight, W * 0.42), q = p && corner(b, !aRight, W * 0.42);
      if (!q) return null;
      const L = aRight ? q : p, Q = aRight ? p : q, yl = L.r[1], yr = Q.r[1], y = Math.min(yl, yr), xl = L.r[2], xr = Q.r[0];
      cells.push(...L.c, ...Q.c); floor.push([0, 0, W, y], [xl, y, xr, D]);
      if (yl > y + 0.01) floor.push([0, y, xl, yl]); if (yr > y + 0.01) floor.push([xr, y, W, yr]);
    } else {
      // (past them, a way through at the least, or an area)
      const k = corner(walled, plan === 'right', W - (rnd() < 0.5 || W < 4 ? R.REGIONS[space.region].aisle + T : 2.2));
      if (!k) return null;
      const [x0, y0, x1] = k.r, right = plan === 'right';
      cells.push(...k.c);
      // (the L of floor round it cut one way or the other)
      if (rnd() < 0.5) floor.push([0, 0, W, y0], right ? [0, y0, x0, D] : [x1, y0, W, D]);
      else floor.push(right ? [x0, 0, W, y0] : [0, 0, x1, y0], right ? [0, 0, x0, D] : [x1, 0, W, D]);
    }
    let list = open.slice(), front = null;
    // (the counter laid along the kitchen's wall, the rest of the floor before it and beside it)
    if (across) { front = across.last; list = list.filter((p) => p !== end); }
    const serve = before && open.length > 1 && rnd() < 0.85 && open.find((p) => (typeOf(p).onto || {}).kitchen), cook = serve && cells.find((c) => c.type === 'kitchen');
    if (cook) {
      const q = typeOf(serve).onto.kitchen, y = cook.rect[1], i = floor.findIndex((r) => Math.abs(r[3] - y) < 0.002 && Math.min(r[2], cook.rect[2]) - Math.max(r[0], cook.rect[0]) >= q.run[space.region] + 0.05);
      if (i < 0) return null;
      const f = floor[i], lo = Math.max(f[0], cook.rect[0]), hi = Math.min(f[2], cook.rect[2]), deep0 = q.deep[space.region] + T / 2 + 0.02, all = f[3] - f[1], m = Math.min(serve.want, serve.hi * 0.9, W * D * 0.24);
      if (all < deep0) return null;
      let d = snap(Math.min(all, Math.max(deep0, Math.min(deep0 + 2, Math.sqrt(m * 0.6)) * (0.9 + 0.2 * rnd())) + 0.03)); if (all - d < 2.5) d = all;
      const w = Math.min(hi - lo, Math.max(q.run[space.region] + 0.05, m / d)), at = [lo, hi - w, (lo + hi - w) / 2][Math.floor(rnd() * 3)]; let a = snap(at), b = snap(at + w);
      if (a - f[0] < 2.0) a = f[0]; if (f[2] - b < 2.0) b = f[2];
      const y1 = rd(f[3] - d), wide = rnd() < 0.5, rest = wide ? [[f[0], f[1], f[2], y1], [f[0], y1, a, f[3]], [b, y1, f[2], f[3]]] : [[f[0], f[1], a, f[3]], [a, f[1], b, y1], [b, f[1], f[2], f[3]]];
      floor.splice(i, 1, ...rest.filter((r) => r[2] - r[0] > 0.02 && r[3] - r[1] > 0.02)); if (!floor.length) return null;
      front = Object.assign({}, serve, { rect: [rd(a), y1, rd(b), f[3]] }); list = list.filter((p) => p !== serve);
    }
    // (more corners than pieces: another of the kind that goes anywhere, or one area going round the
    // corner: its part, floor of its own)
    for (let n = 2; list.length < floor.length; n++) { const mine = front ? open.filter((q) => q !== serve && !(across && q === end)) : open, p = mine.find(again); if (n > 4) return null; if (!p || rnd() < 0.5) { const o = mine[Math.floor(rnd() * mine.length)]; list.push(Object.assign({}, o, { id: o.id + '-part' + n, part: o.id, want: o.want * 0.3, extra: true })); continue; } let k = n; while (list.some((q) => q.id === p.type + '-' + k)) k++; list.push(Object.assign({}, p, { id: p.type + '-' + k, want: p.want / 2, extra: true })); }
    const m = floor.reduce((s, r) => s + areaOf(r), 0), sum = list.reduce((s, p) => s + p.want, 0), scaled = () => list.map((p) => Object.assign({}, p, { want: (p.want * m) / sum })), c = (across && rnd() < 0.9 && (aisles(space, floor, list, rnd) || aisles(space, floor, list, rnd) || aisles(space, floor, list, rnd))) || (space.def && space.def.redeal ? redeal(floor, scaled(), rnd, space, cells) : deal(floor, scaled(), rnd, space));
    return c && { plan: across ? 'band' : plan, cells: [...cells, ...(front ? [front] : []), ...c] };
  };

  // the rooms that open off another (off: the storeroom off the kitchen) are divided as one with it, then cut
  // from it: a strip along any side of it but the front, wide enough to be a room (now and then they are
  // left to fall beside each other by themselves). {list, split(cells)}
  const joined = (space, pieces, rnd) => {
    const of = (p) => p.off && pieces.find((q) => q.type === p.off), subs = pieces.filter(of); if (!subs.length || rnd() < 0.35) return { list: pieces, split: (c) => c };
    const list = pieces.filter((p) => !subs.includes(p)).map((p) => { const l = subs.filter((q) => of(q) === p); return l.length ? Object.assign({}, p, { want: p.want + l.reduce((s, q) => s + q.want, 0) }) : p; });
    const split = (cells) => {
      const out = cells.slice();
      for (const s of subs) {
        const i = out.findIndex((c) => c.type === s.off); if (i < 0) return null;
        const c = out[i], [x0, y0, x1, y1] = c.rect, w = x1 - x0, d = y1 - y0, m = (areaOf(c.rect) * s.want) / c.want, side = d > w * 1.25 ? (rnd() < 0.8 ? 'back' : rnd() < 0.5 ? 'left' : 'right') : w > d * 1.25 ? (rnd() < 0.85 ? (rnd() < 0.5 ? 'left' : 'right') : 'back') : ['back', 'left', 'right'][Math.floor(rnd() * 3)];
        const e = side === 'back' ? w : d, t = Math.max(s.short + T + 0.02, e / 3.4 + T, (m / e) * (0.9 + 0.25 * rnd())), // (never a corridor)
          at = (v, ax, lo, hi) => beside(space, ax, snap(v), lo, hi);
        const u = side === 'back' ? at(y1 - t, 'y', x0 < 0.01, x1 > space.W - 0.01) : at(side === 'left' ? x0 + t : x1 - t, 'x', y0 < 0.01, y1 > space.D - 0.01);
        if (u == null || (side === 'back' ? u < y0 + 1.5 || u > y1 - 0.9 : u < x0 + 0.9 || u > x1 - 0.9)) return null;
        const mine = side === 'back' ? [x0, u, x1, y1] : side === 'left' ? [x0, y0, u, y1] : [u, y0, x1, y1], rest = side === 'back' ? [x0, y0, x1, u] : side === 'left' ? [u, y0, x1, y1] : [x0, y0, u, y1];
        out[i] = Object.assign({}, c, { rect: rest, want: c.want - s.want }); out.push(Object.assign({}, s, { rect: mine }));
      }
      return out;
    };
    return { list, split };
  };

  // rooms along halls, as many as fit: the open areas across the front, behind them rows of rooms (as
  // deep as R.AREAS' deep) with halls between, front to back, or one hall across. Each row is cut into
  // the staff's rooms, the restrooms and rooms of mixed sizes. The back door is always off a hall.
  const ROWS = ['SH', 'HS', 'SHS', 'SHS', 'HSSH', 'SHSHS', 'SHSSH', 'HSSHS', 'SHSSHS', 'SHSSHSHS', 'SHSSHSSHS'];
  const suites = (space, pieces, rnd) => {
    const { W, D, region } = space, reg = R.REGIONS[region], tmpl = pieces.find((p) => p.rooms), A = typeOf(tmpl), kinds = Object.values(A.rooms[region]), [d0, d1] = A.deep[region].map((v) => v + T);
    const open = pieces.filter((p) => !p.walled && p.type !== 'entry'), staff = pieces.filter((p) => p.walled && !p.rooms && p.type !== 'hall'), wide = [reg.hallRooms[0] + T + 0.05, reg.hallRooms[1] + T + 0.05], back = space.backAt, short = tmpl.short + T;
    if (!open.length) return null;
    const wantOpen = open.reduce((s, p) => s + p.want, 0), across = W > 6 && rnd() < (D / W < 1.05 ? 0.5 : 0.15), meets = (side, y) => R.wallOk(space.windows, [], side, y - T / 2, y + T / 2), y00 = Math.max(...open.map((p) => (typeOf(p).greets && (open.length === 1 || p.type === 'reception' || p.type === 'box office') ? Math.max(p.short, region === 'jp' ? 2.3 : 2.75) : p.short))) + T / 2 + 0.02; // (a lobby that is all the front: deep enough for its desk, and to stand at it)
    const pushed = across || rnd() < 0.4; // (its line moved past the side windows, or a side row run to the front beside them)
    let y0 = null; for (let u = Math.max(y00 + 0.05, Math.min(D * 0.45, (wantOpen / W) * (0.95 + 0.5 * rnd()))); (y0 == null || y0 < y00) && u < D * 0.6; u += 0.25) y0 = pushed ? beside(space, 'y', snap(u), true, true) : snap(u);
    if (y0 == null || D - y0 < short + 1) return null;
    const cells = [], halls = [], rows = [], hall = (r) => halls.push({ type: 'hall', walled: true, must: true, rect: r.map(rd) });
    let plan, mouths = [];
    const long = { l: false, r: false }; // (a side row running on to the front, beside the open areas)
    if (across) {
      // (one hall from side to side, a row before it and one behind, a short one out to the front)
      const h = wide[0], left = D - y0 - h, a = snap(Math.max(d0, Math.min(d1, left * (0.42 + 0.16 * rnd())))), b = left - a;
      if (b < d0 || b > d1) return null;
      const y1 = beside(space, 'y', y0 + a, true, true), y2 = y1 != null && beside(space, 'y', y1 + h, true, true);
      if (y1 == null || y2 == null || y2 - y1 < h - 0.02 || y2 - y1 > h + 0.5) return null;
      const spots = [0, (W - h) / 2, W - h, snap(rnd() * (W - h))], x = Math.max(0, Math.min(W - h, spots[Math.floor(rnd() * 4)])), ok = (u) => u < 0.01 || u >= short;
      if (!ok(x) || !ok(W - x - h)) return null;
      hall([0, y1, W, y2]); hall([x, y0, x + h, y1]); mouths = [[x, x + h]];
      if (x > 0.01) rows.push({ rect: [0, y0, x, y1], by: 'x' }); if (x + h < W - 0.01) rows.push({ rect: [x + h, y0, W, y1], by: 'x' });
      if (back != null) {
        const u = rd(Math.max(0, Math.min(W - h, back - h / 2)));
        if (Math.abs(u + h / 2 - back) > 0.05 || !ok(u) || !ok(W - u - h)) return null;
        hall([u, y2, u + h, D]);
        if (u > 0.01) rows.push({ rect: [0, y2, u, D], by: 'x' }); if (u + h < W - 0.01) rows.push({ rect: [u + h, y2, W, D], by: 'x' });
      } else rows.push({ rect: [0, y2, W, D], by: 'x' });
      plan = 'across' + (x < 0.01 || x + h > W - 0.01 ? ' side' : '');
    } else {
      const fits = ROWS.filter((q) => { const n = [...q].filter((c) => c === 'S').length, left = W - (q.length - n) * wide[0]; return left / n >= d0 && left / n <= d1; });
      if (!fits.length) return null;
      const q = fits[Math.floor(rnd() * fits.length)], hw = [...q].map((c, i) => (c === 'H' ? wide[q[i - 1] === 'S' && q[i + 1] === 'S' ? 0 : 1] : 0)), n = [...q].filter((c) => c === 'S').length;
      const w = [...q].map((c, i) => (c === 'H' ? hw[i] : 0.88 + 0.24 * rnd())), sumS = w.reduce((s, v, i) => s + (hw[i] ? 0 : v), 0), left = W - hw.reduce((s, v) => s + v, 0);
      for (let i = 0; i < q.length; i++) if (!hw[i]) w[i] = (w[i] / sumS) * left;
      // (a hall moved to end at the back door, where one can be)
      let thru = -1;
      if (back != null) for (const i of shuffled([...q].map((c, k) => k).filter((k) => hw[k]), rnd)) {
        const at = back - hw[i] / 2, L = [], Q = []; for (let k = 0; k < q.length; k++) if (!hw[k]) (k < i ? L : Q).push(k);
        const a = at - hw.slice(0, i).reduce((s, v) => s + v, 0), b = left - a;
        if ((L.length ? a / L.length < d0 || a / L.length > d1 : Math.abs(a) > 0.05) || (Q.length ? b / Q.length < d0 || b / Q.length > d1 : Math.abs(b) > 0.05)) continue;
        for (const k of L) w[k] = a / L.length; for (const k of Q) w[k] = b / Q.length; thru = i; break;
      }
      const x = [0]; for (const v of w) x.push(x[x.length - 1] + v);
      for (let i = 1; i < q.length; i++) x[i] = thru >= 0 ? rd(x[i]) : snap(x[i]); x[q.length] = W;
      const end = new Array(q.length).fill(D);
      if (back != null && thru < 0) {
        // (or a hall along the back, from the nearest one to the door)
        const c = [...q].findIndex((_, i) => back >= x[i] && back < x[i + 1]), hs = [...q].map((_, k) => k).filter((k) => hw[k]), near = hs.reduce((u, v) => (Math.abs(v - c) < Math.abs(u - c) ? v : u)), a = Math.min(c, near), b = Math.max(c, near), yc = beside(space, 'y', D - wide[0], a === 0, b === q.length - 1);
        if (yc == null || yc < D - wide[0] - 0.5 || (a > 0 && !R.wallOk([], [{ wall: 'back', x: back, w: 0.9 }], 'back', x[a] - T / 2, x[a] + T / 2)) || (b < q.length - 1 && !R.wallOk([], [{ wall: 'back', x: back, w: 0.9 }], 'back', x[b + 1] - T / 2, x[b + 1] + T / 2))) return null;
        for (let i = a; i <= b; i++) end[i] = yc;
        hall([x[a], yc, x[b + 1], D]);
      } else if (thru < 0 && n <= 2 && rnd() < 0.5) {
        // (no way out there: one big room across the end)
        const hi = A.m2[region][1], p = Math.min(hi / W - 0.3, 2.6 + 2 * rnd()), yc = p > short && beside(space, 'y', snap(D - p), true, true);
        if (yc && yc > y0 + short) { end.fill(yc); cells.push({ type: tmpl.type, walled: true, rect: [0, yc, W, D] }); }
      }
      for (const [s, side, c] of [['l', 'left', 0], ['r', 'right', q.length - 1]]) {
        const u = s === 'l' ? x[1] : x[c], ok = !hw[c] && n > 1 && (s === 'l' ? u < space.door.x - space.door.w / 2 - 0.6 : u > space.door.x + space.door.w / 2 + 0.6) && R.wallOk(space.windows, [], 'front', u - T / 2, u + T / 2);
        if (meets(side, y0) ? ok && rnd() < 0.3 : true) { if (!ok) return null; long[s] = true; }
      }
      for (let i = 0; i < q.length; i++) if (hw[i]) { hall([x[i], y0, x[i + 1], end[i]]); mouths.push([x[i], x[i + 1]]); } else rows.push({ rect: [x[i], (i === 0 && long.l) || (i === q.length - 1 && long.r) ? 0 : y0, x[i + 1], end[i]], by: 'y' });
      long.at = [x[1], x[q.length - 1]];
      plan = ([q, [...q].reverse().join('')].sort()[0]) + (cells.length ? ' end' : '');
    }
    // the front: wider than its open areas can fill, a room at one side of it, or at each
    let f0 = long.l ? long.at[0] : 0, f1 = long.r ? long.at[1] : W;
    if (f1 - f0 < 2) return null;
    const spare = () => (f1 - f0) * y0 - wantOpen * 1.15;
    for (const side of shuffled(['l', 'r'], rnd)) {
      if (long[side]) continue;
      const most = side === 'l' ? Math.min(space.door.x - space.door.w / 2 - 0.6, ...mouths.map((m) => m[0])) : W - Math.max(space.door.x + space.door.w / 2 + 0.6, ...mouths.map((m) => m[1]));
      const len = Math.min(most, spare() / y0, (A.m2[region][1] - 1) / y0, y0 * 2.2);
      if (len < Math.max(short, (A.m2[region][0] + 0.6) / (y0 - T))) continue;
      const u = beside(space, 'x', snap(side === 'l' ? len : W - len), true, false);
      if (u == null || (side === 'l' ? u > most + 0.01 : W - u > most + 0.01)) continue;
      cells.push({ type: tmpl.type, walled: true, rect: side === 'l' ? [0, 0, u, y0] : [u, 0, W, y0] });
      if (side === 'l') f0 = u; else f1 = u;
    }
    const m = (f1 - f0) * y0, sum = open.reduce((s, p) => s + p.want, 0), c = deal([[f0, 0, f1, y0]], open.map((p) => Object.assign({}, p, { want: (p.want * m) / sum })), rnd, space);
    if (!c) return null;
    // the staff's rooms and the restrooms, each to a row with the length for it; then the rest in rooms
    for (const r of rows) { const [a, b, e, f] = r.rect; r.deep = (r.by === 'y' ? e - a : f - b) - T; r.len = r.by === 'y' ? f - b : e - a; r.left = r.len; r.list = []; }
    for (const p of shuffled(staff, rnd)) {
      const w = (r) => Math.max(p.short + T + (p.type === 'restroom' ? 0.04 : 0.02), reg.door[p.type === 'restroom' ? 1 : 0] + 0.24 + 2 * T, (p.want * (0.95 + 0.2 * rnd())) / r.deep + T), l = rows.filter((r) => r.left >= w(r) + 0.3 && r.deep >= p.short), r = l[Math.floor(rnd() * l.length)];
      if (!r) return null;
      const v = w(r); r.left -= v; r.list.push({ p, w: v, key: p.type === 'kitchen' ? rnd() * 0.5 : 0.35 + rnd() });
    }
    for (const r of rows) {
      const rooms = [], least = Math.max(short, A.m2[region][0] / r.deep + T, r.deep / 2.6 + T), most = Math.min(A.m2[region][1] / r.deep, r.deep * 2.4) + T;
      // (sizes rolled till the row is full, a few times over: the closest fit)
      if (r.left >= least) for (let i = 0, off = 9; i < 8; i++) {
        const l = []; let s = 0;
        while (s < r.left - least * 0.5) { let t = rnd(), k = kinds[0]; for (const q of kinds) { k = q; if ((t -= q[2]) < 0) break; } const v = Math.max(least, Math.min(most, (k[0] + (k[1] - k[0]) * rnd()) / r.deep + T)); l.push(v); s += v; }
        const o = Math.abs(Math.log(s / r.left)) + (l.some((v) => (v * r.left) / s < least - 0.01) ? 5 : 0); if (o < off) { off = o; rooms.length = 0; rooms.push(...l); }
      }
      r.left -= rooms.reduce((s, v) => s + v, 0);
      if (!rooms.length && r.left > r.len * 0.3) return null;
      // (what is left over goes to the rooms, the smallest first; with none, to the row's others)
      const own = r.list.map((q) => q.w), to = rooms.length ? rooms : own;
      if (!to.length) return null;
      const s = to.reduce((u, v) => u + v, 0); for (let i = 0; i < to.length; i++) to[i] *= 1 + r.left / s;
      if (!rooms.length) r.list.forEach((q, i) => { q.w = own[i]; });
      rooms.forEach((v, i) => r.list.push({ p: tmpl, w: v, key: !i && r.by === 'y' && r.rect[1] < 0.01 ? -1 : rnd() }));
      r.list.sort((a, b) => a.key - b.key);
      let u = r.by === 'y' ? r.rect[1] : r.rect[0]; const stop = r.by === 'y' ? r.rect[3] : r.rect[2];
      for (let i = 0; i < r.list.length; i++) {
        const q = r.list[i]; let v = i === r.list.length - 1 ? stop : snap(u + q.w);
        if (v !== stop) v = r.by === 'y' ? beside(space, 'y', v, r.rect[0] < 0.01, r.rect[2] > W - 0.01) : beside(space, 'x', v, false, r.rect[3] > D - 0.01);
        if (v == null || v <= u + 0.5) return null;
        const o = { type: q.p.type, walled: true, must: q.p.must, rect: (r.by === 'y' ? [r.rect[0], u, r.rect[2], v] : [u, r.rect[1], v, r.rect[3]]).map(rd) };
        if (!q.p.rooms) o.id = q.p.id;
        cells.push(o); u = v;
      }
    }
    // (numbered as they are met: front to back)
    const l = cells.filter((q) => q.type === tmpl.type).sort((a, b) => a.rect[1] - b.rect[1] || a.rect[0] - b.rect[0]);
    if (l.length < 2) return null;
    l.forEach((q, i) => { q.id = tmpl.type + '-' + (i + 1); });
    halls.forEach((q, i) => { q.id = i ? 'hall-' + (i + 1) : 'hall'; });
    return { plan, cells: [...cells, ...halls, ...c], suites: true };
  };

  // def.works: what stands in at each overhead door: [{what, rect, door: [a, b]}]
  const standsOf = (space, B) => {
    if (!space.def || !trucks(space.def)) return [];
    const l0 = space.def.works.stands, l = (space.windows || []).filter((w) => w.overhead), c = B.tiles.find((q) => typeOf(q).bay), flip = space.door.x > l[0].a; if (flip) l.reverse();
    return l.map((w, i) => { const what = C.standOf(space, i, c.net[3]), m = (w.a + w.b) / 2, [sw, sl] = what ? R.STANDS[what] : [0, 0]; return { what, door: [w.a, w.b], rect: [m - sw / 2, R.STANDGAP.door, m + sw / 2, R.STANDGAP.door + sl].map(rd) }; }).filter((s) => s.what).flatMap((s, i) => {
      // (a deep bay: another nosed in behind it)
      const from = s.rect[3] + R.STANDGAP.end, next = space.def.works.behind || l0[(i + 1) % l0.length], v = [next, 'van', 'pickup'].find((q) => from + R.STANDS[q][1] + R.STANDGAP.end <= c.net[3]), m = (s.door[0] + s.door[1]) / 2;
      return v ? [s, { what: v, door: s.door, rect: [m - R.STANDS[v][0] / 2, from, m + R.STANDS[v][0] / 2, from + R.STANDS[v][1]].map(rd) }] : [s];
    });
  };

  // ---- small areas laid on others (a stage, a DJ's booth) ----------------------------------------------
  // each against a wall of the area it lies on, clear of windows, doors and the floor before them, open
  // floor before it: [{id, kind, room: 0, rect, inset, on, wall}], or null when one it must have won't fit
  C.lay = (space, B, pieces, rnd) => {
    const { W, D, region } = space, plan = B.plan, m2 = W * D, out = [], hits = (a, b, g = 0) => a[0] < b[2] + g && a[2] > b[0] - g && a[1] < b[3] + g && a[3] > b[1] - g;
    const keep = plan.doors.map((d) => {
      if (d.wall === 'front') return [d.x - d.w / 2 - 0.4, 0, d.x + d.w / 2 + 0.4, 1.9]; if (d.wall === 'back') return [d.x - d.w / 2 - 0.15, D - 1.3, d.x + d.w / 2 + 0.15, D];
      const w = plan.walls[d.wi], h = d.w / 2 + 0.12; return w.x1 - w.x0 < w.y1 - w.y0 ? [d.at[0] - 1.1, d.at[1] - h, d.at[0] + 1.1, d.at[1] + h] : [d.at[0] - h, d.at[1] - 1.1, d.at[0] + h, d.at[1] + 1.1];
    });
    // (where a truck comes in and stands: nothing against the walls there)
    const stands = standsOf(space, B); for (const s of stands) keep.push([s.door[0], 0, s.door[1], s.rect[3] + 0.6]);
    // (a wall's face along one side of an area, u0 to u1 along it, or null)
    const facing = (side, at) => plan.walls.filter((w) => { const up = w.x1 - w.x0 < w.y1 - w.y0; return up === (side !== 'back') && Math.abs((up ? w.x0 + w.x1 : w.y0 + w.y1) / 2 - at) < 0.08; });
    const face = (side, at, u0, u1, walls) => {
      if ((side === 'left' && at < 0.01) || (side === 'right' && at > W - 0.01) || (side === 'back' && at > D - 0.01)) return (space.windows || []).some((q) => q.wall === side && q.b > u0 - 0.05 && q.a < u1 + 0.05) ? null : at;
      for (const w of walls) { const up = side !== 'back'; if ((up ? w.y0 : w.x0) <= u0 + 0.01 && (up ? w.y1 : w.x1) >= u1 - 0.01) return side === 'left' ? w.x1 : up ? w.x0 : w.y0; }
      return null;
    };
    for (const p of pieces) {
      const L = typeOf(p).lies, roomAt = (c) => (B.plan.areas.find((q) => q.id === c.id) || {}).room || 0, near = L.by && out.find((o) => o.kind === L.by), hosts = L.on.flatMap((k) => B.tiles.filter((c) => c.type === k && !c.part).sort((a, b) => (a.id < b.id ? -1 : 1)));
      const nigh = L.nigh && B.tiles.find((c) => c.type === L.nigh), off = (r) => Math.max(0, r[0] - nigh.net[2], nigh.net[0] - r[2]) + Math.max(0, r[1] - nigh.net[3], nigh.net[1] - r[3]);
      if (nigh) hosts.sort((a, b) => (a === nigh) - (b === nigh) || off(a.net) - off(b.net));
      const one = (list, id) => {
        for (const k of [1, 0.75, 0.5, 0]) {
          const g = Math.min(1, m2 / L.grow) * (0.8 + 0.4 * rnd()) * k, w = snap(L.w[region][0] + (L.w[region][1] - L.w[region][0]) * Math.min(1, g)), d = snap(L.d[region][0] + (L.d[region][1] - L.d[region][0]) * Math.min(1, g));
          for (const c of list) {
            const [x0, y0, x1, y1] = c.net, found = [];
            // (beside the front door, its back to the front wall or, further in, facing who comes in)
            if (L.door) {
              const q = space.door, off = q.w / 2 + 0.42;
              for (const r of [[q.x + off, 0, q.x + off + w, d], [q.x - off - w, 0, q.x - off, d], ...(D > 9 && !L.flat ? [[q.x + 0.3, 2.0, q.x + 0.3 + L.w[region][0], 2.0 + L.d[region][0]], [q.x - 0.3 - L.w[region][0], 2.0, q.x - 0.3, 2.0 + L.d[region][0]]] : [])])
                if (!(r[0] < x0 - 0.01 || r[1] < y0 - 0.01 || r[2] > x1 + 0.01 || r[3] > y1 + 0.01) && !keep.some((z) => hits(r, z)) && !out.some((o) => hits(r, o.rect, 0.02) || (o.front && hits(r, o.front)))) found.push(r);
              if (!found.length) continue;
              const near0 = found.filter((r) => r[1] < 1), l = near0.length && rnd() < 0.8 ? near0 : found, r = l[Math.floor(rnd() * l.length)];
              out.push({ id, kind: p.type, room: 0, rect: r.map(rd), inset: true, on: c.id, wall: r[1] < 1 ? 'front' : null });
              return true;
            }
            // (along the front glass, clear of the door)
            if (L.glass) {
              for (const q of space.windows || []) if (q.wall === 'front' && y0 < 0.01) {
                const a = Math.max(x0, q.a - 0.1), b = Math.min(x1, q.b + 0.1); if (b - a < L.w[region][0]) continue;
                const l = Math.min(b - a, Math.max(w, L.w[region][0])), u = [a, b - l, (a + b - l) / 2][Math.floor(rnd() * 3)], r = [u, 0, u + l, d], f = [u, 0, u + l, d + L.clear];
                if (!keep.some((z) => hits(r, z)) && !out.some((o) => hits(f, o.rect) || (o.front && hits(r, o.front))) && !plan.walls.some((z) => hits(f, [z.x0, z.y0, z.x1, z.y1], -0.02))) found.push({ r, f });
              }
              if (!found.length) continue;
              const g = found[Math.floor(rnd() * found.length)]; out.push({ id, kind: p.type, room: 0, rect: g.r.map(rd), inset: true, on: c.id, wall: 'front', front: g.f.map(rd) });
              return true;
            }
            for (const side of ['left', 'right', 'back']) {
              const [a, b, at] = side === 'left' ? [y0, y1, x0] : side === 'right' ? [y0, y1, x1] : [x0, x1, y1], n = Math.floor((b - a - w) / 0.2), walls = n >= 0 ? facing(side, at) : [];
              for (let i = 0; i <= n + 1 && n >= 0; i++) {
                const u = i > n ? b - w : a + i * 0.2, q = face(side, at, u, u + w, walls); if (q == null) continue;
                const r = side === 'left' ? [q, u, q + d, u + w] : side === 'right' ? [q - d, u, q, u + w] : [u, q - d, u + w, q], f = side === 'left' ? [q, u, q + d + L.clear, u + w] : side === 'right' ? [q - d - L.clear, u, q, u + w] : [u, q - d - L.clear, u + w, q];
                if (r[0] < x0 - 0.07 || r[1] < y0 - 0.07 || r[2] > x1 + 0.07 || r[3] > y1 + 0.07 || f[0] < 0 || f[1] < 0 || f[2] > W) continue;
                // (nothing for the public against the wall the cooks work along)
                if (L.notBy && B.tiles.some((t) => t.type === L.notBy && hits(r, t.rect, 0.2))) continue;
                if (stands.some((s) => hits(r, s.rect, 0.85))) continue; // (room to walk between it and the truck)
                if (L.inner && r[1] < Math.min(2.2, D * 0.28)) continue;
                if (keep.some((z) => hits(r, z)) || out.some((o) => hits(r, o.rect, 0.02) || hits(f, o.rect) || (o.front && hits(r, o.front))) || plan.walls.some((z) => hits(f, [z.x0, z.y0, z.x1, z.y1], -0.02))) continue;
                if (near) { const gap = Math.max(0, r[0] - near.rect[2], near.rect[0] - r[2]) + Math.max(0, r[1] - near.rect[3], near.rect[1] - r[3]); if (gap > 1.3) continue; }
                const t = b - a - w < 0.05 ? 0.5 : (u - a) / (b - a - w); found.push({ r, f, side, mid: 1 - Math.abs(t - 0.5) * 2 });
              }
            }
            if (!found.length) continue;
            if (nigh) { const least = Math.min(...found.map((q) => off(q.r))); for (let i = found.length - 1; i >= 0; i--) if (off(found[i].r) > least + 0.8) found.splice(i, 1); }
            const mid = rnd() < 0.62, side = found[Math.floor(rnd() * found.length)].side, l = near ? found : found.filter((q) => q.side === side), best = l.reduce((u, v) => ((mid ? v.mid > u.mid : v.mid < u.mid) ? v : u));
            out.push({ id, kind: p.type, room: roomAt(c), rect: best.r.map(rd), inset: true, on: c.id, wall: best.side, front: best.f.map(rd) });
            return true;
          }
        }
        return false;
      };
      if (L.each) { let i = 0; for (const c of hosts) if (!one([c], i++ ? p.id + '-' + i : p.id) && p.must) return null; if (!hosts.length && p.must) return null; } else if (!one(hosts, p.id) && p.must) return null;
    }
    return out;
  };

  // ---- walls, doors, ways --------------------------------------------------------------------------
  // where two cells touch: {side: 'x' (a line x = at) or 'y', at, a, b (along it), low: the cell on its
  // low side}, or null
  const touch = (p, q) => {
    const A = p.rect, B = q.rect; if (A[2] < B[0] - 0.01 || B[2] < A[0] - 0.01 || A[3] < B[1] - 0.01 || B[3] < A[1] - 0.01) return null; // (nowhere near: most pairs)
    const on = (u, v) => Math.abs(u - v) < 0.002;
    if (on(A[2], B[0]) || on(B[2], A[0])) { const a = Math.max(A[1], B[1]), b = Math.min(A[3], B[3]); return b - a > 0.02 ? { side: 'x', at: on(A[2], B[0]) ? A[2] : A[0], a, b, low: on(A[2], B[0]) ? p : q } : null; }
    if (on(A[3], B[1]) || on(B[3], A[1])) { const a = Math.max(A[0], B[0]), b = Math.min(A[2], B[2]); return b - a > 0.02 ? { side: 'y', at: on(A[3], B[1]) ? A[3] : A[1], a, b, low: on(A[3], B[1]) ? p : q } : null; }
    return null;
  };
  // the walls between cells: a line wherever a walled room meets anything, runs joined, their ends into
  // the walls they meet
  const wallsOf = (space, touches) => {
    const lines = new Map();
    for (const t of touches) if ((t.p.walled || t.q.walled || t.split) && !t.open) { const k = t.side + rd(t.at); if (!lines.has(k)) lines.set(k, { side: t.side, at: t.at, l: [] }); lines.get(k).l.push([t.a, t.b]); }
    const out = [];
    for (const { side, at, l } of lines.values()) {
      const runs = [];
      for (const [a, b] of l.sort((u, v) => u[0] - v[0])) { const r = runs[runs.length - 1]; if (r && a <= r[1] + 0.002) r[1] = Math.max(r[1], b); else runs.push([a, b]); }
      const end = side === 'x' ? space.D : space.W;
      for (const [a, b] of runs) { const u = a < 0.002 ? 0 : a - T / 2, v = b > end - 0.002 ? end : b + T / 2; out.push(side === 'x' ? { x0: rd(at - T / 2), y0: rd(u), x1: rd(at + T / 2), y1: rd(v) } : { x0: rd(u), y0: rd(at - T / 2), x1: rd(v), y1: rd(at + T / 2) }); }
    }
    return out;
  };
  // the cell the front door opens into, and a rect clear of the walls round a cell
  const inner = (c, touches) => {
    const r = c.rect.slice();
    for (const t of touches) {
      if (t.p !== c && t.q !== c) continue;
      if (!(t.p.walled || t.q.walled || t.split) || t.open) continue;
      const lo = t.low === c, k = t.side === 'x' ? (lo ? 2 : 0) : lo ? 3 : 1, len = t.side === 'x' ? c.rect[3] - c.rect[1] : c.rect[2] - c.rect[0];
      // (a side only partly on a wall keeps its line: the wall stands in it there)
      const all = touches.filter((u) => (u.p === c || u.q === c) && u.side === t.side && Math.abs(u.at - t.at) < 0.002 && (u.p.walled || u.q.walled || u.split) && !u.open).reduce((s, u) => s + u.b - u.a, 0);
      if (all > len - 0.02) r[k] = rd(t.at + (lo ? -T / 2 : T / 2));
    }
    return r;
  };
  // C.build(space, cells, rnd): the finished division, or {fail: why}
  C.build = (space, cells0, rnd = rng(1)) => {
    const { W, D } = space, reg = R.REGIONS[space.region], cells = cells0.map((c) => Object.assign({ id: c.type }, c, { walled: !!typeOf(c).walled })), fail = (why) => ({ fail: why });
    const tiles = cells.filter((c) => c.type !== 'entry'), touches = [];
    for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) { const t = touch(tiles[i], tiles[j]); if (t) touches.push(Object.assign(t, { p: tiles[i], q: tiles[j] }, tiles[i].type === 'hall' && tiles[j].type === 'hall' ? { open: true } : {})); }
    // (a workshop's floor walled off from the public's part: R.AREAS' works)
    const onWorks = (q) => !!typeOf(q).works; for (const t of touches) if (!t.p.walled && !t.q.walled && onWorks(t.p) !== onWorks(t.q)) t.split = true;
    for (const c of tiles) c.net = inner(c, touches);
    const around = (c) => touches.filter((t) => t.p === c || t.q === c).map((t) => ({ t, o: t.p === c ? t.q : t.p }));
    const walls = wallsOf(space, touches), front = { wall: 'front', x: space.door.x, w: space.door.w, leaves: space.door.leaves || 1, open: space.door.open || 'swing' };
    const doors = [front];
    if (space.backAt != null) doors.push({ wall: 'back', kind: 'back', x: space.backAt, w: 0.9, out: true });
    for (const b of space.bays || []) doors.push({ wall: 'front', kind: 'bay', x: b.x, w: b.w, ...(b.h ? { h: b.h } : {}), top: b.h || 3.6, locked: true, open: b.open || 'roll' });
    const hit = R.wallHits({ room: { W, D }, walls, windows: space.windows, doors });
    if (hit.length) return fail(hit[0]);
    const wallAt = (t, u) => walls.findIndex((w) => (t.side === 'x' ? Math.abs((w.x0 + w.x1) / 2 - t.at) < 0.003 && w.y0 <= u && w.y1 >= u && w.y1 - w.y0 > w.x1 - w.x0 : Math.abs((w.y0 + w.y1) / 2 - t.at) < 0.003 && w.x0 <= u && w.x1 >= u && w.x1 - w.x0 > w.y1 - w.y0));
    // each walled room's one door, from the first kind of place it may open off (the rules' order), the
    // widest wall between; never one it is kept apart from; the public never led through staff rooms
    const links = [];
    for (const c of tiles.filter((q) => q.walled)) {
      const A = typeOf(c), wide = c.type === 'hall' ? 0 : A.opening ? A.opening[space.region] : reg.door[c.type === 'restroom' ? 1 : 0], room = Math.max(A.frame || 0, wide + 0.24);
      const next = A.next || openKinds();
      let best = null;
      for (const { t, o } of around(c)) {
        if (c.off && o.type !== c.off && cells.some((q) => q.type === c.off)) continue;
        const O = typeOf(o), k = rankIn(next, o.type);
        if (k < 0 || (A.apart || []).includes(o.type) || (O.apart || []).includes(c.type) || (A.who === 'public' && O.who === 'staff' && !((O.works || O.bay) && c.type === 'restroom'))) continue; // (the crew's restroom is off their floor)
        if (c.type === 'hall') { if (t.b - t.a > Math.min(c.rect[2] - c.rect[0], c.rect[3] - c.rect[1]) + 0.02 || t.b - t.a < reg.hall[0]) continue; } else if (t.b - t.a < room + T) continue;
        if (space.def && space.def.last === o.type && ['restroom', 'storage', 'office', 'utility', 'break room'].includes(c.type)) continue; // (nobody goes behind that counter for these)
        const v = (c.type === 'hall' || o.type !== 'hall' || c.serves || A.serves ? 0 : -10) + k - 0.05 * (t.b - t.a) - (O.onto && O.onto[c.type] && !o.part ? 20 : 0);
        if (!best || v < best.v) best = { v, t, o };
      }
      // (a hall off another hall: open to it)
      if (!best && c.type === 'hall' && around(c).some(({ t }) => t.open)) continue;
      // (a room that is all there is, drawn by hand: the way in is its own door)
      if (!best && space.lone) continue;
      if (!best) return fail(`${c.id}: no wall for its door`);
      const { t, o } = best, w = c.type === 'hall' ? rd(t.b - t.a - T - 0.1) : wide, lo = t.a + T / 2 + 0.1 + w / 2, hi = t.b - T / 2 - 0.1 - w / 2, out = c.type === 'restroom' && reg.restroom.out, // (Japan's small restrooms open outward: no floor inside to spare for the door)
        // (what rolls in goes straight on: in line with the big door)
        u0 = A.rear && space.bays ? Math.max(lo, Math.min(hi, space.bays[0].x)) : c.type === 'hall' ? (t.a + t.b) / 2 : rnd() < 0.45 ? lo : rnd() < 0.8 ? hi : (lo + hi) / 2,
        // (never where a drive-up window's own counter stands, or whoever works at it)
        clearOf = (v) => ![o, c].some((q) => typeOf(q).drives || typeOf(q).hands) || !(space.windows || []).some((q) => q.drive && ((x, y) => (q.wall === 'left' ? x : W - x) < 0.6 + w / 2 + 0.15 && y > q.a - 0.95 && y < q.b + 0.95)(...(t.side === 'x' ? [t.at, v] : [v, t.at]))),
        u = clearOf(u0) ? u0 : [lo, hi, (lo + hi) / 2, lo + 0.75 * (hi - lo), lo + 0.25 * (hi - lo)].find((v) => v >= lo - 1e-6 && v <= hi + 1e-6 && clearOf(v)) ?? u0, wi = wallAt(t, u);
      if (wi < 0) return fail(`${c.id}: no wall under its door`);
      const d = { wall: 'inner', wi, kind: c.type === 'restroom' ? 'restroom' : c.type === 'hall' ? 'hall' : c.type === 'utility' ? 'utility' : c.type === 'office' ? 'office' : A.door ? A.door : c.type === 'kitchen' ? 'kitchen' : A.rooms ? 'suite' : A.opening ? 'opening' : 'staff', x: rd(u), w, swing: (t.low === c) !== !!out ? -1 : 1, at: t.side === 'x' ? [rd(t.at), rd(u)] : [rd(u), rd(t.at)], into: c.id, from: o.id };
      if (c.type === 'hall' || A.opening) d.fixed = true; else if (Math.abs(u - hi) < 0.01) d.hinge = 'end';
      doors.push(d); links.push([c, o, d]);
    }
    // (also: a second door, from the staff's side: the actors' way onto the stage, as far from the audience's as it goes)
    for (const c of tiles) for (const k of typeOf(c).also || []) {
      if (!tiles.some((q) => q.type === k)) continue;
      const w = reg.door[0], l = around(c).filter(({ t, o }) => o.type === k && t.b - t.a >= w + 0.24 + T).sort((a, b) => b.t.b - b.t.a - a.t.b + a.t.a)[0]; if (!l) return fail(`${c.id}: no wall for its door from the ${k}`);
      const { t, o } = l, u = t.b - T / 2 - 0.1 - w / 2, wi = wallAt(t, u); if (wi < 0) return fail(`${c.id}: no wall under its door from the ${k}`);
      const d = { wall: 'inner', wi, kind: 'staff', x: rd(u), w, swing: t.low === c ? -1 : 1, at: t.side === 'x' ? [rd(t.at), rd(u)] : [rd(u), rd(t.at)], into: c.id, from: o.id, hinge: 'end', also: true };
      doors.push(d); links.push([c, o, d]);
    }
    // the one door between the public's part and a workshop's floor: from the counter, the widest wall there is
    if (touches.some((t) => t.split)) {
      const l = touches.filter((t) => t.split && t.b - t.a >= reg.door[0] + 0.24 + T).map((t) => ({ t, o: onWorks(t.p) ? t.q : t.p, c: onWorks(t.p) ? t.p : t.q })), v = (q) => (typeOf(q.o).greets ? 0 : 10) + (typeOf(q.c).bay ? -3 : 0) - 0.3 * (q.t.b - q.t.a), q = l.length ? l.reduce((a, b) => (v(b) < v(a) ? b : a)) : null;
      if (!q) return fail('no wall for the door to the shop floor');
      const { t, o, c: into } = q, w = reg.door[0], u = t.b - T / 2 - 0.1 - w / 2, wi = wallAt(t, u); if (wi < 0) return fail('no wall under the door to the shop floor');
      const d = { wall: 'inner', wi, kind: 'staff', x: rd(u), w, swing: t.low === into ? -1 : 1, at: t.side === 'x' ? [rd(t.at), rd(u)] : [rd(u), rd(t.at)], into: into.id, from: o.id, hinge: 'end' };
      doors.push(d); links.push([into, o, d]);
    }
    // the open areas reach each other across a side as wide as a way
    for (const t of touches) if ((!t.p.walled && !t.q.walled && !t.split && t.b - t.a >= reg.aisle) || (t.open && t.b - t.a >= reg.hall[0])) links.push([t.p, t.q, null]);
    // the entry, just inside the front door
    const ew = Math.max(space.door.w + 0.3, space.region === 'jp' ? 1.0 : 1.5), ed = Math.min(1.5, D * 0.2), ex = Math.max(0, Math.min(W - ew, space.door.x - ew / 2)), entry = cells.find((c) => c.type === 'entry' && c.rect) || { type: 'entry', id: 'entry', rect: [rd(ex), 0, rd(ex + ew), rd(ed)] };
    const start = tiles.find((c) => space.door.x >= c.rect[0] && space.door.x <= c.rect[2] && c.rect[1] < 0.01);
    if (!start || (start.walled && !space.lone)) return fail('the front door opens into no open area');
    const got = new Set([start]);
    for (let grew = true; grew; ) { grew = false; for (const [a, b] of links) if (got.has(a) !== got.has(b)) { got.add(a); got.add(b); grew = true; } }
    if (got.size < tiles.length) return fail(`${tiles.find((c) => !got.has(c)).id}: not reached from the front door`);
    // rooms: the open floor first
    const shut = touches.some((t) => t.split), openCells = tiles.filter((c) => !c.walled && !(shut && onWorks(c))), boxOf = (l) => l.reduce((q, c) => [Math.min(q[0], c.net[0]), Math.min(q[1], c.net[1]), Math.max(q[2], c.net[2]), Math.max(q[3], c.net[3])], [W, D, 0, 0]), box = openCells.reduce((q, c) => [Math.min(q[0], c.net[0]), Math.min(q[1], c.net[1]), Math.max(q[2], c.net[2]), Math.max(q[3], c.net[3])], [W, D, 0, 0]);
    const rooms = [{ id: 'front', kind: 'front', rect: box }, ...tiles.filter((c) => c.walled).map((c) => ({ id: c.id, kind: c.type === 'storage' ? 'stock' : c.type === 'utility' ? 'closet' : c.type, rect: c.net, tile: c.type === 'restroom' || undefined })), ...(shut ? [{ id: 'works', kind: 'works', rect: boxOf(tiles.filter((c) => !c.walled && onWorks(c))) }] : [])];
    const roomOf = (c) => (c.walled ? rooms.findIndex((r) => r.id === c.id) : shut && onWorks(c) ? rooms.length - 1 : 0);
    const plan = { room: { W, D, region: space.region }, rooms, walls, doors, windows: space.windows || [], areas: [{ id: 'entry', kind: 'entry', room: 0, rect: entry.rect, inset: true }, ...tiles.map((c) => ({ id: c.id, kind: c.type, room: roomOf(c), rect: c.net, part: c.part }))] };
    return { plan, tiles, touches, links, start };
  };

  // ---- ways through ----------------------------------------------------------------------------------
  // The floor kept clear to walk on: from the front door to every open area, to each door off them, and
  // down the hall to the back door. Ways run between areas rather than through them, and share.
  // (solids: rects standing in the way, a bar and its stools: the ways go round them)
  // (to: points more to be got to: the staff's way in behind a bar)
  C.ways = (plan, solids = [], to = []) => {
    const { W, D, region } = plan.room, reg = R.REGIONS[region], S = 0.1, nx = Math.ceil(W / S), ny = Math.ceil(D / S), half = reg.aisle / 2;
    const mask = C.floor(plan, half - 0.05, S), cost = new Float32Array(nx * ny).fill(1), floorOf = (a) => !a.room || !!(R.AREAS[a.kind] || {}).works, open = plan.areas.filter((a) => !a.inset && floorOf(a));
    for (const a of open) for (let j = Math.floor(a.rect[1] / S); j < Math.min(ny, a.rect[3] / S); j++) for (let i = Math.floor(a.rect[0] / S); i < Math.min(nx, a.rect[2] / S); i++) {
      const x = (i + 0.5) * S, y = (j + 0.5) * S, e = Math.min(a.rect[0] > 0.01 ? x - a.rect[0] : 9, a.rect[1] > 0.01 ? y - a.rect[1] : 9, a.rect[2] < W - 0.01 ? a.rect[2] - x : 9, a.rect[3] < D - 0.01 ? a.rect[3] - y : 9);
      cost[j * nx + i] = e < half + 0.1 ? 1 : a.kind === 'bar' || a.kind === 'mat floor' ? 2.2 : 1.5;
    }
    for (const q of solids) for (let j = Math.max(0, Math.floor((q[1] - half + 0.05) / S)); j < Math.min(ny, (q[3] + half - 0.05) / S); j++) for (let i = Math.max(0, Math.floor((q[0] - half + 0.05) / S)); i < Math.min(nx, (q[2] + half - 0.05) / S); i++) { const x = (i + 0.5) * S, y = (j + 0.5) * S; if (x > q[0] - half + 0.05 && x < q[2] + half - 0.05 && y > q[1] - half + 0.05 && y < q[3] + half - 0.05) mask[j * nx + i] = 0; }
    const at = (p) => Math.max(0, Math.min(ny - 1, Math.floor(p[1] / S))) * nx + Math.max(0, Math.min(nx - 1, Math.floor(p[0] / S)));
    const near = (p) => { let b = -1, bd = 1e9; const i0 = Math.floor(p[0] / S), j0 = Math.floor(p[1] / S); for (let j = Math.max(0, j0 - 9); j < Math.min(ny, j0 + 10); j++) for (let i = Math.max(0, i0 - 9); i < Math.min(nx, i0 + 10); i++) if (mask[j * nx + i]) { const d = Math.hypot(i - i0, j - j0); if (d < bd) { bd = d; b = j * nx + i; } } return b; };
    const start = near([plan.doors[0].x, half]), used = new Uint8Array(nx * ny);
    if (start < 0) return null;
    used[start] = 1;
    const goals = [];
    for (const d of plan.doors) {
      if (d.wall === 'back') { const r = plan.areas.find((a) => !a.inset && d.x > a.rect[0] && d.x < a.rect[2] && a.rect[3] > D - 0.01); if (r && (r.kind === 'hall' || floorOf(r))) goals.push(near([d.x, D - half])); }
      if (d.wall !== 'inner' || d.staffed) continue; // (staffed: behind a counter, got to by its mouth)
      const w = plan.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, o = plan.areas.find((a) => a.id === d.from);
      if (o && (o.kind === 'hall' || floorOf(o))) { const c = plan.areas.find((a) => a.id === d.into), s = !c ? d.swing : (sw ? (c.rect[0] + c.rect[2]) / 2 > d.at[0] : (c.rect[1] + c.rect[3]) / 2 > d.at[1]) ? 1 : -1; goals.push(near(sw ? [d.at[0] - s * (T / 2 + half), d.at[1]] : [d.at[0], d.at[1] - s * (T / 2 + half)])); }
    }
    for (const p of to) goals.push(near(p));
    if (goals.some((g) => g < 0)) return null;
    // (what can't be got to at all is known from one flood of the floor, before any path is sought)
    const N = nx * ny, wet = new Uint8Array(N), pool = [start]; wet[start] = 1;
    const DI = [1, -1, 0, 0], DJ = [0, 0, 1, -1];
    while (pool.length) { const k = pool.pop(), i = k % nx, j = (k - i) / nx; for (let t = 0; t < 4; t++) { const u = i + DI[t], v = j + DJ[t], m = v * nx + u; if (u < 0 || v < 0 || u >= nx || v >= ny || wet[m] || !mask[m]) continue; wet[m] = 1; pool.push(m); } }
    if (goals.some((g) => !wet[g])) return null;
    // (into each open area: the nearest floor a way's half in from its edge)
    const into = [];
    for (const a of open) {
      const m = new Uint8Array(N), r = a.rect; let n = 0;
      for (let j = Math.max(0, Math.floor(r[1] / S) - 1); j < Math.min(ny, r[3] / S + 1); j++) for (let i = Math.max(0, Math.floor(r[0] / S) - 1); i < Math.min(nx, r[2] / S + 1); i++) { const k = j * nx + i; if (!wet[k]) continue; const x = (i + 0.5) * S, y = (j + 0.5) * S; if (x > r[0] + 0.1 && x < r[2] - 0.1 && y > r[1] + 0.1 && y < r[3] - 0.1) { m[k] = 1; n++; } }
      if (!n) return null;
      into.push(m);
    }
    const dist = new Float64Array(N), prev = new Int32Array(N);
    for (const goal of [...goals.map((g) => { const m = new Uint8Array(N); m[g] = 1; return m; }), ...into]) {
      // (from every way already there, the cheapest path: buckets of tenths)
      dist.fill(1e9); prev.fill(-1);
      const q = [(q0 => { for (let k = 0; k < N; k++) if (used[k]) { dist[k] = 0; q0.push(k); } return q0; })([])];
      let end = -1;
      for (let b = 0; b < q.length && end < 0; b++) for (let n = 0; q[b] && n < q[b].length; n++) {
        const k = q[b][n], dk = dist[k]; if (Math.floor(dk * 10) < b) continue;
        if (goal[k]) { end = k; break; }
        const i = k % nx, j = (k - i) / nx, p = prev[k];
        for (let t = 0; t < 4; t++) { const u = i + DI[t], v = j + DJ[t], m = v * nx + u; if (u < 0 || v < 0 || u >= nx || v >= ny || !mask[m]) continue; const e = dk + cost[m] + (p >= 0 && k - p !== m - k ? 1.5 : 0); if (e < dist[m] - EPS) { dist[m] = e; prev[m] = k; const c = Math.floor(e * 10); (q[c] || (q[c] = [])).push(m); } }
      }
      if (end < 0) return null;
      for (let k = end; k >= 0 && !used[k]; k = prev[k]) used[k] = 1;
    }
    // (runs of the paths as rects a way wide)
    const seen = new Uint8Array(nx * ny), out = [];
    const rect = (i0, j0, i1, j1) => out.push([rd(Math.max(0, (i0 + 0.5) * S - half)), rd(Math.max(0, (j0 + 0.5) * S - half)), rd(Math.min(W, (i1 + 0.5) * S + half)), rd(Math.min(D, (j1 + 0.5) * S + half))]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (!used[j * nx + i]) continue; let e = i; while (e + 1 < nx && used[j * nx + e + 1]) e++; if (e > i) { rect(i, j, e, j); for (let k = i; k <= e; k++) seen[j * nx + k] = 1; i = e; } }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (!used[j * nx + i]) continue; let e = j; while (e + 1 < ny && used[(e + 1) * nx + i]) e++; if (e > j || !seen[j * nx + i]) rect(i, j, i, e); j = e; }
    return out;
  };
  // the floor a walker r wide each side can stand on, by cells of S: the room less its walls, their
  // doorways open (straight through them)
  C.floor = (plan, r, S = 0.1) => {
    const { W, D } = plan.room, nx = Math.ceil(W / S), ny = Math.ceil(D / S), m = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * S, y = (j + 0.5) * S; if (x > r - EPS && y > r - EPS && x < W - r + EPS && y < D - r + EPS) m[j * nx + i] = 1; }
    plan.walls.forEach((w) => { for (let j = Math.max(0, Math.floor((w.y0 - r) / S)); j < Math.min(ny, (w.y1 + r) / S); j++) for (let i = Math.max(0, Math.floor((w.x0 - r) / S)); i < Math.min(nx, (w.x1 + r) / S); i++) { const x = (i + 0.5) * S, y = (j + 0.5) * S; if (x > w.x0 - r && x < w.x1 + r && y > w.y0 - r && y < w.y1 + r) m[j * nx + i] = 0; } });
    for (const d of plan.doors) {
      if (d.wall !== 'inner') continue;
      const w = plan.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, t = T / 2 + r + S, u = Math.max(0.06, d.w / 2 - r);
      const q = sw ? [d.at[0] - t, d.at[1] - u, d.at[0] + t, d.at[1] + u] : [d.at[0] - u, d.at[1] - t, d.at[0] + u, d.at[1] + t];
      for (let j = Math.max(0, Math.floor(q[1] / S)); j < Math.min(ny, q[3] / S); j++) for (let i = Math.max(0, Math.floor(q[0] / S)); i < Math.min(nx, q[2] / S); i++) { const x = (i + 0.5) * S, y = (j + 0.5) * S; if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) m[j * nx + i] = 1; }
    }
    return m;
  };

  // ---- the rules a division keeps ----------------------------------------------------------------------
  // what is wrong with one (C.build's), the first rule broken, or ''
  const broken = (space, B, pieces) => {
    const { W, D } = space, reg = R.REGIONS[space.region], { plan, tiles, touches } = B, people = R.people(W * D, space.region, space.def);
    const by = new Map(pieces.map((p) => [p.id, p]));
    for (const c of tiles) {
      const A = typeOf(c), p = by.get(c.id) || c, lo = p.lo != null ? p.lo : A.m2[space.region][0], hi = p.hi || A.m2[space.region][1], m = areaOf(c.net), w = c.net[2] - c.net[0], d = c.net[3] - c.net[1];
      // (a part of an area: wide enough to walk, open to the rest of it, and smaller than it)
      if (c.part) {
        const o = tiles.find((q) => q.id === c.part);
        if (Math.min(w, d) < reg.aisle) return `${c.id}: ${Math.min(w, d).toFixed(2)} m wide`;
        if (!o || areaOf(o.net) < m || !touches.some((t) => ((t.p === c && t.q === o) || (t.q === c && t.p === o)) && t.b - t.a >= reg.aisle)) return `${c.id}: not one with ${c.part}`;
        continue;
      }
      if (B.suites && c.type === 'hall') { if (Math.min(w, d) < reg.hall[0] - 0.01) return 'hall: too narrow'; continue; }
      if (m < (c.type === 'hall' ? 0 : lo) - 0.01) return `${c.id}: ${m.toFixed(1)} m2, under ${lo}`;
      if (!(c.type === 'hall' && tiles.some((q) => typeOf(q).big)) && m + tiles.reduce((v, q) => v + (q.part === c.id ? areaOf(q.net) : 0), 0) > hi + 0.01) return `${c.id}: ${m.toFixed(1)} m2, over ${hi}`;
      if (Math.min(w, d) < (A.short[space.region] || 0) - 0.01) return `${c.id}: ${Math.min(w, d).toFixed(2)} m wide`;
      // (long enough for what stands in it past its door's swing)
      if (A.long && Math.max(w, d) < (A.long[space.region] || 0)) return `${c.id}: ${Math.max(w, d).toFixed(2)} m long`;
      if (c.type === 'restroom' && Math.max(w, d) < reg.restroom.size[1]) return `${c.id}: ${Math.max(w, d).toFixed(2)} m long`;
      if (c.walled && c.type !== 'hall' && !A.wings && Math.max(w, d) / Math.min(w, d) > 3.6) return `${c.id}: a corridor, not a room`;
      if (A.at === 'back' && !space.lone && !B.suites && !(c.type === 'restroom' && tiles.some((q) => q.type === 'barracks entry')) && !tiles.some((q) => typeOf(q).big) && c.rect[1] < Math.min(3, D * 0.3)) return `${c.id}: at the front`;
      if (A.at === 'front' && c.rect[1] > 0.01) return `${c.id}: not at the front`;
      if (A.private && c.rect[1] < 0.01) return `${c.id}: a private room on the street`;
      // (at the side: its back against a wall long enough to work along, or big enough to stand free)
      if (A.at === 'side' || A.backed || (A.along && A.at === 'front')) {
        const s = A.short[space.region], solid = Math.max(c.rect[0] < 0.01 || c.rect[2] > W - 0.01 ? d : 0, c.rect[3] > D - 0.01 ? w : 0, ...touches.filter((t) => (t.p === c || t.q === c) && (t.p.walled || t.q.walled)).map((t) => t.b - t.a));
        if (solid < s && Math.min(w, d) < s * 1.7) return `${c.id}: no wall to back onto`;
        // (all of it hangs on a wall: its long side against one)
        if (A.along && solid < Math.max(w, d) * 0.75) return `${c.id}: not along a wall`;
      }
      // (at the kitchen's wall, room enough out from it)
      for (const k in A.onto || {}) { const q = A.onto[k]; if (!touches.some((t) => (t.p === c ? t.q : t.q === c ? t.p : c).type === k && t.b - t.a >= q.run[space.region] - 0.01 && (t.side === 'x' ? w : d) >= q.deep[space.region] - 0.01)) return `${c.id}: not onto the ${k}`; }
      // (def.last: a counter at the very back, nothing behind it but the back wall or a room of the staff's)
      if (space.def && space.def.last === c.type) { let shut = c.rect[3] > D - 0.01 ? c.rect[2] - c.rect[0] : 0; for (const q of shut ? [] : tiles) if (q.walled && Math.abs(q.rect[1] - c.rect[3]) < 0.02) shut += Math.max(0, Math.min(q.rect[2], c.rect[2]) - Math.max(q.rect[0], c.rect[0])); if (shut < 0.7 * (c.rect[2] - c.rect[0]) && !(c.rect[0] < 0.01 || c.rect[2] > W - 0.01)) return `${c.id}: floor behind it`; }
      // (def.nearer: closer to the front door than an area of its kind has to be)
      const nearer = (space.def && space.def.nearer || {})[c.type]; if (nearer && Math.hypot(Math.max(0, c.rect[0] - space.door.x, space.door.x - c.rect[2]), c.rect[1]) > nearer) return `${c.id}: too far from the front door`;
      if (A.near && Math.hypot(Math.max(0, c.rect[0] - space.door.x, space.door.x - c.rect[2]), c.rect[1]) > Math.min(A.near[space.region], 0.5 * space.D + 0.6)) return `${c.id}: too far from the front door`;
      if (A.first && c !== B.start) return `${c.id}: not where the front door opens`;
      if (A.greets && c !== B.start && !touches.some((t) => ((t.p === c && t.q === B.start) || (t.q === c && t.p === B.start)) && t.b - t.a >= reg.aisle)) return `${c.id}: not seen from the front door`;
      if (A.next && !c.walled && !touches.some((t) => (t.p === c && A.next.includes(t.q.type)) || (t.q === c && A.next.includes(t.p.type)))) return `${c.id}: next to none of ${A.next.join(', ')}`;
    }
    // (a workshop: each big door into the one bay, clear for its length; whoever comes in, at the public's part)
    if (space.def && space.def.works === true) {
      for (const b of space.bays || []) if (!tiles.some((c) => typeOf(c).bay && c.rect[1] < 0.01 && c.rect[0] <= b.x - b.w / 2 + 0.01 && c.rect[2] >= b.x + b.w / 2 - 0.01 && c.net[3] >= runOf(c, space))) return 'a big door opens into no bay';
      for (const c of tiles) if (c.type === 'service desk' && Math.max(c.net[2] - c.net[0], c.net[3] - c.net[1]) > 3 * Math.min(c.net[2] - c.net[0], c.net[3] - c.net[1])) return `${c.id}: a corridor, not a counter`;
      for (const c of tiles) if (typeOf(c).fore && c.rect[1] > space.D * 0.5) return `${c.id}: at the back`;
      if (typeOf(B.start).works && (typeOf(B.start).bay || tiles.some((c) => !c.walled && !typeOf(c).works))) return 'the front door opens onto the shop floor';
    }
    // (facing: a stage, its long back solid, nearly all of its front on the floor that watches it, and nobody's way across it)
    for (const c of tiles) { const f = typeOf(c).facing; if (!f) continue;
      const w = c.rect[2] - c.rect[0], d = c.rect[3] - c.rect[1], on = touches.filter((t) => (t.p === c ? t.q : t.q === c ? t.p : {}).type === f).sort((u, v) => v.b - v.a - u.b + u.a)[0]; if (!on) return `${c.id}: faces no ${f}`;
      const long = on.side === 'x' ? d : w, deep = on.side === 'x' ? w : d; if (on.b - on.a < long * 0.75 || deep > long * 1.05) return `${c.id}: not facing the ${f}`;
      const back = on.low === c ? (on.side === 'x' ? 0 : 1) : on.side === 'x' ? 2 : 3, edge = [0, 0, W, D][back], solid = Math.abs(c.rect[back] - edge) < 0.01 ? long : touches.filter((t) => (t.p === c || t.q === c) && t !== on && (t.p.walled || t.q.walled) && t.side === on.side && Math.abs(t.at - c.rect[back]) < 0.01).reduce((s, t) => s + t.b - t.a, 0);
      if (solid < long * 0.9) return `${c.id}: open behind it`;
      const seen = new Set([B.start]); for (let grew = B.start !== c; grew; ) { grew = false; for (const [a, b] of B.links) if (a !== c && b !== c && seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } }
      const lost = tiles.find((q) => q !== c && !seen.has(q) && typeOf(q).who !== 'staff'); if (lost || (space.backAt != null && c.rect[3] > D - 0.01 && space.backAt > c.rect[0] && space.backAt < c.rect[2])) return `${c.id}: walked across to get by`;
    }
    // (aside: where the staff cook, open to the shop: everything the public walks to is reached without crossing it, and the back door isn't in it)
    for (const c of tiles) if (typeOf(c).aside) {
      const seen = new Set([B.start]); for (let grew = B.start !== c; grew; ) { grew = false; for (const [a, b] of B.links) if (a !== c && b !== c && seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } }
      if (tiles.some((q) => q !== c && !seen.has(q)) || (space.backAt != null && c.rect[3] > D - 0.01 && space.backAt > c.rect[0] && space.backAt < c.rect[2])) return `${c.id}: walked across to get by`;
    }
    // (studios: who comes in goes from the desk to the hall)
    if (tiles.some((c) => typeOf(c).big) && !touches.some((t) => ['hall,reception', 'box office,hall', 'hall,theater lobby', 'hall,movie lobby'].includes([t.p.type, t.q.type].sort().join()) && t.b - t.a >= 0.95)) return 'the hall is not off the reception';
    if (B.suites && tiles.reduce((s, c) => s + (typeOf(c).rooms ? areaOf(c.net) : 0), 0) < W * D * R.ROOMSHARE * (space.few ? 0.65 : 1)) return 'too little of the floor in rooms';
    for (const t of touches) if (t.p.type === t.q.type && typeOf(t.p).open && !t.p.part && !t.q.part) return 'two dance floors side by side';
    // the way out at the back: past 50 people down the hall, never through a kitchen or a storeroom;
    // never in a restroom, an office or a closet
    if (space.backAt != null) {
      const c = tiles.find((q) => q.rect[3] > D - 0.01 && space.backAt > q.rect[0] && space.backAt < q.rect[2]);
      if (!c || ['restroom', 'office', 'utility'].includes(c.type) || typeOf(c).rooms || typeOf(c).opening || (typeOf(c).door && !typeOf(c).big) || typeOf(c).sealed || (space.def && space.def.last === c.type)) return 'the back door opens into ' + (c ? c.id : 'nothing');
      if (space.exit2 && c.walled && c.type !== 'hall' && !typeOf(c).big && !typeOf(c).wings) return `the second way out is through the ${c.id}`;
    }
    // (a drive-up window: somebody who serves is behind it, all of it)
    const hands = tiles.some((c) => typeOf(c).drives) ? 'drives' : 'hands';
    if (tiles.some((c) => typeOf(c)[hands])) for (const w of space.windows || []) if (w.drive) {
      const c = tiles.find((q) => (w.wall === 'left' ? q.rect[0] < 0.01 : w.wall === 'right' ? q.rect[2] > W - 0.01 : false) && w.a >= q.rect[1] - 0.01 && w.b <= q.rect[3] + 0.01);
      if (!c || !typeOf(c)[hands]) return `the drive-up window opens into ${c ? c.id : 'two rooms'}`;
    }
    // (overhead doors: every one of them into the bay, and room behind it for what stands there)
    if (space.def && trucks(space.def)) {
      const c = tiles.find((q) => typeOf(q).bay);
      for (const w of space.windows) if (w.overhead && !(c && c.rect[1] < 0.01 && w.a >= c.net[0] - 0.01 && w.b <= c.net[2] + 0.01)) return 'an overhead door opens into no bay';
      // (never the first thing inside: a truck bay's own door beside the parked truck, room to open it)
      if (!B.start || !['reception', 'checkout', 'waiting chairs', 'sign samples', 'project wall', 'boilers on show', 'stone samples'].includes(B.start.type)) return `the front door opens onto ${B.start && B.start.id}`;
      if (tiles.length > 5 && areaOf(c.net) < W * D * 0.27) return `${c.id}: too little of the floor`;
    }
    const halls = tiles.filter((c) => c.type === 'hall'), hall = B.suites ? null : halls[0];
    if (hall && !B.links.some(([, o, d]) => o === hall && d) && !(space.backAt != null && hall.rect[3] > D - 0.01 && space.backAt > hall.rect[0] && space.backAt < hall.rect[2])) return 'hall: leads nowhere';
    if (typeOf(B.start).behind) return `${B.start.id}: the front door never opens onto it`;
    if (typeOf(B.start).raised) return `${B.start.id}: a raised floor inside the front door`;
    // (people wait at the front or along a wall, not in a strip through the middle)
    for (const c of tiles) if (['reading nook', 'meeting table'].includes(c.type) && Math.max(c.net[2] - c.net[0], c.net[3] - c.net[1]) > 2.6 * Math.min(c.net[2] - c.net[0], c.net[3] - c.net[1])) return `${c.id}: a strip, not a nook`;
    for (const c of tiles) if (c.type === 'sitting area' && c.net[3] - c.net[1] > 2.2 * (c.net[2] - c.net[0])) return `${c.id}: a strip, not a place to sit`;
    for (const c of tiles) if (c.type === 'waiting' && c.rect[0] > 0.01 && c.rect[2] < W - 0.01 && c.net[3] - c.net[1] > (c.net[2] - c.net[0]) * 1.5) return `${c.id}: a strip through the middle`;
    if (hall && Math.max(hall.net[2] - hall.net[0], hall.net[3] - hall.net[1]) > (tiles.some((q) => typeOf(q).big) ? 15 : 6) && !(space.backAt != null && hall.rect[3] > D - 0.01)) return 'hall: a dead end over 6 m';
    // (a hall is walls and doors: none of its long sides on the open floor)
    for (const hall of halls) { const long = hall.net[3] - hall.net[1] > hall.net[2] - hall.net[0] ? 'x' : 'y'; for (const t of touches) if ((t.p === hall || t.q === hall) && t.side === long && !(t.p.walled && t.q.walled) && t.b - t.a > 1.5) return 'hall: beside the open floor'; }
    return '';
  };
  // how good one is: lower is better
  const worth = (space, B, pieces) => {
    const { W, D } = space, by = new Map(pieces.map((p) => [p.id, p]));
    let v = 0;
    const sideWin = (c, w) => (w.wall === 'left' ? c.rect[0] < 0.01 : w.wall === 'right' ? c.rect[2] > W - 0.01 : false) && w.b > c.rect[1] && w.a < c.rect[3];
    for (const c of B.tiles) {
      const p = by.get(c.id), m = areaOf(c.net), w = c.net[2] - c.net[0], d = c.net[3] - c.net[1], k = Math.max(w, d) / Math.min(w, d), staff = c.walled;
      if (p && c.type !== 'hall') v += Math.abs(Math.log(m / p.want)) * (staff ? 1.4 : 0.8);
      if (c.type === 'hall') v += (m / (W * D)) * 8; else v += Math.max(0, k - (staff ? 1.9 : 2.6)) * 0.9;
      if (c.extra) v += 0.6;
      if (staff && !typeOf(c).door && !typeOf(c).bay && !typeOf(c).work) for (const q of space.windows || []) if (sideWin(c, q)) v += 2.5;
      if (c.type === 'restroom' && c.rect[1] < D * 0.45 && !B.tiles.some((q) => typeOf(q).wings)) v += 1;
    }
    // (a counter lies along the kitchen's wall, longer the larger the place, rather than off the end of it)
    for (const c of B.tiles) for (const k of (typeOf(c).onto || {}).kitchen ? ['kitchen'] : []) {
      const run = (t) => t.b - t.a, t = B.touches.filter((q) => (q.p === c ? q.q : q.q === c ? q.p : c).type === k).reduce((u, q) => (!u || run(q) > run(u) ? q : u), null);
      if (t) v += Math.max(0, (t.side === 'x' ? c.net[2] - c.net[0] : c.net[3] - c.net[1]) / run(t) - 0.9) * 2.4 + Math.max(0, Math.min(7, 2.4 + 0.2 * W) - run(t)) * 0.5;
    }
    // (a works: no more bay than the trucks need, the rest in rooms)
    if (space.def && trucks(space.def)) v += Math.max(0, areaOf(B.tiles.find((c) => typeOf(c).bay).net) / (W * D) - 0.47) * 14;
    // (a stage among the tables rather than by the bar; no dance floor just inside the door)
    for (const a of B.plan.areas) if (a.on && a.kind === 'stage' && B.tiles.find((c) => c.id === a.on).type === 'bar') v += 2.5;
    if (B.start && typeOf(B.start).open) v += 1.5;
    // (rooms along halls: as much of the floor in rooms as can be)
    if (B.suites) v -= (B.tiles.reduce((s, c) => s + (typeOf(c).rooms ? areaOf(c.net) : 0), 0) / (W * D)) * 16;
    // (a workshop: as much of it for the bay as can be)
    if (space.def && space.def.works === true) v += Math.max(0, 0.46 - B.tiles.reduce((s, c) => s + (typeOf(c).bay ? areaOf(c.net) : 0), 0) / (W * D)) * 16;
    // (two of a kind apart, or they read as one; every restroom off the hall where there is one)
    // (by: a kind that belongs next to another where the place has both: the knives by the register)
    for (const c of B.tiles) { const by = typeOf(c).by; if (by && B.tiles.some((q) => by.includes(q.type)) && !B.touches.some((t) => (t.p === c && by.includes(t.q.type)) || (t.q === c && by.includes(t.p.type)))) v += 2.5; }
    for (const t of B.touches) if (t.p.type === t.q.type && !t.p.walled && !t.p.part && !t.q.part) v += 4;
    if (B.tiles.some((c) => c.type === 'hall')) for (const d of B.plan.doors) if (d.kind === 'restroom' && d.from !== 'hall') v += 1.5;
    // (a client is shown to the meeting room from the front, not between the agents' desks)
    for (const d of B.plan.doors) if (/^meeting room/.test(d.into || '') && /^agent desks/.test(d.from)) v += 1.4;
    // (the storeroom beside what it stocks)
    const st = B.tiles.find((c) => c.type === 'storage');
    if (st && !B.touches.some((t) => (t.p === st || t.q === st) && ['bar', 'kitchen'].includes((t.p === st ? t.q : t.p).type))) v += 0.8;
    return v;
  };
  // the arrangement, to tell places apart: what stands where on a 3 x 3 grid, a mirror image the same
  C.signature = (plan) => {
    const { W, D } = plan.room, say = (flip) => plan.areas.filter((a) => a.kind !== 'entry' && a.kind !== 'utility' && a.kind !== 'drink station' && !(plan.suites && (a.kind === 'hall' || R.AREAS[a.kind].rooms))).map((a) => { const x = (a.rect[0] + a.rect[2]) / 2 / W, y = (a.rect[1] + a.rect[3]) / 2 / D, w = a.rect[2] - a.rect[0], d = a.rect[3] - a.rect[1]; return a.kind + Math.min(2, Math.floor((flip ? 1 - x : x) * 3)) + Math.min(2, Math.floor(y * 3)) + (w > d * 1.3 ? 'w' : d > w * 1.3 ? 'd' : 's'); }).sort().join(' ');
    return (plan.suites ? plan.suites + ' ' : '') + [say(false), say(true)].sort()[0];
  };

  const TRIES = 7000, ENOUGH = 40, DEALS = 9000;
  // Areas drawn by hand (the Building Designer): cells = [{ type, rect: [x0, y0, x1, y1], id? }], the room's own
  // meters, its front at y = 0. The plan C.carve gives, its areas just where they were drawn, or { fail } where a
  // wall or a door can't be made of them. plan.notes: the rules a rolled place keeps that this one doesn't; whoever
  // drew it may mean it, so they are said, never enforced.
  C.drawn = (def, space0, cells, opt = {}) => {
    const n = {}, space = Object.assign({}, space0, { def, lone: cells.length === 1 }), list = cells.map((c) => { const k = (n[c.type] = (n[c.type] || 0) + 1); return { type: c.type, id: c.id || (k > 1 ? `${c.type}-${k}` : c.type), rect: c.rect.map(rd) }; });
    const B = C.build(space, list, rng(opt.seed || 1)); if (B.fail) return { fail: B.fail };
    const note = broken(space, B, []), ways = C.ways(B.plan, []); if (!ways) return { fail: 'no way through it' };
    return Object.assign(B.plan, { ways, plan: 'drawn', drawn: true, dropped: [], notes: note ? [note] : [] });
  };
  C.why = {}; // (the rules that turned divisions down, counted: for tests; C.fresh: of the last pieces tried only)
  // (a fault with its figures out, each worked out once)
  const plains = new Map(), plain = (why) => { let k = plains.get(why); if (k === undefined) { if (plains.size > 5000) plains.clear(); plains.set(why, (k = why.replace(/[\d.]+/g, '#'))); } return k; };
  C.carve = (def, space0, opt = {}) => {
    const seed = (opt.seed || 1) >>> 0, rnd = rng(seed * 7919 + 17), space = Object.assign({ windows: [] }, space0, { def }), reg = R.REGIONS[space.region], people = R.people(space.W * space.D, space.region, def);
    let pieces = C.pieces(def, space, rnd), lies = pieces.filter((p) => p.lies);
    pieces = pieces.filter((p) => !p.lies);
    const inSuites = pieces.some((p) => p.rooms);
    // (nobody sits there: its people are the line and the staff, and its back way out is the kitchen's)
    // (nor a store with a few chairs to wait in: a store's second way out may go through its stockroom)
    space.exit2 = people >= reg.exits2 && !def.last && pieces.some((p) => typeOf(p).seats);
    space.shaped = R.calls(def) || pieces.some((p) => typeOf(p).onto);
    // (where the floor is for rooms, the bar, the kitchen and the stores are small ones)
    if (inSuites) pieces = pieces.map((p) => (['bar', 'kitchen', 'storage', 'lounge'].includes(p.type) ? Object.assign({}, p, { want: Math.max(p.lo * 1.15, p.want * 0.45) }) : p));
    // (a hall the back door stands in, clear of its walls)
    const wide = pieces.some((p) => typeOf(p).drives) ? 1.32 : 0;
    const dropped = [], avoid = new Set(opt.avoid || []), whole = pieces;
    for (;;) {
      const good = []; if (C.fresh) C.why = {};
      // (off a deep row a restroom or a closet runs longer than it needs)
      const all = inSuites ? pieces.map((p) => (p.type === 'restroom' || p.type === 'utility' ? Object.assign({}, p, { hi: p.hi * (space.W < 6.6 ? 1.7 : 1.35) }) : p)) : (trucks(def) ? roomy : fillOut)(space, space.loose ? pieces.map((p) => (p.walled ? Object.assign({}, p, { hi: p.hi * 1.5, lo: p.type === 'kitchen' ? p.lo * 0.85 : p.lo }) : p)) : pieces);
      // (down to what it can't be without: longer at it, before any room is let out of its sizes; not a chain's: its band is laid out, not cut by luck)
      let none = 0, only = null, alone = 0; const tries = !inSuites && !def.last && pieces.every((p) => p.must) ? TRIES * 3 : TRIES;
      // (def.brisk: a type of many small areas leaves an arrangement sooner that hardly ever goes in)
      space.deals = 0; for (let i = 0; i < tries && space.deals < DEALS && good.length < ENOUGH * (inSuites ? 2 : 1) && !(inSuites && i > 2500 && !good.length) && !(def.last && i > 2500 && !good.length) && !(def.brisk && tries === TRIES && ((i > 1500 && !good.length) || (i > 2600 && good.length > 3))); i++) {
        const list = all.map((p) => (p.type === 'hall' ? Object.assign({}, p, { width: Math.max(wide, reg.hall[people >= 50 ? 1 : 0] + 0.2 * rnd()) }) : p)), jn = joined(space, list, rnd), dv = (inSuites ? suites : def.works === true ? boatWorks : divide)(space, jn.list, rnd);
        if (dv) dv.cells = jn.split(dv.cells);
        if (!dv || !dv.cells) { if (C.fresh) C.why['not divided'] = (C.why['not divided'] || 0) + 1; if (def.last && tries === TRIES && i === none++ && none > 250) break; continue; } // (nothing goes in at all: fewer rooms, sooner)
        const B = C.build(space, dv.cells, rnd); if (dv.suites) { B.suites = true; if (B.plan) B.plan.suites = dv.plan; }
        // (the rules first: they are quick, and turn most down before anything is laid on them)
        if (!B.fail) B.fail = broken(space, B, all);
        if (lies.length && !B.fail) { const l = C.lay(space, B, lies, rnd); if (l) B.plan.areas.push(...l); else B.fail = 'no wall for what stands on another area'; }
        const why = B.fail;
        if (why) { const k = plain(why); C.why[k] = (C.why[k] || 0) + 1; if (alone >= 0) { alone = only === null || only === k ? alone + 1 : -1; only = k; if (alone > 1500 && !good.length) break; } continue; } // (one same rule against every one so far: it can't be kept here)
        good.push({ B, plan: dv.plan, v: worth(space, B, all) });
      }
      good.sort((a, b) => a.v - b.v);
      // (the best of each arrangement, and none much worse than the best of all)
      const seen = new Set(), fits = good.map((g) => Object.assign(g, { sig: C.signature(g.B.plan) })).filter((g) => (avoid.size || g.v < good[0].v + 2) && !seen.has(g.sig) && seen.add(g.sig)), free = fits.filter((g) => !avoid.has(g.sig)), from = (free.length ? free : fits).slice(0, 12);
      const pick = () => { while (from.length) {
        // (rolled among the best, the better the likelier)
        const g = from.splice(Math.floor(from.length * rnd() * rnd()), 1)[0], ways = C.ways(g.B.plan, g.B.plan.areas.filter((a) => a.on).map((a) => a.rect));
        if (ways) return Object.assign(g.B.plan, trucks(def) ? { stands: standsOf(space, g.B) } : {}, { ways, plan: g.plan, sig: g.sig, score: rd(g.v), dropped, tried: good.length });
      } return null; };
      // (def.spares: the others of the best go along with it, for when it can't be furnished: V.build)
      const first = pick(); if (first) { if (def.spares) first.spare = pick; return first; }
      // nothing fits: the optional areas go, the last named first
      // (an office's hall stays while there are rooms to open off it)
      const halled = !!def.office && pieces.filter((p) => p.walled && p.type !== 'hall').length >= R.HALLROOMS;
      // (the closet beside the restroom at the back of a def.last goes after the rest)
      // (a works keeps the shops its floor is sure to have, the saw or the carving shop, till nothing else will go)
      const held = (p) => trucks(def) && !space.unheld && !!typeOf(p).work && def.areas.some((q) => q.type === p.type && q.sure && space.W * space.D >= q.sure);
      let k = pieces.map((p) => p.must || held(p) || (halled && p.type === 'hall') || (!!def.last && p.type === 'utility')).lastIndexOf(false);
      if (k < 0 && def.last) k = pieces.findIndex((p) => p.type === 'utility' && !p.must);
      // (then an open area the place is still itself without: none of what the type can't be without,
      // def.must, stands in it. A tiny bar is its bar)
      if (k < 0 && pieces.filter((p) => !p.walled && p.type !== 'entry').length > 1) k = pieces.map((p) => !p.walled && p.type !== 'entry' && !(def.must || []).some((o) => [...typeOf(p).needs, ...typeOf(p).may].includes(o))).lastIndexOf(true);
      // (a small lot with windows on both sides: fewer rooms than it should have, rather than nothing)
      if (k < 0 && inSuites && !space.few) { space.few = true; continue; }
      // (nor so: all of them again, the rooms at the back a little over or under their sizes)
      if (k < 0 && !inSuites && !space.loose) { space.loose = true; pieces = whole; dropped.length = 0; continue; }
      if (k < 0 && trucks(def) && !space.unheld) { space.unheld = true; space.loose = false; pieces = whole; dropped.length = 0; continue; }
      if (k < 0) return null;
      // (dealt over and over and still nothing: its rooms a little over their sizes before more of them go)
      if (def.redeal && dropped.length >= 2 && !space.loose) { space.loose = true; pieces = whole; dropped.length = 0; continue; }
      const type = pieces[k].type; dropped.push(type);
      // (an office's rooms go one at a time)
      pieces = R.settle(def.office && pieces.filter((p) => p.type === type).length > 1 ? pieces.filter((p, i) => i !== k) : pieces.filter((p) => p.type !== type));
      if (type === 'restroom') pieces = pieces.filter((p) => p.type !== 'hall' || p.must);
    }
  };
})();
