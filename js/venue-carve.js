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
  const shuffled = (l, rnd) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const typeOf = (c) => R.AREAS[c.type];

  // ---- step 4: the pieces, each with the floor it wants ----------------------------------------------
  // [{type, id, lo, hi, want, short, walled, must}]
  C.pieces = (def, space, rnd) => {
    const m2 = space.W * space.D, reg = space.region, out = [];
    for (const a of R.areasFor(def, m2, reg, rnd)) {
      const A = R.AREAS[a.type];
      for (let i = 0; i < a.n; i++) {
        const [lo, hi] = a.each || A.m2[reg], want = a.each ? (lo + hi) / 2 : Math.min(hi, Math.max(lo * 1.1, (a.share || A.share || 0) * m2));
        out.push(Object.assign({ type: a.type, id: a.n > 1 ? `${a.type}-${i + 1}` : a.type, lo: a.type === 'hall' ? 0 : lo, hi, want, short: (A.short || {})[reg] || 0, walled: !!A.walled, must: a.must }, a.type === 'kitchen' && a.share ? { serves: true } : {}, A.lies ? { lies: true } : {}, A.rooms ? { rooms: true } : {}));
      }
    }
    return out;
  };

  // (more floor than its open areas may fill: another of the kind that goes anywhere)
  const fillOut = (space, pieces) => {
    const out = pieces.slice(), open = () => out.filter((p) => !p.walled && p.type !== 'entry'), room = space.W * space.D - out.filter((p) => p.walled).reduce((s, p) => s + (p.want || 0), 0);
    for (let n = 2; n < 5 && open().length && open().reduce((s, p) => s + p.hi, 0) < room * 1.1; n++) { const p = open().find((q) => typeOf(q).at === 'any'); if (!p) break; out.push(Object.assign({}, p, { id: p.type + '-more' + n, extra: true })); }
    return out;
  };

  // ---- step 5: dividing ------------------------------------------------------------------------------
  // a line's place moved beside the window or door it would meet at the outer walls it reaches (lo, hi:
  // does it reach the front or left one, the back or right one), or null
  const beside = (space, side, u, lo, hi, h = T / 2) => {
    const doors = [{ wall: 'front', x: space.door.x, w: space.door.w }, ...(space.backAt != null ? [{ wall: 'back', x: space.backAt, w: 0.9 }] : [])];
    const walls = side === 'x' ? [lo && 'front', hi && 'back'] : [lo && 'left', hi && 'right'], ok = (v) => walls.every((w) => !w || R.wallOk(space.windows, doors, w, v - h, v + h));
    for (let k = 0; k < 40; k++) for (const v of [u - k * 0.05, u + k * 0.05]) if (ok(v)) return rd(v);
    return null;
  };
  // a rect cut in two, again and again, till each piece has its own: [{...piece, rect}]
  const cut = (rect, items, rnd, space) => {
    if (items.length === 1) return [Object.assign({}, items[0], { rect })];
    const l = shuffled(items, rnd), k = 1 + Math.floor(rnd() * (l.length - 1)), a = l.slice(0, k), b = l.slice(k), sum = (q) => q.reduce((s, p) => s + p.want, 0);
    const w = rect[2] - rect[0], d = rect[3] - rect[1], t = (sum(a) / (sum(a) + sum(b))) * (0.88 + 0.24 * rnd()), least = (q) => Math.max(...q.map((p) => (p.part ? 0.9 : p.short || 0) + (p.walled ? T : 0))), la = least(a), lb = least(b);
    // (never narrower than the narrowest side of what goes there; the other way if this one can't)
    let byX = rnd() < (w * w) / (w * w + d * d);
    if ((byX ? w : d) < la + lb) byX = !byX;
    if ((byX ? w : d) < la + lb) return null;
    const lay = (from, len) => snap(from + Math.max(la, Math.min(len - lb, len * t)));
    let at = byX ? lay(rect[0], w) : lay(rect[1], d);
    if (items.some((p) => p.walled)) at = byX ? beside(space, 'x', at, rect[1] < 0.01, rect[3] > space.D - 0.01) : beside(space, 'y', at, rect[0] < 0.01, rect[2] > space.W - 0.01);
    if (at == null) return null;
    if (byX ? at < rect[0] + 0.5 || at > rect[2] - 0.5 : at < rect[1] + 0.5 || at > rect[3] - 0.5) return null;
    const p = cut(byX ? [rect[0], rect[1], at, rect[3]] : [rect[0], rect[1], rect[2], at], a, rnd, space), q = p && cut(byX ? [at, rect[1], rect[2], rect[3]] : [rect[0], at, rect[2], rect[3]], b, rnd, space);
    return q && [...p, ...q];
  };
  // pieces shared out over several rects, each getting one at least and about what it can hold
  const deal = (rects, items, rnd, space) => {
    if (!rects.length || rects.length > items.length) return null;
    const bins = rects.map((r) => ({ r, m: areaOf(r), l: [], sum: 0 })), l = shuffled(items, rnd);
    bins.forEach((b, i) => { b.l.push(l[i]); b.sum = l[i].want; });
    for (const p of l.slice(rects.length)) { const b = bins.reduce((u, v) => (v.m - v.sum > u.m - u.sum ? v : u)); b.l.push(p); b.sum += p.want; }
    const out = [];
    for (const b of bins) { const c = cut(b.r, b.l, rnd, space); if (!c) return null; out.push(...c); }
    return out;
  };
  // the walled rooms in their block (rect; open: which of its sides face the floor), round their hall
  const block = (rect, items, open, space, rnd) => {
    const hall = items.find((p) => p.type === 'hall'), rest = items.filter((p) => p !== hall);
    if (!rest.length) return null;
    if (!hall) return cut(rect, rest, rnd, space);
    const [x0, y0, x1, y1] = rect, w = hall.width + T, sides = Object.keys(open).filter((k) => open[k]), from = sides[Math.floor(rnd() * sides.length)];
    let h, left;
    if (from === 'front') {
      const thru = space.backAt != null && (space.exit2 || rnd() < 0.6), end = thru || rnd() < 0.6 ? y1 : snap(y0 + (y1 - y0) * (0.4 + 0.35 * rnd()));
      const c = thru ? space.backAt : x0 + w / 2 + rnd() * (x1 - x0 - w), a = snap(Math.max(x0, Math.min(x1 - w, c - w / 2)));
      h = [a, y0, rd(a + w), end];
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
    const c = deal(left, rest, rnd, space);
    return c && [Object.assign({}, hall, { rect: h }), ...c];
  };
  // one way to divide the whole floor: the walled rooms across the back, in a back corner, or in both;
  // the open areas on what is left. {plan, cells} or null
  const divide = (space, pieces, rnd) => {
    const { W, D } = space, walled = pieces.filter((p) => p.walled), open = pieces.filter((p) => !p.walled && p.type !== 'entry');
    if (!open.length) return null;
    const need = (l) => l.reduce((s, p) => s + (p.type === 'hall' ? 0 : p.want), 0) * (0.9 + 0.4 * rnd());
    // (never shallower than its rooms are narrow)
    const deep = (l, d) => snap(Math.max(d, Math.max(...l.map((p) => p.short)) + T + 0.35 * rnd()));
    const hallIn = (l) => l.find((p) => p.type === 'hall');
    const plans = walled.length ? ['back', 'left', 'right', 'left', 'right', ...(walled.length > 3 && W > 9 ? ['both'] : [])] : ['none'], plan = plans[Math.floor(rnd() * plans.length)];
    const cells = [], floor = [];
    const corner = (l, right, wMax) => {
      const h = hallIn(l), m = need(l), w = snap(Math.max(Math.min(1.6, wMax), wMax * (0.3 + 0.7 * rnd()))), d = deep(l, h && rnd() < 0.7 ? m / Math.max(1, w - h.width - T) : (m + (h ? w * (h.width + T) : 0)) / w);
      if ( d > D * 0.72 || w > wMax + 0.01) return null;
      const xe = beside(space, 'x', right ? W - w : w, false, true), ye = beside(space, 'y', D - d, !right, right);
      if (xe == null || ye == null || xe < 1 || xe > W - 1) return null;
      const r = right ? [xe, ye, W, D] : [0, ye, xe, D], c = block(r, l, { front: true, left: right, right: !right }, space, rnd);
      return c && { r, c };
    };
    if (plan === 'none') floor.push([0, 0, W, D]);
    else if (plan === 'back') {
      const h = hallIn(walled), d = deep(walled, need(walled) / Math.max(1, W - (h ? h.width + T : 0)));
      if (d > D * 0.55) return null;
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
    const list = open.slice();
    // (more corners than pieces: another of the kind that goes anywhere, or one area going round the
    // corner: its part, floor of its own)
    for (let n = 2; list.length < floor.length; n++) { const p = open.find((q) => typeOf(q).at === 'any'); if (n > 4) return null; if (!p || rnd() < 0.5) { const o = open[Math.floor(rnd() * open.length)]; list.push(Object.assign({}, o, { id: o.id + '-part' + n, part: o.id, want: o.want * 0.3, extra: true })); continue; } list.push(Object.assign({}, p, { id: p.type + '-' + n, want: p.want / 2, extra: true })); }
    const m = floor.reduce((s, r) => s + areaOf(r), 0), sum = list.reduce((s, p) => s + p.want, 0), c = deal(floor, list.map((p) => Object.assign({}, p, { want: (p.want * m) / sum })), rnd, space);
    return c && { plan, cells: [...cells, ...c] };
  };

  // rooms along halls, as many as fit: the open areas across the front, behind them rows of rooms (as
  // deep as R.AREAS' deep) with halls between, front to back, or one hall across. Each row is cut into
  // the staff's rooms, the restrooms and rooms of mixed sizes. The back door is always off a hall.
  const ROWS = ['SH', 'HS', 'SHS', 'SHS', 'HSSH', 'SHSHS', 'SHSSH', 'HSSHS', 'SHSSHS', 'SHSSHSHS', 'SHSSHSSHS'];
  const suites = (space, pieces, rnd) => {
    const { W, D, region } = space, reg = R.REGIONS[region], tmpl = pieces.find((p) => p.rooms), A = typeOf(tmpl), kinds = Object.values(A.rooms[region]), [d0, d1] = A.deep[region].map((v) => v + T);
    const open = pieces.filter((p) => !p.walled && p.type !== 'entry'), staff = pieces.filter((p) => p.walled && !p.rooms && p.type !== 'hall'), wide = [reg.hallRooms[0] + T + 0.05, reg.hallRooms[1] + T + 0.05], back = space.backAt, short = tmpl.short + T;
    if (!open.length) return null;
    const wantOpen = open.reduce((s, p) => s + p.want, 0), across = W > 6 && rnd() < (D / W < 1.05 ? 0.5 : 0.15), meets = (side, y) => R.wallOk(space.windows, [], side, y - T / 2, y + T / 2), y00 = Math.max(...open.map((p) => p.short)) + T / 2 + 0.02;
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

  // ---- small areas laid on others (a stage, a DJ's booth) ----------------------------------------------
  // each against a wall of the area it lies on, clear of windows, doors and the floor before them, open
  // floor before it: [{id, kind, room: 0, rect, inset, on, wall}], or null when one it must have won't fit
  C.lay = (space, B, pieces, rnd) => {
    const { W, D, region } = space, plan = B.plan, m2 = W * D, out = [], hits = (a, b, g = 0) => a[0] < b[2] + g && a[2] > b[0] - g && a[1] < b[3] + g && a[3] > b[1] - g;
    const keep = plan.doors.map((d) => {
      if (d.wall === 'front') return [d.x - d.w / 2 - 0.4, 0, d.x + d.w / 2 + 0.4, 1.9]; if (d.wall === 'back') return [d.x - d.w / 2 - 0.15, D - 1.3, d.x + d.w / 2 + 0.15, D];
      const w = plan.walls[d.wi], h = d.w / 2 + 0.12; return w.x1 - w.x0 < w.y1 - w.y0 ? [d.at[0] - 1.1, d.at[1] - h, d.at[0] + 1.1, d.at[1] + h] : [d.at[0] - h, d.at[1] - 1.1, d.at[0] + h, d.at[1] + 1.1];
    });
    // (a wall's face along one side of an area, u0 to u1 along it, or null)
    const facing = (side, at) => plan.walls.filter((w) => { const up = w.x1 - w.x0 < w.y1 - w.y0; return up === (side !== 'back') && Math.abs((up ? w.x0 + w.x1 : w.y0 + w.y1) / 2 - at) < 0.08; });
    const face = (side, at, u0, u1, walls) => {
      if ((side === 'left' && at < 0.01) || (side === 'right' && at > W - 0.01) || (side === 'back' && at > D - 0.01)) return (space.windows || []).some((q) => q.wall === side && q.b > u0 - 0.05 && q.a < u1 + 0.05) ? null : at;
      for (const w of walls) { const up = side !== 'back'; if ((up ? w.y0 : w.x0) <= u0 + 0.01 && (up ? w.y1 : w.x1) >= u1 - 0.01) return side === 'left' ? w.x1 : up ? w.x0 : w.y0; }
      return null;
    };
    for (const p of pieces) {
      const L = typeOf(p).lies, near = L.by && out.find((o) => o.kind === L.by), hosts = L.on.flatMap((k) => B.tiles.filter((c) => c.type === k && !c.part).sort((a, b) => (a.id < b.id ? -1 : 1)));
      const one = (list, id) => {
        for (const k of [1, 0.75, 0.5, 0]) {
          const g = Math.min(1, m2 / L.grow) * (0.8 + 0.4 * rnd()) * k, w = snap(L.w[region][0] + (L.w[region][1] - L.w[region][0]) * Math.min(1, g)), d = snap(L.d[region][0] + (L.d[region][1] - L.d[region][0]) * Math.min(1, g));
          for (const c of list) {
            const [x0, y0, x1, y1] = c.net, found = [];
            // (beside the front door, its back to the front wall or, further in, facing who comes in)
            if (L.door) {
              const q = space.door, off = q.w / 2 + 0.42;
              for (const r of [[q.x + off, 0, q.x + off + w, d], [q.x - off - w, 0, q.x - off, d], ...(D > 9 ? [[q.x + 0.3, 2.0, q.x + 0.3 + L.w[region][0], 2.0 + L.d[region][0]], [q.x - 0.3 - L.w[region][0], 2.0, q.x - 0.3, 2.0 + L.d[region][0]]] : [])])
                if (!(r[0] < x0 - 0.01 || r[1] < y0 - 0.01 || r[2] > x1 + 0.01 || r[3] > y1 + 0.01) && !keep.some((z) => hits(r, z)) && !out.some((o) => hits(r, o.rect, 0.02) || (o.front && hits(r, o.front)))) found.push(r);
              if (!found.length) continue;
              const near0 = found.filter((r) => r[1] < 1), l = near0.length && rnd() < 0.8 ? near0 : found, r = l[Math.floor(rnd() * l.length)];
              out.push({ id, kind: p.type, room: 0, rect: r.map(rd), inset: true, on: c.id, wall: r[1] < 1 ? 'front' : null });
              return true;
            }
            for (const side of ['left', 'right', 'back']) {
              const [a, b, at] = side === 'left' ? [y0, y1, x0] : side === 'right' ? [y0, y1, x1] : [x0, x1, y1], n = Math.floor((b - a - w) / 0.2), walls = n >= 0 ? facing(side, at) : [];
              for (let i = 0; i <= n + 1 && n >= 0; i++) {
                const u = i > n ? b - w : a + i * 0.2, q = face(side, at, u, u + w, walls); if (q == null) continue;
                const r = side === 'left' ? [q, u, q + d, u + w] : side === 'right' ? [q - d, u, q, u + w] : [u, q - d, u + w, q], f = side === 'left' ? [q, u, q + d + L.clear, u + w] : side === 'right' ? [q - d - L.clear, u, q, u + w] : [u, q - d - L.clear, u + w, q];
                if (r[0] < x0 - 0.07 || r[1] < y0 - 0.07 || r[2] > x1 + 0.07 || r[3] > y1 + 0.07 || f[0] < 0 || f[1] < 0 || f[2] > W) continue;
                if (L.inner && r[1] < Math.min(2.2, D * 0.28)) continue;
                if (keep.some((z) => hits(r, z)) || out.some((o) => hits(r, o.rect, 0.02) || hits(f, o.rect) || (o.front && hits(r, o.front))) || plan.walls.some((z) => hits(f, [z.x0, z.y0, z.x1, z.y1], -0.02))) continue;
                if (near) { const gap = Math.max(0, r[0] - near.rect[2], near.rect[0] - r[2]) + Math.max(0, r[1] - near.rect[3], near.rect[1] - r[3]); if (gap > 1.3) continue; }
                const t = b - a - w < 0.05 ? 0.5 : (u - a) / (b - a - w); found.push({ r, f, side, mid: 1 - Math.abs(t - 0.5) * 2 });
              }
            }
            if (!found.length) continue;
            const mid = rnd() < 0.62, side = found[Math.floor(rnd() * found.length)].side, l = near ? found : found.filter((q) => q.side === side), best = l.reduce((u, v) => ((mid ? v.mid > u.mid : v.mid < u.mid) ? v : u));
            out.push({ id, kind: p.type, room: 0, rect: best.r.map(rd), inset: true, on: c.id, wall: best.side, front: best.f.map(rd) });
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
    const A = p.rect, B = q.rect, on = (u, v) => Math.abs(u - v) < 0.002;
    if (on(A[2], B[0]) || on(B[2], A[0])) { const a = Math.max(A[1], B[1]), b = Math.min(A[3], B[3]); return b - a > 0.02 ? { side: 'x', at: on(A[2], B[0]) ? A[2] : A[0], a, b, low: on(A[2], B[0]) ? p : q } : null; }
    if (on(A[3], B[1]) || on(B[3], A[1])) { const a = Math.max(A[0], B[0]), b = Math.min(A[2], B[2]); return b - a > 0.02 ? { side: 'y', at: on(A[3], B[1]) ? A[3] : A[1], a, b, low: on(A[3], B[1]) ? p : q } : null; }
    return null;
  };
  // the walls between cells: a line wherever a walled room meets anything, runs joined, their ends into
  // the walls they meet
  const wallsOf = (space, touches) => {
    const lines = new Map();
    for (const t of touches) if ((t.p.walled || t.q.walled) && !t.open) { const k = t.side + rd(t.at); if (!lines.has(k)) lines.set(k, { side: t.side, at: t.at, l: [] }); lines.get(k).l.push([t.a, t.b]); }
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
      if (!(t.p.walled || t.q.walled) || t.open) continue;
      const lo = t.low === c, k = t.side === 'x' ? (lo ? 2 : 0) : lo ? 3 : 1, len = t.side === 'x' ? c.rect[3] - c.rect[1] : c.rect[2] - c.rect[0];
      // (a side only partly on a wall keeps its line: the wall stands in it there)
      const all = touches.filter((u) => (u.p === c || u.q === c) && u.side === t.side && Math.abs(u.at - t.at) < 0.002 && (u.p.walled || u.q.walled) && !u.open).reduce((s, u) => s + u.b - u.a, 0);
      if (all > len - 0.02) r[k] = rd(t.at + (lo ? -T / 2 : T / 2));
    }
    return r;
  };
  // C.build(space, cells, rnd): the finished division, or {fail: why}
  C.build = (space, cells0, rnd = rng(1)) => {
    const { W, D } = space, reg = R.REGIONS[space.region], cells = cells0.map((c) => Object.assign({ id: c.type }, c, { walled: !!typeOf(c).walled })), fail = (why) => ({ fail: why });
    const tiles = cells.filter((c) => c.type !== 'entry'), touches = [];
    for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) { const t = touch(tiles[i], tiles[j]); if (t) touches.push(Object.assign(t, { p: tiles[i], q: tiles[j] }, tiles[i].type === 'hall' && tiles[j].type === 'hall' ? { open: true } : {})); }
    for (const c of tiles) c.net = inner(c, touches);
    const around = (c) => touches.filter((t) => t.p === c || t.q === c).map((t) => ({ t, o: t.p === c ? t.q : t.p }));
    const walls = wallsOf(space, touches), front = { wall: 'front', x: space.door.x, w: space.door.w, leaves: space.door.leaves || 1, open: space.door.open || 'swing' };
    const doors = [front];
    if (space.backAt != null) doors.push({ wall: 'back', kind: 'back', x: space.backAt, w: 0.9, out: true });
    const hit = R.wallHits({ room: { W, D }, walls, windows: space.windows, doors });
    if (hit.length) return fail(hit[0]);
    const wallAt = (t, u) => walls.findIndex((w) => (t.side === 'x' ? Math.abs((w.x0 + w.x1) / 2 - t.at) < 0.003 && w.y0 <= u && w.y1 >= u && w.y1 - w.y0 > w.x1 - w.x0 : Math.abs((w.y0 + w.y1) / 2 - t.at) < 0.003 && w.x0 <= u && w.x1 >= u && w.x1 - w.x0 > w.y1 - w.y0));
    // each walled room's one door, from the first kind of place it may open off (the rules' order), the
    // widest wall between; never one it is kept apart from; the public never led through staff rooms
    const links = [];
    for (const c of tiles.filter((q) => q.walled)) {
      const A = typeOf(c), wide = c.type === 'hall' ? 0 : reg.door[c.type === 'restroom' ? 1 : 0], room = wide + 0.24;
      const next = A.next || Object.keys(R.AREAS).filter((k) => !R.AREAS[k].walled && k !== 'entry');
      let best = null;
      for (const { t, o } of around(c)) {
        const O = typeOf(o), k = next.indexOf(o.type);
        if (k < 0 || (A.apart || []).includes(o.type) || (O.apart || []).includes(c.type) || (A.who === 'public' && O.who === 'staff')) continue;
        if (c.type === 'hall') { if (t.b - t.a > Math.min(c.rect[2] - c.rect[0], c.rect[3] - c.rect[1]) + 0.02 || t.b - t.a < reg.hall[0]) continue; } else if (t.b - t.a < room + T) continue;
        const v = (c.type === 'hall' || o.type !== 'hall' || c.serves ? 0 : -10) + k - 0.05 * (t.b - t.a);
        if (!best || v < best.v) best = { v, t, o };
      }
      // (a hall off another hall: open to it)
      if (!best && c.type === 'hall' && around(c).some(({ t }) => t.open)) continue;
      if (!best) return fail(`${c.id}: no wall for its door`);
      const { t, o } = best, w = c.type === 'hall' ? rd(t.b - t.a - T - 0.1) : wide, lo = t.a + T / 2 + 0.1 + w / 2, hi = t.b - T / 2 - 0.1 - w / 2, out = c.type === 'restroom' && reg.restroom.out, // (Japan's small restrooms open outward: no floor inside to spare for the door)
        u = c.type === 'hall' ? (t.a + t.b) / 2 : rnd() < 0.45 ? lo : rnd() < 0.8 ? hi : (lo + hi) / 2, wi = wallAt(t, u);
      if (wi < 0) return fail(`${c.id}: no wall under its door`);
      const d = { wall: 'inner', wi, kind: c.type === 'restroom' ? 'restroom' : c.type === 'hall' ? 'hall' : c.type === 'utility' ? 'utility' : c.type === 'office' ? 'office' : c.type === 'kitchen' ? 'kitchen' : A.rooms ? 'suite' : 'staff', x: rd(u), w, swing: (t.low === c) !== !!out ? -1 : 1, at: t.side === 'x' ? [rd(t.at), rd(u)] : [rd(u), rd(t.at)], into: c.id, from: o.id };
      if (c.type === 'hall') d.fixed = true; else if (Math.abs(u - hi) < 0.01) d.hinge = 'end';
      doors.push(d); links.push([c, o, d]);
    }
    // the open areas reach each other across a side as wide as a way
    for (const t of touches) if ((!t.p.walled && !t.q.walled && t.b - t.a >= reg.aisle) || (t.open && t.b - t.a >= reg.hall[0])) links.push([t.p, t.q, null]);
    // the entry, just inside the front door
    const ew = Math.max(space.door.w + 0.3, space.region === 'jp' ? 1.0 : 1.5), ed = Math.min(1.5, D * 0.2), ex = Math.max(0, Math.min(W - ew, space.door.x - ew / 2)), entry = cells.find((c) => c.type === 'entry' && c.rect) || { type: 'entry', id: 'entry', rect: [rd(ex), 0, rd(ex + ew), rd(ed)] };
    const start = tiles.find((c) => space.door.x >= c.rect[0] && space.door.x <= c.rect[2] && c.rect[1] < 0.01);
    if (!start || start.walled) return fail('the front door opens into no open area');
    const got = new Set([start]);
    for (let grew = true; grew; ) { grew = false; for (const [a, b] of links) if (got.has(a) !== got.has(b)) { got.add(a); got.add(b); grew = true; } }
    if (got.size < tiles.length) return fail(`${tiles.find((c) => !got.has(c)).id}: not reached from the front door`);
    // rooms: the open floor first
    const openCells = tiles.filter((c) => !c.walled), box = openCells.reduce((q, c) => [Math.min(q[0], c.net[0]), Math.min(q[1], c.net[1]), Math.max(q[2], c.net[2]), Math.max(q[3], c.net[3])], [W, D, 0, 0]);
    const rooms = [{ id: 'front', kind: 'front', rect: box }, ...tiles.filter((c) => c.walled).map((c) => ({ id: c.id, kind: c.type === 'storage' ? 'stock' : c.type === 'utility' ? 'closet' : c.type, rect: c.net, tile: c.type === 'restroom' || undefined }))];
    const roomOf = (c) => (c.walled ? rooms.findIndex((r) => r.id === c.id) : 0);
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
    const mask = C.floor(plan, half - 0.05, S), cost = new Float32Array(nx * ny).fill(1), open = plan.areas.filter((a) => !a.inset && !a.room);
    for (const a of open) for (let j = Math.floor(a.rect[1] / S); j < Math.min(ny, a.rect[3] / S); j++) for (let i = Math.floor(a.rect[0] / S); i < Math.min(nx, a.rect[2] / S); i++) {
      const x = (i + 0.5) * S, y = (j + 0.5) * S, e = Math.min(a.rect[0] > 0.01 ? x - a.rect[0] : 9, a.rect[1] > 0.01 ? y - a.rect[1] : 9, a.rect[2] < W - 0.01 ? a.rect[2] - x : 9, a.rect[3] < D - 0.01 ? a.rect[3] - y : 9);
      cost[j * nx + i] = e < half + 0.1 ? 1 : a.kind === 'bar' ? 2.2 : 1.5;
    }
    for (const q of solids) for (let j = Math.max(0, Math.floor((q[1] - half + 0.05) / S)); j < Math.min(ny, (q[3] + half - 0.05) / S); j++) for (let i = Math.max(0, Math.floor((q[0] - half + 0.05) / S)); i < Math.min(nx, (q[2] + half - 0.05) / S); i++) { const x = (i + 0.5) * S, y = (j + 0.5) * S; if (x > q[0] - half + 0.05 && x < q[2] + half - 0.05 && y > q[1] - half + 0.05 && y < q[3] + half - 0.05) mask[j * nx + i] = 0; }
    const at = (p) => Math.max(0, Math.min(ny - 1, Math.floor(p[1] / S))) * nx + Math.max(0, Math.min(nx - 1, Math.floor(p[0] / S)));
    const near = (p) => { let b = -1, bd = 1e9; const i0 = Math.floor(p[0] / S), j0 = Math.floor(p[1] / S); for (let j = Math.max(0, j0 - 9); j < Math.min(ny, j0 + 10); j++) for (let i = Math.max(0, i0 - 9); i < Math.min(nx, i0 + 10); i++) if (mask[j * nx + i]) { const d = Math.hypot(i - i0, j - j0); if (d < bd) { bd = d; b = j * nx + i; } } return b; };
    const start = near([plan.doors[0].x, half]), used = new Uint8Array(nx * ny);
    if (start < 0) return null;
    used[start] = 1;
    const goals = [];
    for (const d of plan.doors) {
      if (d.wall === 'back') { const r = plan.areas.find((a) => !a.inset && d.x > a.rect[0] && d.x < a.rect[2] && a.rect[3] > D - 0.01); if (r && (r.kind === 'hall' || !r.room)) goals.push(near([d.x, D - half])); }
      if (d.wall !== 'inner') continue;
      const w = plan.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, o = plan.areas.find((a) => a.id === d.from);
      if (o && (o.kind === 'hall' || !o.room)) { const c = plan.areas.find((a) => a.id === d.into), s = !c ? d.swing : (sw ? (c.rect[0] + c.rect[2]) / 2 > d.at[0] : (c.rect[1] + c.rect[3]) / 2 > d.at[1]) ? 1 : -1; goals.push(near(sw ? [d.at[0] - s * (T / 2 + half), d.at[1]] : [d.at[0], d.at[1] - s * (T / 2 + half)])); }
    }
    for (const p of to) goals.push(near(p));
    // (into each open area: the nearest floor a way's half in from its edge)
    const into = open.map((a) => { const m = new Uint8Array(nx * ny); let n = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * S, y = (j + 0.5) * S; if (mask[j * nx + i] && x > a.rect[0] + 0.1 && x < a.rect[2] - 0.1 && y > a.rect[1] + 0.1 && y < a.rect[3] - 0.1) { m[j * nx + i] = 1; n++; } } return n ? m : null; });
    if (goals.some((g) => g < 0) || into.includes(null)) return null;
    for (const goal of [...goals.map((g) => (k) => k === g), ...into.map((m) => (k) => m[k])]) {
      // (from every way already there, the cheapest path: buckets of tenths)
      const dist = new Float64Array(nx * ny).fill(1e9), prev = new Int32Array(nx * ny).fill(-1), q = [];
      const put = (k, d) => { const b = Math.floor(d * 10); (q[b] || (q[b] = [])).push(k); };
      for (let k = 0; k < used.length; k++) if (used[k]) { dist[k] = 0; put(k, 0); }
      let end = -1;
      for (let b = 0; b < q.length && end < 0; b++) for (let n = 0; q[b] && n < q[b].length; n++) {
        const k = q[b][n]; if (Math.floor(dist[k] * 10) < b) continue;
        if (goal(k)) { end = k; break; }
        const i = k % nx, j = (k - i) / nx;
        for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + c, m = v * nx + u; if (u < 0 || v < 0 || u >= nx || v >= ny || !mask[m]) continue; const p = prev[k], turn = p >= 0 && k - p !== m - k ? 1.5 : 0, e = dist[k] + cost[m] + turn; if (e < dist[m] - EPS) { dist[m] = e; prev[m] = k; put(m, e); } }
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
    const { W, D } = space, reg = R.REGIONS[space.region], { plan, tiles, touches } = B, people = R.people(W * D, space.region);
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
      if (m + tiles.reduce((v, q) => v + (q.part === c.id ? areaOf(q.net) : 0), 0) > hi + 0.01) return `${c.id}: ${m.toFixed(1)} m2, over ${hi}`;
      if (Math.min(w, d) < (A.short[space.region] || 0) - 0.01) return `${c.id}: ${Math.min(w, d).toFixed(2)} m wide`;
      // (long enough for what stands in it past its door's swing)
      if (A.long && Math.max(w, d) < (A.long[space.region] || 0)) return `${c.id}: ${Math.max(w, d).toFixed(2)} m long`;
      if (c.type === 'restroom' && Math.max(w, d) < reg.restroom.size[1]) return `${c.id}: ${Math.max(w, d).toFixed(2)} m long`;
      if (c.walled && c.type !== 'hall' && Math.max(w, d) / Math.min(w, d) > 3.6) return `${c.id}: a corridor, not a room`;
      if (A.at === 'back' && !B.suites && c.rect[1] < Math.min(3, D * 0.3)) return `${c.id}: at the front`;
      if (A.at === 'front' && c.rect[1] > 0.01) return `${c.id}: not at the front`;
      // (at the side: its back against a wall long enough to work along, or big enough to stand free)
      if (A.at === 'side') {
        const s = A.short[space.region], solid = Math.max(c.rect[0] < 0.01 || c.rect[2] > W - 0.01 ? d : 0, c.rect[3] > D - 0.01 ? w : 0, ...touches.filter((t) => (t.p === c || t.q === c) && (t.p.walled || t.q.walled)).map((t) => t.b - t.a));
        if (solid < s && Math.min(w, d) < s * 1.7) return `${c.id}: no wall to back onto`;
      }
      if (A.next && !c.walled && !touches.some((t) => (t.p === c && A.next.includes(t.q.type)) || (t.q === c && A.next.includes(t.p.type)))) return `${c.id}: next to none of ${A.next.join(', ')}`;
    }
    if (B.suites && tiles.reduce((s, c) => s + (typeOf(c).rooms ? areaOf(c.net) : 0), 0) < W * D * R.ROOMSHARE * (space.few ? 0.65 : 1)) return 'too little of the floor in rooms';
    for (const t of touches) if (t.p.type === t.q.type && typeOf(t.p).open && !t.p.part && !t.q.part) return 'two dance floors side by side';
    // the way out at the back: past 50 people down the hall, never through a kitchen or a storeroom;
    // never in a restroom, an office or a closet
    if (space.backAt != null) {
      const c = tiles.find((q) => q.rect[3] > D - 0.01 && space.backAt > q.rect[0] && space.backAt < q.rect[2]);
      if (!c || ['restroom', 'office', 'utility'].includes(c.type) || typeOf(c).rooms) return 'the back door opens into ' + (c ? c.id : 'nothing');
      if (people >= reg.exits2 && c.walled && c.type !== 'hall') return `the second way out is through the ${c.id}`;
    }
    const halls = tiles.filter((c) => c.type === 'hall'), hall = B.suites ? null : halls[0];
    if (hall && Math.max(hall.net[2] - hall.net[0], hall.net[3] - hall.net[1]) > 6 && !(space.backAt != null && hall.rect[3] > D - 0.01)) return 'hall: a dead end over 6 m';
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
      if (staff) for (const q of space.windows || []) if (sideWin(c, q)) v += 2.5;
      if (c.type === 'restroom' && c.rect[1] < D * 0.45) v += 1;
    }
    // (a stage among the tables rather than by the bar; no dance floor just inside the door)
    for (const a of B.plan.areas) if (a.on && a.kind === 'stage' && B.tiles.find((c) => c.id === a.on).type === 'bar') v += 2.5;
    if (B.start && typeOf(B.start).open) v += 1.5;
    // (rooms along halls: as much of the floor in rooms as can be)
    if (B.suites) v -= (B.tiles.reduce((s, c) => s + (typeOf(c).rooms ? areaOf(c.net) : 0), 0) / (W * D)) * 16;
    // (two of a kind apart, or they read as one; every restroom off the hall where there is one)
    for (const t of B.touches) if (t.p.type === t.q.type && !t.p.walled && !t.p.part && !t.q.part) v += 4;
    if (B.tiles.some((c) => c.type === 'hall')) for (const d of B.plan.doors) if (d.kind === 'restroom' && d.from !== 'hall') v += 1.5;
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

  const TRIES = 7000, ENOUGH = 40;
  C.why = {}; // (the rules that turned divisions down, counted: for tests)
  C.carve = (def, space0, opt = {}) => {
    const seed = (opt.seed || 1) >>> 0, rnd = rng(seed * 7919 + 17), space = Object.assign({ windows: [] }, space0), reg = R.REGIONS[space.region], people = R.people(space.W * space.D, space.region);
    space.exit2 = people >= reg.exits2;
    let pieces = C.pieces(def, space, rnd), lies = pieces.filter((p) => p.lies);
    pieces = pieces.filter((p) => !p.lies);
    const inSuites = pieces.some((p) => p.rooms);
    // (where the floor is for rooms, the bar, the kitchen and the stores are small ones)
    if (inSuites) pieces = pieces.map((p) => (['bar', 'kitchen', 'storage', 'lounge'].includes(p.type) ? Object.assign({}, p, { want: Math.max(p.lo * 1.15, p.want * 0.45) }) : p));
    const dropped = [], avoid = new Set(opt.avoid || []), whole = pieces;
    for (;;) {
      const good = [];
      // (off a deep row a restroom or a closet runs longer than it needs)
      const all = inSuites ? pieces.map((p) => (p.type === 'restroom' || p.type === 'utility' ? Object.assign({}, p, { hi: p.hi * 1.35 }) : p)) : fillOut(space, space.loose ? pieces.map((p) => (p.walled ? Object.assign({}, p, { hi: p.hi * 1.5, lo: p.type === 'kitchen' ? p.lo * 0.85 : p.lo }) : p)) : pieces);
      for (let i = 0; i < TRIES && good.length < ENOUGH * (inSuites ? 2 : 1) && !(inSuites && i > 2500 && !good.length); i++) {
        const list = all.map((p) => (p.type === 'hall' ? Object.assign({}, p, { width: reg.hall[people >= 50 ? 1 : 0] + 0.2 * rnd() }) : p)), dv = (inSuites ? suites : divide)(space, list, rnd);
        if (!dv) continue;
        const B = C.build(space, dv.cells, rnd); if (dv.suites) { B.suites = true; if (B.plan) B.plan.suites = dv.plan; }
        // (the rules first: they are quick, and turn most down before anything is laid on them)
        if (!B.fail) B.fail = broken(space, B, all);
        if (lies.length && !B.fail) { const l = C.lay(space, B, lies, rnd); if (l) B.plan.areas.push(...l); else B.fail = 'no wall for what stands on another area'; }
        const why = B.fail;
        if (why) { const k = why.replace(/[\d.]+/g, '#'); C.why[k] = (C.why[k] || 0) + 1; continue; }
        good.push({ B, plan: dv.plan, v: worth(space, B, all) });
      }
      good.sort((a, b) => a.v - b.v);
      // (the best of each arrangement, and none much worse than the best of all)
      const seen = new Set(), fits = good.map((g) => Object.assign(g, { sig: C.signature(g.B.plan) })).filter((g) => (avoid.size || g.v < good[0].v + 2) && !seen.has(g.sig) && seen.add(g.sig)), free = fits.filter((g) => !avoid.has(g.sig)), from = (free.length ? free : fits).slice(0, 12);
      while (from.length) {
        // (rolled among the best, the better the likelier)
        const g = from.splice(Math.floor(from.length * rnd() * rnd()), 1)[0], ways = C.ways(g.B.plan, g.B.plan.areas.filter((a) => a.on).map((a) => a.rect));
        if (ways) return Object.assign(g.B.plan, { ways, plan: g.plan, sig: g.sig, score: rd(g.v), dropped, tried: good.length });
      }
      // nothing fits: the optional areas go, the last named first
      let k = pieces.map((p) => p.must).lastIndexOf(false);
      // (then an open area the place is still itself without: none of what the type can't be without,
      // def.must, stands in it. A tiny bar is its bar)
      if (k < 0 && pieces.filter((p) => !p.walled && p.type !== 'entry').length > 1) k = pieces.map((p) => !p.walled && p.type !== 'entry' && !(def.must || []).some((o) => [...typeOf(p).needs, ...typeOf(p).may].includes(o))).lastIndexOf(true);
      // (a small lot with windows on both sides: fewer rooms than it should have, rather than nothing)
      if (k < 0 && inSuites && !space.few) { space.few = true; continue; }
      // (nor so: all of them again, the rooms at the back a little over or under their sizes)
      if (k < 0 && !inSuites && !space.loose) { space.loose = true; pieces = whole; dropped.length = 0; continue; }
      if (k < 0) return null;
      const type = pieces[k].type; dropped.push(type);
      pieces = R.settle(pieces.filter((p) => p.type !== type));
      if (type === 'restroom') pieces = pieces.filter((p) => p.type !== 'hall' || p.must);
    }
  };
})();
