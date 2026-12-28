/* A business's front laid out by js/front-rules.js. Plain numbers in, plain numbers out: the app's side is
 * js/front-plan.js. The lot's frame: u along the street, v back from it (the sidewalk is v < 0).
 *   frontCarve.carve(o, { seed })
 *     o.mode 'walk'  the wall stands on the sidewalk: o.wall { u0, u1, v }, o.shops [{ trade, u0, u1, door: { u, w } }],
 *                    o.doors (every door in that wall, { u, w }), o.kerb(u) (the wall to the kerb), o.fixed [{ u, v, r }]
 *            'yard'  behind a front yard: o.wall, o.shops, o.lines (openings through the lot's front: [{ u0, u1, kind }]),
 *                    o.keep (porches, steps, drives: [rects]), o.len
 *            'lot'   behind parking: o.strip, o.room [lo, hi], o.entries [{ u0, u1 }], o.paths, o.signs [{ t, u, v, w }],
 *                    o.stalls, o.paved, o.things (what else stands there), o.green (what is left in grass) [rects],
 *                    o.wall { u0, u1, v, v1 }, o.doors, o.lane (-1 or 1: the side the drive-up runs down), o.deep,
 *                    o.inside(u, v), o.solid(u, v0, v1) (paving a hedge there would stand on), o.fixed (lights, trunks)
 *     o.look: js/front-rules.js Q.lookOf
 * Returns { mode, look, items: [{ k, rect, face?, shop?, .. }], edges: [{ kind, a, b, h, w }] }.
 *   frontCarve.check(o, plan)   what is wrong with it, in words: [] when nothing is
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.frontRules, L = (MB.frontCarve = {});
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, over = (a, b, e = 0.02) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  const near = (f, r) => Math.hypot(Math.max(r[0] - f.u, 0, f.u - r[2]), Math.max(r[1] - f.v, 0, f.v - r[3])) - f.r; // (a round thing to a rectangle)
  // what is left of [a, b] outside the gaps
  const spans = (a, b, gaps) => { const o = []; let x = a; for (const [p, q] of gaps.slice().sort((m, n) => m[0] - n[0])) { if (p > x) o.push([x, Math.min(p, b)]); x = Math.max(x, q); if (x >= b) break; } if (x < b) o.push([x, b]); return o.filter((s) => s[1] - s[0] > 0.01); };
  // how much of the walk is left past depth d for the stretch [u0, u1]: to the kerb, or to what stands on it
  const wayPast = (o, u0, u1, d) => { let way = 1e9; for (let u = u0 - 0.4; u <= u1 + 0.41; u += 0.2) way = Math.min(way, o.kerb(u) - d); for (const f of o.fixed) { const out = o.wall.v - f.v; if (f.u + f.r > u0 - 0.4 && f.u - f.r < u1 + 0.4 && out + f.r > 0) way = Math.min(way, out - f.r - d); } return way; };

  L.carve = (o, opt) => {
    const R = rng((opt.seed | 0) ^ 0x5f3a), pick = (l) => l[Math.floor(R() * l.length)], odds = (m) => { const e = Object.entries(m); let t = R() * e.reduce((s, x) => s + x[1], 0); for (const [k, w] of e) if ((t -= w) < 0) return k; return e[0][0]; };
    const P = { mode: o.mode, look: o.look, items: [], edges: [] }, add = (k, rect, more) => { const i = Object.assign({ k, rect: rect.map(r2) }, more); P.items.push(i); return i; };
    const taste = (shop) => ({ shop, planter: odds(Q.PLANTERS[o.look]), hue: Math.floor(R() * 1e6) });
    if (o.mode === 'walk') for (const [i, s] of o.shops.entries()) shopfront(s, i);
    else if (o.mode === 'yard') yard();
    else lot();
    return P;

    // ---- on the sidewalk ------------------------------------------------------------------------------------------
    function shopfront(s, i) {
      const T = Q.TRADES[s.trade] || Q.PLAIN, t = taste(i), W = Q.WALK, len = s.u1 - s.u0; let used = 0, n = 0;
      const roll = { bare: R() < (T.show ? Q.BARE.goods : T.cafe >= 0.3 ? Q.BARE.food : Q.BARE.most), pair: R() < T.pair, show: T.show && R() < T.show[1], cafe: R() < T.cafe, bench: R() < T.bench, trough: R() < T.trough, board: R() < T.board }; if (roll.bare) return;
      const put = (k, c, more) => {
        const G = Q.THINGS[k], q = [c - G.w / 2, o.wall.v - W.wall - G.d, c + G.w / 2, o.wall.v - W.wall];
        if (q[0] < Math.max(s.u0 + 0.12, o.wall.u0 + W.end) || q[2] > Math.min(s.u1 - 0.12, o.wall.u1 - W.end) || used + G.w > len * W.share || (!more && n >= Q.MOST)) return null;
        if (o.doors.some((d) => q[0] < d.u + d.w / 2 + W.door && q[2] > d.u - d.w / 2 - W.door) || P.items.some((p) => over([q[0] - 0.12, q[1], q[2] + 0.12, q[3]], p.rect)) || o.fixed.some((f) => near(f, q) < 0.25)) return null;
        if (wayPast(o, q[0] - 0.05, q[2] + 0.05, G.d + W.wall + 0.02) < W.clear) return null;
        used += G.w; if (!more || more.n) n++; return add(k, q, Object.assign({ face: [0, -1] }, t, more));
      };
      // (the places to try: out from the door on its glass side first, then the other)
      const d = s.door, side = d.u < (s.u0 + s.u1) / 2 ? 1 : -1, along = (k, from) => { const w = Q.THINGS[k].w; for (let x = from; x < len; x += 0.15) for (const sd of [side, -side]) { const c = d.u + sd * (d.w / 2 + W.door + 0.02 + w / 2 + x); const got = put(k, c); if (got) return got; } return null; };
      if (roll.pair) { const w = Q.THINGS[t.planter].w, at = (sd) => d.u + sd * (d.w / 2 + W.door + 0.02 + w / 2), a = put(t.planter, at(side), { n: 1 }), b = put(t.planter, at(-side), { n: 0 }); if (a && b) a.pair = b.pair = true; }
      if (roll.show) along(T.show[0], 0.25);
      if (roll.cafe) for (let j = 0; j < (len > 8 ? 3 : 2); j++) if (!along('cafe', 0.2)) break;
      if (roll.bench && !P.items.some((p) => p.shop === i && p.k === 'cafe')) along('bench', 0.35);
      if (roll.trough && !roll.show) along('trough', 0.3);
      if (roll.board) along('aframe', 0);
    }

    // ---- a front yard -----------------------------------------------------------------------------------------------
    function yard() {
      const Y = Q.YARD, s = o.shops[0], T = Q.TRADES[s.trade] || Q.PLAIN, t = taste(0), deep = o.wall.v, walk = o.lines.find((l) => l.kind === 'walk'), gaps = o.lines.map((l) => [l.u0 - Y.gap, l.u1 + Y.gap]);
      const free = (q, m = 0.1) => q[1] >= 0.1 && q[0] >= 0.2 && q[2] <= o.len - 0.2 && !o.lines.some((l) => over([l.u0 - 0.1, -1, l.u1 + 0.1, l.kind === 'walk' ? deep : 99], q)) && !o.keep.some((k) => over([k[0] - m, k[1] - m, k[2] + m, k[3] + m], q)) && !P.items.some((p) => over(p.rect, q)) && !o.fixed.some((f) => near(f, q) < 0.3);
      // the sign on its post, by the walk, in a bed of its own; the edge along the street opens for the ways in
      const c = walk ? [walk.u1 + 1.25, walk.u0 - 1.25] : [o.len * 0.3, o.len * 0.7], S = Y.sign; if (R() < 0.5) c.reverse();
      let sign = null; for (let k = 0; k < 12 && !sign; k++) for (const [n, b] of c.entries()) { const u = b + (walk ? (b > walk.u0 ? 1 : -1) : n ? 1 : -1) * k * 0.4, q = [u - S.w / 2 - 0.25, 0.15, u + S.w / 2 + 0.25, 1.25]; if (!sign && deep > 2.4 && free(q)) sign = add('postsign', q, Object.assign({ face: [0, -1], w: S.w, h: S.h }, t)); }
      const kind = o.look === 'desert' || o.look === 'city' ? 'none' : odds(o.look === 'suburb' ? Y.suburb : Y.edge); if (kind !== 'none' && deep >= 3) for (const [a, b] of spans(0.3, o.len - 0.3, gaps.concat(sign ? [[sign.rect[0], sign.rect[2]]] : []))) for (const [x, y] of spans(a, b, o.fixed.filter((f) => Math.abs(f.v - Y.in) < f.r + 0.4).map((f) => [f.u - f.r - 0.35, f.u + f.r + 0.35]))) if (y - x >= Q.HEDGE.least) P.edges.push({ kind: kind === 'picket' ? 'picket fence' : 'hedge', a: [r2(x), Y.in], b: [r2(y), Y.in], h: kind === 'picket' ? 0.85 : 0.75, w: kind === 'picket' ? 0.08 : 0.55 });
      // by the door, along the wall and out on the grass
      const front = o.keep.filter((k) => k.porch).reduce((v, k) => Math.min(v, k[1]), deep), at = walk ? (walk.u0 + walk.u1) / 2 : s.door.u;
      for (const sd of [-1, 1]) { const G = Q.THINGS[t.planter], u = at + sd * ((walk ? (walk.u1 - walk.u0) / 2 : 0.6) + 0.2 + G.w / 2), q = [u - G.w / 2, front - 0.5 - G.d, u + G.w / 2, front - 0.5]; if (R() < T.pair + 0.2 && front > 2 && free(q, 0)) add(t.planter, q, Object.assign({ face: [0, -1] }, t)); }
      for (let u = o.wall.u0 + 0.5; u < o.wall.u1 - 0.4; u += 0.95) { const v = front - 0.55, q = [u - 0.38, v - 0.38, u + 0.38, v + 0.38]; if (front > 2 && free(q, 0.05) && !(s.door && Math.abs(u - s.door.u) < s.door.w / 2 + 0.7)) add('shrub', q, { hue: t.hue }); }
      if (front > 3.4 && R() < T.bench + 0.15) for (let k = 0; k < 14; k++) { const u = o.wall.u0 + 0.9 + R() * (o.wall.u1 - o.wall.u0 - 1.8), q = [u - 0.75, front - 1.9, u + 0.75, front - 1.3]; if (free(q)) { add('bench', q, Object.assign({ face: [0, -1] }, t)); break; } }
      if (T.board && walk && R() < T.board) { const sd = R() < 0.5 ? 1 : -1, u = (sd > 0 ? walk.u1 : walk.u0) + sd * 0.42, q = [u - 0.25, 1.35, u + 0.25, 1.95]; if (free(q)) add('aframe', q, Object.assign({ face: [0, -1] }, t)); }
    }

    // ---- the strip before a parking lot -------------------------------------------------------------------------------
    function lot() {
      const H = Q.HEDGE, G = Q.SIGN, t = taste(0), S = o.strip, [lo, hi] = o.room, ways = o.entries.concat(o.paths.map((p) => ({ u0: p[0], u1: p[2], foot: true })));
      const beds = []; for (const s of o.signs) { const q = [Math.max(lo + 0.1, s.u - s.w / 2 - G.bed), Math.max(0.1, s.v - 0.35 - G.bed), Math.min(hi - 0.1, s.u + s.w / 2 + G.bed), s.v + 0.35 + G.bed]; if (s.v < S) q[3] = Math.min(q[3], Math.max(S - 0.05, 0.6)); // (a hotel's stands further in, on its island)
        for (const w of ways) { if (w.u1 > q[0] && w.u0 < s.u) q[0] = w.u1 + 0.15; if (w.u0 < q[2] && w.u1 > s.u) q[2] = w.u0 - 0.15; } for (const p of o.paved) if (over(p, q) && p[1] > s.v) q[3] = Math.min(q[3], p[1] - 0.1); if (q[2] - q[0] > 1 && q[3] - q[1] > 0.7) { beds.push(q); add('signbed', q, { sign: [r2(s.u), r2(s.v), s.w], hue: t.hue }); } }
      // a hedge between the parking and the walk; low beside a way out, open where people come in and before the sign
      const v = S - Q.LOT.back - H.w / 2; if (v - H.w / 2 < 0.2) return;
      const gaps = ways.map((w) => [w.u0 - (w.foot ? 0.3 : 0.6), w.u1 + (w.foot ? 0.3 : 0.6)]).concat(beds.map((q) => [q[0] - 0.15, q[2] + 0.15]), o.fixed.filter((f) => Math.abs(f.v - v) < f.r + H.w / 2 + 0.1).map((f) => [f.u - f.r - 0.2, f.u + f.r + 0.2]));
      const before = o.paved.filter((p) => p[1] < S + 1.5).map((p) => [p[0], p[2]]);
      for (const [a, b] of spans(lo + 0.4, hi - 0.4, gaps)) {
        const cars = o.entries.flatMap((e) => [[e.u0 - H.view, e.u1 + H.view]]);
        for (const [x, y] of spans(a, b, cars)) if (y - x >= H.least && before.some((p) => p[0] < y && p[1] > x)) P.edges.push({ kind: 'hedge', a: [r2(x), r2(v)], b: [r2(y), r2(v)], h: H.h, w: H.w });
        for (const [x, y] of spans(a, b, spans(a, b, cars))) if (y - x >= 0.8) add('groundcover', [x, v - H.w / 2, y, v + H.w / 2], { h: H.low, hue: t.hue });
      }
      // along the building: a narrow bed under the front windows, a curbed one down each side where no car needs the room
      const A = Q.PLANTED[o.look], W = Q.LOT.wall, w = o.wall, solid = o.stalls.concat(o.things), clear = (q, m = 0.05) => !solid.some((k) => over([k[0] - m, k[1] - m, k[2] + m, k[3] + m], q)) && !P.items.some((i) => over(i.rect, q)) && !o.paths.some((k) => over(k, q));
      const run = (k, a, b, box, more) => { let x0 = null; const end = (x) => { if (x0 != null && x - x0 >= W.least) add(k, box(x0, x), Object.assign({ hue: t.hue }, more)); x0 = null; }; for (let x = a; x + 0.2 <= b + 0.001; x += 0.2) { const q = box(x, x + 0.2); if (clear(q) && !o.fixed.some((f) => near(f, q) < 0.15)) { if (x0 == null) x0 = x; } else end(x); } end(b); };
      if (R() < A.front) for (const [a, b] of spans(w.u0 + 0.3, w.u1 - 0.3, o.doors.map((d) => [d.u - d.w / 2 - W.door + 0.5, d.u + d.w / 2 + W.door - 0.5]))) run('wallbed', a, b, (x, y) => [x, w.v - 0.04 - W.front, y, w.v - 0.04], { along: 'u' });
      for (const sd of [-1, 1]) {
        const e = sd < 0 ? w.u0 : w.u1, room = sd < 0 ? e - lo : hi - e, cars = o.stalls.some((k) => (sd < 0 ? k[0] < e : k[2] > e) && k[3] > w.v && k[1] < w.v1), dp = Math.min(W.side, room - (cars ? Q.LOT.aisle + 5.5 : 0) - 0.7); if (o.lane === sd || dp < 0.6 || R() >= A.side) continue;
        run('sidebed', w.v + 0.4, w.v1 - 0.4, (x, y) => (sd < 0 ? [e - 0.04 - dp, x, e - 0.04, y] : [e + 0.04, x, e + 0.04 + dp, y]), { along: 'v', curb: o.paved.some((p) => over(p, [e + sd * 0.6 - 0.1, w.v + 1, e + sd * 0.6 + 0.1, w.v + 1.4])) });
      }
      // down the lot lines and along the back, in the strip the paving leaves; and the planted corners
      const hedge = (a, b, h) => P.edges.push({ kind: h > 1 ? 'tall hedge' : 'hedge', line: true, a: a.map(r2), b: b.map(r2), h, w: 0.5 }), rows = [], tall = R() < A.back;
      if (R() < A.lines[0]) rows.push(R() < 0.5 ? -1 : 1); if (rows.length && R() < A.lines[1]) rows.push(-rows[0]);
      for (const sd of rows) { const u = sd < 0 ? lo + 0.32 : hi - 0.32, gap = o.fixed.concat(o.things.map((k) => ({ u: (k[0] + k[2]) / 2, v: (k[1] + k[3]) / 2, r: Math.max(k[2] - k[0], k[3] - k[1]) / 2 }))).filter((f) => Math.abs(f.u - u) < f.r + 0.4).map((f) => [f.v - f.r - 0.25, f.v + f.r + 0.25]); for (const [x, y] of spans(Math.max(S + 0.6, 2.4), o.deep - 1.1, gap)) if (y - x >= 2 && o.inside(u, x) && o.inside(u, y) && !o.solid(u, x, y)) hedge([u, x], [u, y], H.h); }
      if (tall) { const vb = o.deep - 0.4; for (const [x, y] of spans(lo + 0.9, hi - 0.9, o.fixed.filter((f) => Math.abs(f.v - vb) < f.r + 0.5).map((f) => [f.u - f.r - 0.3, f.u + f.r + 0.3]))) if (y - x >= 2 && o.inside(x, vb) && o.inside(y, vb) && vb - 0.6 > w.v1) hedge([x, vb], [y, vb], 1.7); }
      for (const g2 of o.green) { const al = g2[2] - g2[0] >= g2[3] - g2[1], L2 = al ? g2[2] - g2[0] : g2[3] - g2[1], D2 = al ? g2[3] - g2[1] : g2[2] - g2[0]; if (D2 < 1 || L2 < 1.4) continue; const m = al ? (g2[1] + g2[3]) / 2 : (g2[0] + g2[2]) / 2; const wide = D2 > 3.2, end = al ? g2[2] : g2[3]; for (let x = (al ? g2[0] : g2[1]) + (wide ? 1 + R() * 3 : 0.9); x < end - 0.6; x += wide ? 5 + R() * 5 : Q.LOT.group) { const off = wide ? (R() - 0.5) * (D2 - 2.4) : 0; for (const [dx, dy] of [[-0.45, 0.1], [0.3, -0.15], [0.05, 0.5]]) { const c = al ? [x + dx, m + off + dy * Math.min(1, D2 - 0.8)] : [m + off + dy * Math.min(1, D2 - 0.8), x + dx], q = [c[0] - 0.35, c[1] - 0.35, c[0] + 0.35, c[1] + 0.35]; if (q[1] > 0.1 && clear(q, 0.1) && !ways.some((w2) => q[1] < S && q[0] < w2.u1 + (w2.foot ? 0.3 : H.view) && q[2] > w2.u0 - (w2.foot ? 0.3 : H.view)) && !o.fixed.some((f) => near(f, q) < 0.2) && !P.edges.some((e) => over([Math.min(e.a[0], e.b[0]) - 0.35, Math.min(e.a[1], e.b[1]) - 0.35, Math.max(e.a[0], e.b[0]) + 0.35, Math.max(e.a[1], e.b[1]) + 0.35], q)) && !o.signs.some((s) => Math.abs(s.u - c[0]) < s.w / 2 + 1 && c[1] < s.v + 1)) add('shrub', q, { hue: t.hue }); } } }
    }
  };

  L.check = (o, P) => {
    const out = [], name = (i) => ((Q.THINGS[i.k] || {}).label || i.k).toLowerCase(), I = P.items, near2 = (f, r, m) => near(f, r) < m;
    for (let i = 0; i < I.length; i++) for (let j = i + 1; j < I.length; j++) if (over(I[i].rect, I[j].rect)) out.push(`the ${name(I[i])} and the ${name(I[j])} overlap`);
    for (const i of I) if (i.rect.some((v) => !isFinite(v)) || i.rect[2] <= i.rect[0] || i.rect[3] <= i.rect[1]) out.push(`the ${name(i)} has no size`);
    if (o.mode === 'walk') for (const i of I) {
      const r = i.rect; if (wayPast(o, r[0], r[2], o.wall.v - r[1]) < Q.WALK.clear - 0.01) out.push(`the ${name(i)} leaves too little of the walk`);
      if (o.doors.some((d) => r[0] < d.u + d.w / 2 + 0.1 && r[2] > d.u - d.w / 2 - 0.1)) out.push(`the ${name(i)} stands before a door`); if (o.fixed.some((f) => near2(f, r, 0.2))) out.push(`the ${name(i)} stands against something on the walk`);
      if (r[0] < o.wall.u0 || r[2] > o.wall.u1) out.push(`the ${name(i)} is past the end of the wall`);
    }
    const ways = o.mode === 'lot' ? o.entries.concat(o.paths.map((p) => ({ u0: p[0], u1: p[2] }))) : o.mode === 'yard' ? o.lines : [];
    for (const w of ways) { for (const e of P.edges) if (!e.line && e.a[0] < w.u1 + 0.2 && e.b[0] > w.u0 - 0.2) out.push(`the ${e.kind} crosses a way in`); for (const i of I) if (i.rect[1] < (o.strip || o.wall.v) && i.rect[0] < w.u1 && i.rect[2] > w.u0) out.push(`the ${name(i)} stands in a way in`); }
    if (o.mode === 'lot') { for (const i of I) if (['wallbed', 'sidebed', 'shrub'].includes(i.k)) { if (o.stalls.some((k) => over(k, i.rect))) out.push(`the ${name(i)} stands in a stall`); if (o.things.some((k) => over(k, i.rect))) out.push(`the ${name(i)} stands against something`); if (i.k === 'wallbed' && o.doors.some((d) => i.rect[0] < d.u + d.w / 2 + 0.6 && i.rect[2] > d.u - d.w / 2 - 0.6)) out.push('the planting is before the door'); }
      for (const e of P.edges.filter((x) => !x.line)) { if (e.h > Q.HEDGE.most) out.push('the hedge is too tall'); if (e.h > Q.HEDGE.low && o.entries.some((w) => e.a[0] < w.u1 + Q.HEDGE.view - 0.05 && e.b[0] > w.u0 - Q.HEDGE.view + 0.05)) out.push('the hedge hides a car coming out'); for (const p of o.paved) if (over(p, [e.a[0], e.a[1] - e.w / 2, e.b[0], e.a[1] + e.w / 2])) out.push('the hedge stands on the paving'); } for (const i of I) if (i.k === 'signbed' || i.k === 'groundcover') for (const p of o.paved) if (over(p, i.rect, 0.05)) out.push(`the ${name(i)} lies on the paving`); for (const s of o.signs) if (P.edges.some((e) => !e.line && e.a[0] < s.u + s.w / 2 && e.b[0] > s.u - s.w / 2)) out.push('the hedge stands before the sign'); }
    if (o.mode === 'yard') for (const i of I) if (o.keep.some((k) => over(k, i.rect))) out.push(`the ${name(i)} stands in the way`);
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
