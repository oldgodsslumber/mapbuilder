/* Lays out the inside of a farm building by js/barn-rules.js: areas first, then what stands in them, then the loft. A plan
 * only: no page loads it yet (BARNS_INSIDE_PLAN.md).
 *   barnCarve.carve(o, { seed, layout, loft })
 * o: { kind: a key of Q.LAYOUTS, farm, W, D, fh (floor to eaves), roof: 'gable' | 'gambrel' | 'flat', ridge: 'x' | 'y', west, jp,
 *      doors: [{ wall, x, w, h, big }], windows: [{ wall, x, w, h, z }]   as drawn outside: Q.outside, or view3d openingsOf
 *      lean: [{ side: 'left' | 'right', w, y0, y1 }] }                    closed lean-to sheds along it
 * Returns { kind, farm, layout, W, D, areas: [{ kind, label, rect }], fits: [{ k, rect, face, flat }], places: [{ what, rect,
 *   animal }], walls: [{ a, b, how, gate }], stair, loft: null | { z, name, floors, well, rails, fits, areas, stair, chutes, stage },
 *   left, patch, bare, problems: [] }, all in the building's own frame (js/barn-rules.js).
 * The same seed gives the same plan. Seeded rolls only.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.barnRules, L = (MB.barnCarve = {}), TH = Q.THINGS;
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R4 = (r) => r.map(r2), wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1];
  const over = (a, b, e = 0.02) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
  const SIDES = { front: { len: wide, face: [0, 1], at: (r, u0, u1, d) => [r[0] + u0, r[1], r[0] + u1, r[1] + d] }, back: { len: wide, face: [0, -1], at: (r, u0, u1, d) => [r[0] + u0, r[3] - d, r[0] + u1, r[3]] }, left: { len: deep, face: [1, 0], at: (r, u0, u1, d) => [r[0], r[1] + u0, r[0] + d, r[1] + u1] }, right: { len: deep, face: [-1, 0], at: (r, u0, u1, d) => [r[2] - d, r[1] + u0, r[2], r[1] + u1] } };
  const kinds = Object.keys(SIDES), clear = (d) => (d.big ? d.w - 0.4 : d.w); // (sliding leaves lap their opening by 0.2 each side)

  L.carve = (o, opt = {}) => {
    const rnd = rng((opt.seed | 0) * 7919 + 211), list = Q.LAYOUTS[o.kind === 'shed' && o.jp ? 'shedjp' : o.kind]; if (!list) return null;
    const layout = opt.layout != null ? opt.layout : Math.floor(rnd() * list.length), loft = opt.loft != null ? opt.loft : Math.floor(rnd() * 4); let best = null;
    for (let i = 0; i < 24; i++) { const p = one(o, layout, loft, rng(((opt.seed | 0) * 7919 + 211) ^ (i * 104729 + 17)), i); p.score = p.problems.length * 100 + p.gone * 3 + p.left * 60 + p.patch * 2 + p.bare; if (!best || p.score < best.score - 1e-9) best = p; if (!p.problems.length && (!p.gone || i > 6)) break; }
    delete best.score; delete best.gone; best.layout = list[layout]; return best;
  };

  function one(o, layout, loftNo, rnd, turn) {
    const { W, D } = o, B = [0, 0, W, D], c = { o, W, D, rnd, turn, areas: [], fits: [], places: [], walls: [], stalls: [], keep: [], left0: [], loft: null, stair: null, problems: [], wins: Q.usable(o) };
    for (const d of o.doors) { const m = d.big ? 0 : 0.2, s = SIDES[d.wall]; c.keep.push(s.at(B, d.x - clear(d) / 2 - m, d.x + clear(d) / 2 + m, d.big ? 1 : 1.3)); }
    const leaf = Q.leaf(o); if (leaf) c.keep.push([leaf.x - leaf.w / 2, 0, leaf.x + leaf.w / 2, 0.9]);
    if (o.kind === 'barn') barn(c, layout, loftNo); else if (o.kind === 'dairybarn') dairy(c, layout, loftNo); else if (o.kind === 'haybarn' || o.kind === 'rangehay') hayBarn(c, layout); else if (o.kind === 'shed') shed(c, layout); else hall(c, layout);
    // (a thing nobody gets to and the room can do without is taken out again)
    const said = c.problems.slice(); let gone = 0; c.shut = [1];
    c.places = c.places.filter((p) => !p.animal || !c.fits.some((f) => !f.flat && over(f.rect, p.rect, 0.05))); for (let i = 0; i < 4 && c.shut; i++) { c.problems = said.slice(); check(c); if (!c.shut.length) break; gone += c.fits.length; c.fits = c.fits.filter((f) => !c.shut.includes(f)); gone -= c.fits.length; if (c.refill) c.refill(); }
    // a wall still bare: something that hangs on it
    for (let i = 0; i < 6 && c.bare > Q.BARE; i++) { const { side, v } = c.bareAt; let ok = false; for (const k of ['fork', 'broom', 'chains', 'pail', 'twine']) { const q = TH[k], r = SIDES[side].at([0, 0, o.W, o.D], v - q.w[0] / 2, v + q.w[0] / 2, q.d); if (free(c, r) && !dark(c, r, q)) { const n = c.fits.length; put(c, k, r, SIDES[side].face); c.problems = said.slice(); check(c); if (c.shut.length) { c.fits.length = n; continue; } ok = true; break; } } if (!ok) { c.problems = said.slice(); check(c); break; } }
    const { areas, fits, places, walls, stair, loft, problems } = c;
    for (const a of areas) a.rect = R4(a.rect); for (const f of fits.concat(places)) f.rect = R4(f.rect); for (const w of walls) { w.a = w.a.map(r2); w.b = w.b.map(r2); }
    return { kind: o.kind, farm: o.farm, W, D, areas, fits, places, walls, ...(c.stalls.length ? { stalls: c.stalls } : {}), stair, loft, left: r2(c.left), patch: r2(c.patch), bare: r2(c.bare), gone, problems };
  }

  // ---- things along the walls of a room ------------------------------------------------------------------------------------------
  const between = (c, a) => a[0] + c.rnd() * (a[1] - a[0]);
  const free = (c, r, pad = 0) => r[0] > -0.01 + (c.x0 || 0) && r[1] > -0.01 && r[2] < (c.x1 || c.W) + 0.01 && r[3] < c.D + 0.01 && !c.keep.some((k) => over(k, r)) && !c.fits.some((f) => !f.flat && over(grow(f.rect, pad), r)) && !c.places.some((p) => over(grow(p.rect, p.animal ? 0 : Math.max(pad, 0.7)), r)) && !c.walls.some((w) => over([Math.min(w.a[0], w.b[0]) - 0.03, Math.min(w.a[1], w.b[1]) - 0.03, Math.max(w.a[0], w.b[0]) + 0.03, Math.max(w.a[1], w.b[1]) + 0.03], r, 0.05));
  // (a window over it: nothing taller than its sill stands there)
  const lit = (c, side, r, room) => { const e = 0.06, on = side === 'front' ? Math.abs(room[1]) < e : side === 'back' ? Math.abs(room[3] - c.D) < e : side === 'left' ? Math.abs(room[0]) < e : Math.abs(room[2] - c.W) < e; return on ? c.wins.filter((w) => w.wall === side && (side === 'front' || side === 'back' ? r[0] < w.x + w.w / 2 && r[2] > w.x - w.w / 2 : r[1] < w.x + w.w / 2 && r[3] > w.x - w.w / 2)) : []; };
  const dark = (c, r, q) => !q.up && !q.open && c.wins.some((w) => { if (q.h <= w.z + 0.05) return false; const s = SIDES[w.wall].at([0, 0, c.W, c.D], w.x - w.w / 2, w.x + w.w / 2, 0.3), x = Math.min(r[2], s[2]) - Math.max(r[0], s[0]), y = Math.min(r[3], s[3]) - Math.max(r[1], s[1]); return x > 0 && y > 0 && (w.wall === 'front' || w.wall === 'back' ? x : y) > w.w * 0.3; }); // (it would shut out a window's light)
  // the things a room cannot do without, first: any wall that takes them
  function must(c, room, sides, list, o = {}) {
    const did = {}, back = c.rnd() < 0.5; for (const k of list) { const q = TH[k]; let ok = false; for (const w of [between(c, q.w), q.w[0]]) { for (const side of sides) { const s = SIDES[side], len = s.len(room) - w - 0.04, n = Math.floor(len / 0.1); if (len < 0) continue; for (let i = 0; i <= n && !ok; i++) { const u = 0.04 + (back ? n - i : i) * 0.1, r = s.at(room, u, u + w, q.d); if (free(c, r) && !dark(c, r, q) && (!o.ok || o.ok(r))) { put(c, k, r, s.face, { need: true }); ok = true; } } if (ok) break; } if (ok) break; } if (ok) did[k] = 1; else c.problems.push((o.name ? o.name + ': ' : '') + 'no ' + q.label.toLowerCase()); } return did;
  }
  // floor still open: a block of one thing in the middle of it, as many as leave a way round
  function filler(c, rects, more, pad = 0.75) {
    const skip = []; for (let i = 0; i < 40; i++) {
      const h = hole(c, rects, skip); if (h.s < 2.1) break; let ok = false;
      for (let t = 0; t < more.length && !ok; t++) { const k = more[(i + t) % more.length], q = TH[k], w = q.w[0] + 0.02, d = q.d + 0.02, lone = /^(washtable|implement|hoist|lowtable|gifts|produce|benchmid|tree)$/.test(k);
        for (const [nx, ny] of lone ? [[1, 1]] : c.o.kind === 'milkhouse' ? [[1, 2], [2, 1], [1, 1]] : [[3, 3], [4, 2], [3, 2], [2, 3], [2, 2], [3, 1], [1, 3], [2, 1], [1, 2], [1, 1]]) { for (const [dx, dy] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const r = [h.x - (nx * w) / 2 + dx, h.y - (ny * d) / 2 + dy, h.x + (nx * w) / 2 + dx, h.y + (ny * d) / 2 + dy]; if (nx * w > 3.8 || ny * d > 3 || !rects.some((z) => r[0] > z[0] && r[1] > z[1] && r[2] < z[2] && r[3] < z[3]) || dark(c, r, q) || !free(c, r, pad)) continue; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) put(c, k, [r[0] + a * w, r[1] + b * d, r[0] + a * w + w - 0.02, r[1] + b * d + d - 0.02], [0, -1], { stack: true }); ok = true; break; } if (ok) break; } }
      if (!ok) skip.push([h.x - 0.3, h.y - 0.3, h.x + 0.3, h.y + 0.3]);
    }
  }
  const put = (c, k, rect, face, more) => { const f = Object.assign({ k, rect, face }, more); c.fits.push(f); return f; };
  function along(c, room, sides, list, o = {}) {
    const did = Object.assign({}, o.did); let i = 0; const got = (k) => did[k] || 0, most = (k) => (o.most && o.most[k]) || ((c.o.kind === 'milkhouse' && /^(hosew|cans)$/.test(k)) || /^(broom|sinkw|desk|workdesk|files|maps|fridge|counter|desk2?|wc|hand|panel|scale|fridge|stove|hoist|heater|press|ricedryer|husker|ricesort|steamer|teadryer|leafbox|bulktank|chiller|vacuum|cocoa|bake|medkit|washer|compressor|drill|grinder|floorjack|cooler|teasort|ricefridge|saw|toolchest|toolwall|battery|maps|waterc|tree|auger|sprayers|scaletable|vats|units|settee)$/.test(k) ? list.filter((q) => q === k).length : 99);
    for (const side of sides) {
      const s = SIDES[side], len = s.len(room); let u = 0.04, skip = 0;
      while (u < len - 0.3) {
        let done = false;
        for (let t = 0; t < list.length && !done; t++) {
          const k = list[(i + t) % list.length], q = TH[k]; if (got(k) >= most(k)) continue;
          const tall = (r) => dark(c, r, q);
          for (const w0 of [between(c, q.w), q.w[0]]) { const w = Math.min(w0, len - u - 0.02); if (w < q.w[0] - 0.01) break; const r = s.at(room, u, u + w, q.d); if (!free(c, r) || tall(r) || (o.ok && !o.ok(r))) continue; put(c, k, r, s.face); did[k] = got(k) + 1; i = (i + t + 1) % list.length; u += w + 0.06; done = true; break; }
        }
        if (!done) { u += 0.15; skip++; if (skip > 400) break; }
      }
    }
    return did;
  }
  // rows of one thing over a rect: a stack, a crop of bins. gap: ways left between the rows
  function rows(c, r, k, o = {}) {
    const q = TH[k], W = wide(r), H = deep(r), turned = o.turn, w = turned ? q.d : (q.w[0] + q.w[1]) / 2, d = turned ? (q.w[0] + q.w[1]) / 2 : q.d, gx = o.gx || 0, gy = o.gy || 0; let n = 0;
    const fit = (len, size, gap, lo, hi) => { let m = Math.max(1, Math.round((len + gap) / (size + gap))); while (m > 1 && (len - (m - 1) * gap) / m < lo) m--; return [m, Math.min(hi, (len - (m - 1) * gap) / m)]; };
    const wr = turned ? [q.d * 0.85, q.d * 1.2] : [q.w[0], q.w[1] * 1.15], dr = turned ? [q.w[0], q.w[1] * 1.15] : [q.d * 0.85, q.d * 1.2], [nx, sx] = fit(W, w, gx, wr[0], wr[1]), [ny, sy] = fit(H, d, gy, dr[0], dr[1]); if (sx < wr[0] * 0.9 || sy < dr[0] * 0.9) return 0;
    const ox = (W - nx * sx - (nx - 1) * gx) / 2, oy = (H - ny * sy - (ny - 1) * gy) / 2;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (o.most && n >= o.most) return n; const a = [r[0] + ox + i * (sx + gx), r[1] + oy + j * (sy + gy)], b = [a[0], a[1], a[0] + sx - 0.02, a[1] + sy - 0.02]; if (!free(c, b, o.pad || 0)) continue; put(c, k, b, o.face || [0, -1], { stack: true }); n++; }
    return n;
  }
  const wall = (c, a, b, how, gate) => c.walls.push(Object.assign({ a, b, how }, gate ? { gate } : {}));
  const area = (c, kind, rect, label) => { const a = { kind, label: label != null ? label : (Q.AREAS[kind] || {}).label || kind, rect }; c.areas.push(a); return a; };

  // ---- a row of areas down one side of an aisle. S: { side, x: the wall's x, dep: how deep } ----------------------------------------------
  // (d0, d1: how far from the wall)
  const strip = (S, y0, y1, d0, d1) => (S.side === 'left' ? [S.x + d0, y0, S.x + d1, y1] : [S.x - d1, y0, S.x - d0, y1]), inner = (S) => (S.side === 'left' ? 'right' : 'left'), out = (S) => (S.side === 'left' ? [1, 0] : [-1, 0]);
  function shares(items, len) { // the lengths of a row's areas: what each wants, drawn out or in to fill it
    const lo = items.map((k) => Q.AREAS[k] && Q.AREAS[k].long ? Q.AREAS[k].long : k === 'stair' ? [Q.LOFT.stair, Q.LOFT.stair, Q.LOFT.stair] : k === 'pass' ? [1.3, 1.3, 1.4] : [2, 3, 4]), sum = (i) => lo.reduce((a, q) => a + q[i], 0); if (sum(0) > len + 0.01) return null;
    const w = sum(1), k = w > len ? 0 : 2, f = w === len ? 0 : Math.abs(len - w) / Math.max(0.01, Math.abs(sum(k) - w)); const l = lo.map((q) => q[1] + (q[k] - q[1]) * Math.min(1, f)); const rest = len - l.reduce((a, q) => a + q, 0); if (rest > 0.02) { const can = items.map((q, i) => (q === 'stair' || q === 'pass' ? 0 : l[i])), t = can.reduce((a, q) => a + q, 0) || 1; can.forEach((q, i) => (l[i] += (rest * q) / t)); } return l;
  }
  function row(c, S, y0, y1, items) {
    const l = shares(items, y1 - y0); if (!l) { c.problems.push('a row too short for its rooms'); return; } let y = y0;
    items.forEach((k, i) => { fill(c, S, k, y, y + l[i], i, items); y += l[i]; });
  }
  function fill(c, S, k, a, b, i, items) {
    const r = strip(S, a, b, 0, S.dep), xi = S.side === 'left' ? r[2] : r[0], q = Q.AREAS[k], ends = (how) => { for (const y of [a, b]) if (y > 0.05 && y < c.D - 0.05) wall(c, [r[0], y], [r[2], y], how); };
    if (k === 'pass') { area(c, 'walk', r, 'Way to the lean-to'); c.keep.push(r); ends('rail'); return; }
    if (k === 'stair') { area(c, 'stair', r); const run = S.dep - 0.9; c.stair = { rect: R4(strip(S, a + 0.05, b - 0.05, 0.9, S.dep)), landing: R4(strip(S, a, b, 0, 0.9)), side: S.side, y: [r2(a), r2(b)], run: r2(run) }; put(c, 'stair', strip(S, a + 0.05, b - 0.05, 0, S.dep), out(S), { stair: true }); return; }
    const A = area(c, k, r);
    if (q.pen || q.walled) {
      const w = q.walled ? 0.95 : 1.2, near = c.rnd() < 0.5, m = q.walled ? 0.35 : 0.12, g0 = near ? a + m : b - m - w, how = q.walled ? 'board' : q.pen; ends(how); wall(c, [xi, a], [xi, b], how, [g0, g0 + w]); A.gate = [r2(xi), r2(g0), r2(xi), r2(g0 + w)];
      const inr = strip(S, g0 - 0.05, g0 + w + 0.05, S.dep - 0.95, S.dep), n0 = c.keep.length; c.keep.push(inr);
      const before = c.fits.length, inside = [r[0] + (S.side === 'left' && r[0] < 0.05 ? 0 : 0.05), a + (a < 0.05 ? 0 : 0.05), r[2] - 0.05, b - (b > c.D - 0.05 ? 0 : 0.05)];
      if (q.walled) { const od = [near ? 'back' : 'front', S.side, near ? 'front' : 'back', inner(S)]; along(c, inside, od, q.walls, { did: must(c, inside, od, q.first, { name: q.label }) }); void before; if (wide(inside) > 3.6 && deep(inside) > 3.6) rows(c, grow(inside, -1.45), k === 'tack' ? 'trunk' : 'feedsacks', { most: 1, pad: 0.7 }); }
      else { const far = near ? 'back' : 'front', corner = SIDES[S.side]; for (const f of q.first) { const t = TH[f], len = b - a, wf = Math.min(between(c, t.w), len - 0.3); let u = near ? len - wf - 0.08 : 0.08; for (let j = 0; j < 12; j++) { const rr = corner.at(inside, clamp(u, 0, deep(inside) - wf), clamp(u, 0, deep(inside) - wf) + wf, t.d); if (free(c, rr) && !dark(c, rr, t)) { put(c, f, rr, corner.face); break; } u += near ? -0.3 : 0.3; } } void far; }
      const pl = q.place; if (pl === 'horse' || pl === 'cow') { const m2 = [(r[0] + r[2]) / 2 + out(S)[0] * 0.2, (a + b) / 2]; c.places.push({ what: pl, animal: true, rect: [m2[0] - 0.4, m2[1] - 1.15, m2[0] + 0.4, m2[1] + 1.15] }); } else if (pl) { const n = Math.max(2, Math.round((b - a) / 1.5)); for (let j = 0; j < n; j++) { const y = a + 0.35 + ((b - a - 0.7) * (j + 0.5)) / n, x = (r[0] + r[2]) / 2 + (j % 2 ? 0.35 : -0.35); c.places.push({ what: pl, animal: true, rect: [x - 0.5, y - 0.25, x + 0.5, y + 0.25] }); } }
      c.keep.length = n0; return;
    }
    if (q.row) { const n = Math.max(2, Math.floor((b - a) / q.row)), w = (b - a) / n; ends('stall'); for (let j = 0; j < n; j++) { const y = a + w * j; if (j) wall(c, [S.side === 'left' ? r[0] : r[2], y], [S.side === 'left' ? r[0] + Math.min(2.6, S.dep - 0.3) : r[2] - Math.min(2.6, S.dep - 0.3), y], 'stall'); put(c, 'trough', strip(S, y + 0.1, y + w - 0.1, 0, 0.45), out(S)); c.places.push({ what: 'horse', animal: true, rect: strip(S, y + w / 2 - 0.4, y + w / 2 + 0.4, 0.5, Math.min(2.8, S.dep - 0.1)) }); } return; }
    if (q.stack) { // (a way in at one end, its things on that end's boards; the stack fills the rest)
      ends('board'); const sw = TH[q.first[0]].d > 0.56 ? 1.65 : b - a > 3.6 ? 1.45 : 1.35, low = i > 0 ? c.rnd() < 0.5 : false, al = low ? [a, a + sw] : [b - sw, b], st = low ? [a + sw, b] : [a, b - sw]; const e = low ? 'front' : 'back', w0 = strip(S, al[0] + (al[0] < 0.05 ? 0 : 0.04), al[1] - (al[1] > c.D - 0.05 ? 0 : 0.04), 0, S.dep);
      along(c, w0, [e], [...q.first, 'fork', 'twine', 'ladders', 'netting'].filter((v, j, l) => l.indexOf(v) === j && TH[v].d <= 0.56), { most: { fork: 1, twine: 1, ladders: 1, baskets: 2, scale: 1, chains: 1, netting: 1 }, did: must(c, w0, [e, S.side], q.first, { name: q.label }) });
      rows(c, strip(S, st[0] + 0.03, st[1] - 0.03, 0.02, S.dep - 0.1), q.stack, { face: out(S), turn: TH[q.stack].d < 1.15 && q.stack !== 'bins' }); return; }
    // an open bay
    ends('board'); if (q.place) { const M = q.place === 'horse' ? [0.8, 2.3] : Q.MACHINE[q.place], x = (r[0] + r[2]) / 2 + out(S)[0] * (q.place === 'horse' ? 0.2 : 0.15), y = (a + b) / 2, h = Math.min(M[1], b - a - 1.6) / 2, X = q.place === 'horse' ? x : S.side === 'left' ? r[2] - M[0] / 2 - 0.05 : r[0] + M[0] / 2 + 0.05; c.places.push({ what: q.place, animal: q.place === 'horse', rect: [X - M[0] / 2, y - h, X + M[0] / 2, y + h] }); }
    const box = [r[0], a + (a < 0.05 ? 0 : 0.04), r[2], b - (b > c.D - 0.05 ? 0 : 0.04)], sd = q.place === 'wagon' ? [S.side] : [S.side, 'front', 'back'], ok = { ok: q.place === 'wagon' ? (z) => wide(z) < 0.6 : (z) => (S.side === 'left' ? z[2] < xi - 0.15 : z[0] > xi + 0.15) }; along(c, box, sd, (q.walls || ['pail', 'broom', 'shelf']).filter((v) => !q.first.includes(v)), { ok: ok.ok, did: must(c, box, sd, q.first, { ok: ok.ok, name: q.label }) });
    if (!q.place || q.place === 'wagon') filler(c, [r], ['crates', 'pallets', 'baskets', 'drums']);
  }

  // ---- a barn: a drive floor from end to end, rows on both sides; in a narrow one a row on one side ----------------------------------------
  function barn(c, layout, loftNo) {
    const { o, W, D, rnd } = c, F = Q.BARNS[o.farm] || Q.BARNS.hay, one = W < 9.8, asl = one ? 0 : W - 2 * Q.SIDE > Q.AISLE[1] ? W - 2 * Q.SIDE : clamp(W - 2 * 4.4, Q.AISLE[0], Q.AISLE[1]), dep = one ? 3.4 : (W - asl) / 2;
    const flip = rnd() < 0.5, S = [{ side: 'left', x: 0, dep }, { side: 'right', x: W, dep }]; if (flip) S.reverse(); if (one) { S.pop(); const ln = (o.lean || [])[0]; if (ln && S[0].side === ln.side) S[0] = S[0].side === 'left' ? { side: 'right', x: W, dep } : { side: 'left', x: 0, dep }; }
    const y0 = one ? 2.1 : 0, y1 = one ? D - 2.1 : D, len = y1 - y0, n = S.length, wants = F.rooms.filter((k) => !(k === 'wagon' && dep < 3)), rows0 = S.map(() => []), stock = (q) => F.stock[q % F.stock.length];
    const min = (l) => l.reduce((a, k) => a + (k === 'stair' ? Q.LOFT.stair : k === 'pass' ? 1.3 : Q.AREAS[k].long[1]), 0), lean = (side) => (o.lean || []).some((v) => v.side === side);
    S.forEach((s, i) => { if (lean(s.side)) rows0[i].push('pass'); }); rows0[layout === 1 ? 0 : n - 1].push('stair');
    const budget = Math.max(4, len * n * (layout === 1 ? 0.5 : 0.44)); let used = 0; for (const k of wants) { const w = Q.AREAS[k].long[1]; if (used + w > budget + 1.2) continue; let i = layout === 1 ? 0 : min(rows0[0]) <= min(rows0[n - 1]) ? 0 : n - 1; if (min(rows0[i]) + w > len) i = n - 1 - i; if (min(rows0[i]) + w > len + 0.2) continue; rows0[i].push(k); used += w; }
    const herd = Math.floor(rnd() * F.stock.length); let h = 0;
    rows0.forEach((l, i) => { const stair = l.includes('stair'), pass = l.includes('pass'), rooms = l.filter((k) => k !== 'stair' && k !== 'pass'), st = []; let room = len - min(l); while (room > 2.6) { const k = stock(herd + h++), w = Q.AREAS[k].long[1]; if (room < Q.AREAS[k].long[0]) { const s2 = F.stock.find((q) => Q.AREAS[q].long[0] <= room); if (!s2) break; st.push(s2); room -= Q.AREAS[s2].long[1]; continue; } st.push(k); room -= w; }
      st.sort((p, q) => F.stock.indexOf(p) - F.stock.indexOf(q)); const mid = Math.ceil(st.length / 2), extra = [...(pass ? ['pass'] : []), ...(stair ? ['stair'] : [])]; let out;
      if (layout === 0) out = [...rooms, ...extra, ...st]; else if (layout === 1) out = i === 0 && n > 1 ? [...rooms.slice(0, 1), ...extra, ...rooms.slice(1), ...st] : [...st.slice(0, mid), ...extra, ...rooms, ...st.slice(mid)]; else if (layout === 2) out = [...st.slice(0, mid), ...rooms, ...extra, ...st.slice(mid)]; else out = [...st, ...extra, ...rooms];
      while (out.length > 1 && !shares(out, len)) { const j = out.map((k) => k).lastIndexOf(st.length ? st.pop() : rooms.pop()); if (j < 0) break; out.splice(j, 1); } row(c, S[i], y0, y1, out); });
    area(c, 'aisle', one ? (S[0].side === 'left' ? [dep, 0, W, D] : [0, 0, W - dep, D]) : [dep, 0, W - dep, D]);
    if (one) { const s = S[0], o2 = inner(s), end = strip(s, 0, y0, 0, dep), e2 = strip(s, y1, D, 0, dep); area(c, 'aisle', end, ''); area(c, 'aisle', e2, ''); if (lean(o2)) { const ln = o.lean.find((v) => v.side === o2), y = clamp(D * 0.5, ln.y0 + 1, ln.y1 - 1); c.keep.push(SIDES[o2].at([0, 0, W, D], y - 0.7, y + 0.7, 1.2)); c.leanAt = { [o2]: y }; } along(c, [0, 0, W, D], [o2], ['mats', 'chains', 'ladders', 'trunk', 'feedcart', 'fork', 'blankets', 'drums', 'twine', 'haystep'], { ok: (r) => wide(r) <= 1.2 }); along(c, end, [s.side, 'front'], ['broom', 'pail', 'twine', 'fork']); along(c, e2, [s.side, 'back'], ['fork', 'pallets', 'broom', 'haystep'], { ok: (r) => wide(r) < 2.1 }); }
    else if (asl > 5.6) { const M = Q.MACHINE.wagon, y = D * (0.38 + rnd() * 0.24); c.places.push({ what: 'wagon', rect: [W / 2 - M[0] / 2, y - M[1] / 2, W / 2 + M[0] / 2, y + M[1] / 2] }); }
    leans(c, S); loftOf(c, S, loftNo);
  }
  // the lean-to: no door outside, so a way in from the barn; a walk by the barn's wall, pens and hay at the far side
  function leans(c, S) {
    for (const v of c.o.lean || []) {
      const x = v.side === 'left' ? 0 : c.W, sg = v.side === 'left' ? -1 : 1, R = v.side === 'left' ? [-v.w, v.y0, 0, v.y1] : [c.W, v.y0, c.W + v.w, v.y1], pass = c.areas.find((a) => a.label === 'Way to the lean-to' && (v.side === 'left' ? a.rect[0] < 0.1 : a.rect[2] > c.W - 0.1)), y = pass ? (pass.rect[1] + pass.rect[3]) / 2 : c.leanAt && c.leanAt[v.side]; if (y == null) { c.problems.push('no way to the lean-to'); continue; }
      const wk = Math.max(1.25, v.w - 3.6), S2 = v.side === 'left' ? { side: 'left', x: -v.w, dep: v.w - wk } : { side: 'right', x: c.W + v.w, dep: v.w - wk }; area(c, 'walk', sg < 0 ? [-wk, v.y0, 0, v.y1] : [c.W, v.y0, c.W + wk, v.y1], 'Lean-to');
      wall(c, [x, 0], [x, c.D], 'outer', [y - 0.6, y + 0.6]); const sx0 = c.x0, sx1 = c.x1; c.x0 = Math.min(c.x0 || 0, R[0]); c.x1 = Math.max(c.x1 || c.W, R[2]); void sx0; void sx1;
      const len = v.y1 - v.y0, all = c.o.farm === 'duderanch' ? ['haybay', 'gear', 'tie', 'haybay', 'gear'] : ['haybay', 'calves', 'gear', 'calves', 'haybay'], l = []; let s = 0; for (let i = 0; s < len - 2.4 && i < 9; i++) { const k = all[(i + c.turn) % all.length]; if (s + Q.AREAS[k].long[1] > len + 1.5) continue; l.push(k); s += Q.AREAS[k].long[1]; } row(c, S2, v.y0, v.y1, l);
    }
  }

  // ---- the cows' barn -------------------------------------------------------------------------------------------------------------------------
  function dairy(c, layout, loftNo) {
    const { W, D, rnd } = c, a = clamp(W - 2 * 6.3, Q.AISLE[0], Q.AISLE[1]), dep = (W - a) / 2, S = [{ side: 'left', x: 0, dep }, { side: 'right', x: W, dep }], sv = 3.4, flip = rnd() < 0.5 ? 1 : 0;
    area(c, 'aisle', [dep, 0, W - dep, D], layout === 1 ? 'Middle walk' : 'Feed drive');
    // the front of it: feed, medicine, the stair, calves
    const F = [S[flip], S[1 - flip]], head = [['feed', 'stair'], ['vet']], y0 = [sv + Q.LOFT.stair, sv]; row(c, F[0], 0, y0[0], head[0]); row(c, F[1], 0, y0[1], ['vet']);
    // a line of tie stalls from y to y1; way: true, the cows' heads to the aisle
    const line = (s, y, y1, way) => {
      const M = 0.7, ST = 1.8, G = 0.4, rest = dep - M - ST - G, pens = rest > 2.75, walk = pens ? rest - 1.5 : rest, at = (d0, d1) => strip(s, y, y1, dep - d1, dep - d0), ye = Math.min(y1, D - 0.2), n = Math.floor((ye - y - 1) / 1.22), w = (ye - y - 1) / n;
      const mg = way ? [0, M] : [G + ST, G + ST + M], stl = way ? [M, M + ST] : [G, G + ST], gt = way ? [M + ST, M + ST + G] : [0, G], wk = [M + ST + G, M + ST + G + walk];
      area(c, 'cows', at(stl[0], stl[1]), 'Tie stalls'); area(c, 'walk', at(wk[0], wk[1]), way ? 'Walk behind' : 'Feed walk'); put(c, 'manger', strip(s, y + 1, ye, dep - mg[1], dep - mg[0]), way ? out(s) : [-out(s)[0], 0]); put(c, 'gutter', strip(s, y + 1, ye, dep - gt[1], dep - gt[0]), out(s), { flat: true }); { const q = strip(s, 0, 1, dep - stl[1], dep - stl[0]); c.stalls.push({ k: 'tie', x0: r2(q[0]), x1: r2(q[2]), head: way ? out(s)[0] : -out(s)[0], y: y + 1, w, n }); }
      for (let i = 0; i < n; i++) c.places.push({ what: 'cow', animal: true, rect: strip(s, y + 1 + w * i + 0.18, y + 1 + w * (i + 1) - 0.18, dep - stl[1] + 0.05, dep - stl[0] - 0.05) });
      for (let i = 0; i <= n; i++) wall(c, [strip(s, 0, 1, dep - stl[1], dep - stl[0])[0], y + 1 + w * i], [strip(s, 0, 1, dep - stl[1], dep - stl[0])[2], y + 1 + w * i], 'stall'), (c.walls[c.walls.length - 1].cow = true);
      if (pens && s === F[0] && layout < 2) { const p = strip(s, y, y1, 0, 1.45); area(c, 'store', p, 'Bedding and feed'); along(c, p, [s.side], ['mats', 'mats', 'feedbins', 'hay', 'feedsacks', 'cans', 'feedcart', 'fork', 'feedbins', 'boots', 'mats', 'chains'].filter((k) => TH[k])); }
      else if (pens) { const p = strip(s, y, y1, 0, 1.5), m = Math.floor((y1 - y) / 1.4); area(c, 'calves', p); for (let i = 0; i < m; i++) put(c, 'calfpen', strip(s, y + ((y1 - y) * i) / m + 0.03, y + ((y1 - y) * (i + 1)) / m - 0.03, 0, 1.45), out(s)); }
    };
    if (layout < 2) { line(F[0], y0[0], D, layout === 0); line(F[1], y0[1], D, layout === 0); }
    else if (layout === 2) {
      // the parlor in the back corner: stalls, a pit, stalls; the cows wait beside it and leave by the alley
      const s = F[0], pl = clamp((D - y0[0]) * 0.42, 6.4, 9), hold = D - y0[0] - pl, x0 = dep - 4.9, P = (d0, d1, a0, a1) => strip(s, a0, a1, dep - d1, dep - d0), yp = D - pl; void x0;
      const hp = P(0, dep, y0[0], yp); area(c, 'holding', hp, 'Waiting yard'); const e = s.side === 'left' ? hp[2] : hp[0]; wall(c, [e, y0[0]], [e, yp], 'rail', [y0[0] + 0.3, y0[0] + 1.9]); const nh = Math.max(3, Math.round((hold * dep) / 3.4)), cols = Math.max(2, Math.round(dep / 2.4)), rw = Math.ceil(nh / cols); for (let i = 0; i < nh; i++) { const u = (i % cols), v = Math.floor(i / cols), cx = hp[0] + (dep * (u + 0.5)) / cols, cy = y0[0] + 1.2 + ((hold - 2) * (v + 0.5)) / rw; c.places.push({ what: 'cow', animal: true, rect: [cx - 0.95, cy - 0.35, cx + 0.95, cy + 0.35] }); }
      put(c, 'trough', strip(s, y0[0] + 0.6, Math.min(yp - 0.3, y0[0] + 3.2), 0, 0.5), out(s));
      const w1 = 1.5, lane = clamp(dep - 3 - 2, 0, 1.3), pit = dep - 2 * w1 - lane - 0.05, r = P(0, dep, yp, D); area(c, 'parlor', r, 'Milking parlor'); wall(c, [r[0], yp], [r[2], yp], 'rail', null); c.walls[c.walls.length - 1].gateX = true; c.walls[c.walls.length - 1].gate = [Math.min(r[0], r[2]) + dep / 2 - 0.6, Math.min(r[0], r[2]) + dep / 2 + 0.6];
      if (lane > 0.8) area(c, 'walk', P(0, lane, yp, D), 'Way out'); put(c, 'parlor', P(dep - w1, dep, yp + 1, D - 1), out(s)); put(c, 'parlor', P(lane, lane + w1, yp + 1, D - 1), [-out(s)[0], 0]); area(c, 'pit', P(lane + w1 + 0.02, lane + w1 + pit, yp + 1, D - 1), 'Pit, 0.9 m down'); put(c, 'units', P(lane + w1 + pit / 2 - 0.7, lane + w1 + pit / 2 + 0.7, D - 0.42, D), [0, -1]);
      free4(F[1], y0[1], D);
    } else { line(F[0], y0[0], D, true); const s = F[1], n = Math.max(2, Math.round((D - y0[1]) / 8)), l = (D - y0[1]) / n; for (let i = 0; i < n; i++) { const a0 = y0[1] + l * i, a1 = a0 + l, r = strip(s, a0, a1, 0, dep), xi = s.side === 'left' ? r[2] : r[0]; area(c, 'straw', r, 'Straw yard'); if (i) wall(c, [r[0], a0], [r[2], a0], 'rail'); wall(c, [xi, a0], [xi, a1], 'rail', [a0 + 0.15, a0 + 1.65]); put(c, 'manger', strip(s, a0 + 1.8, a1 - 0.1, dep - 0.72, dep - 0.02), out(s)); put(c, 'creep', strip(s, (a0 + a1) / 2 - 0.7, (a0 + a1) / 2 + 0.7, dep * 0.42, dep * 0.42 + 0.9), out(s)); put(c, 'trough', strip(s, a1 - 2.2, a1 - 0.2, 0, 0.5), out(s)); for (let j = 0; j < 4; j++) { const cx = 0.65 + (j % 2) * 0, y = a0 + 0.9 + ((l - 2.6) * (j + 0.5)) / 4; void cx; c.places.push({ what: 'cow', animal: true, rect: strip(s, y - 0.35, y + 0.35, j % 2 ? 0.7 : dep - 2.9, j % 2 ? 2.4 : dep - 1.1) }); } } }
    // free stalls: at the wall, an alley, the manger along the drive; two rows of them where it is wide
    function free4(s, y, y1) { const ye = Math.min(y1, D - 0.2), n = Math.floor((ye - y - 1.2) / 1.2), w = (ye - y - 1.2) / n, two = dep > 6.4, f0 = 0.36, f1 = 2.52; area(c, 'cows', strip(s, y, y1, 0, f1), 'Free stalls'); area(c, 'walk', strip(s, y, y1, f1, dep - 0.7), 'Cow alley'); put(c, 'manger', strip(s, y + 1.2, ye, dep - 0.7, dep), out(s)); { const q = strip(s, 0, 1, f0, f1); c.stalls.push({ k: 'free', x0: r2(q[0]), x1: r2(q[2]), head: -out(s)[0], y: y + 1.2, w, n }); } for (let i = 0; i <= n; i++) wall(c, [strip(s, 0, 1, f0, f1)[0], y + 1.2 + w * i], [strip(s, 0, 1, f0, f1)[2], y + 1.2 + w * i], 'stall'), (c.walls[c.walls.length - 1].cow = true); for (let i = 0; i < n; i++) c.places.push({ what: 'cow', animal: true, rect: strip(s, y + 1.2 + w * i + 0.18, y + 1.2 + w * (i + 1) - 0.18, 0.4, 2.35) }); void two; put(c, 'trough', strip(s, y + 0.08, y + 0.58, 0.1, 1.9), [0, 1]); }
    loftOf(c, S, loftNo);
  }

  // ---- the hay barn by the road: doors in the long side, a drive floor across, a bay at each end -----------------------------------------------------
  function hayBarn(c, layout) {
    const { W, D, rnd } = c, a = clamp(W - 2 * 5.2, 4.6, 5.6), dep = (W - a) / 2, S = [{ side: 'left', x: 0, dep }, { side: 'right', x: W, dep }]; if (rnd() < 0.5) S.reverse();
    const small = D < 8.8, right = [['haybay'], dep > 3.1 ? ['wagon'] : ['gear'], ['tools'], ['calves']][layout].concat(layout === 1 && !small ? ['gear'] : layout === 1 ? [] : ['haybay']);
    row(c, S[0], 0, D, small || layout === 0 ? ['haybay', 'stair'] : [['haybay', 'haybay'], ['haybay', 'haybay'], ['haybay', 'seed'], ['haybay', 'feed']][layout].concat('stair')); row(c, S[1], 0, D, layout === 0 ? ['haybay', 'haybay'] : right);
    if (c.stair) { const s = c.stair, x = s.side === 'left' ? [dep - 0.05, dep + 1.3] : [W - dep - 1.3, W - dep + 0.05]; c.keep.push([x[0], s.y[0], x[1], s.y[1]]); } // (the foot of the stair)
    const mid = area(c, 'aisle', [dep, 0, W - dep, D]); along(c, [dep + 0.05, 0, W - dep - 0.05, D], ['back'], layout === 2 ? ['steel', 'chains', 'pallets', 'drums'] : ['pallets', 'twine', 'feedcart', 'drums', 'haystep', 'chains']); void mid;
    loftOf(c, S, layout % 2 ? 0 : 1);
  }

  // ---- the loft: over the rows, open over the drive floor ------------------------------------------------------------------------------------------------
  L.rise = (o) => (o.roof === 'flat' ? 0 : (o.ridge === 'x' ? o.D : o.W) * (Q.RISE[o.roof] || 0.36));
  L.loftFits = (o) => { const z = Q.LOFT.floor[o.kind], rise = L.rise(o); return !!z && o.fh - z >= (o.kind === 'barnshop' ? 0 : Q.LOFT.head) - 0.01 && o.fh + rise - z >= Q.LOFT.ridge; };
  function loftOf(c, S, no) {
    const { o, W, D } = c; if (!L.loftFits(o)) { c.problems.push('no height for its loft'); return; } const z = Q.LOFT.floor[o.kind], dep = S[0].dep, one = S.length < 2, st = c.stair, rise = L.rise(o), hd = Q.hayDoor(o.fh, rise, o.ridge === 'x' ? D : W, o.west); if (!st) { c.problems.push('no stair'); return; }
    let name = Q.LOFTS[no % 4]; if (one) name = 'over the back half'; if (name === 'over the back half' && st.y[0] < D * 0.4) name = one ? 'down one side' : 'round three sides';
    if (o.ridge === 'x' && /half|one side/.test(name)) name = 'two mows and a bridge';
    const floors = [], q = (side) => (side === 'left' ? [0, 0, dep, D] : [W - dep, 0, W, D]), sd = st.side, bw = clamp(D * 0.2, 1.6, 5.4);
    if (name === 'over the back half') { const y = Math.min(st.y[0] - 1.1, D * 0.5); floors.push([0, y, W, D]); } else { floors.push(one ? [q(sd)[0], 1.3, q(sd)[2], D] : q(sd)); if (name !== 'down one side') floors.push(q(inner({ side: sd }))); if (/bridge/.test(name)) { let y = o.ridge === 'x' ? D - 1.6 : clamp(D * 0.62, 6, D - 2); if (y < st.y[1] + 0.1 && y + 1.6 > st.y[0] - 0.1) y = D - st.y[1] > 1.9 ? st.y[1] + 0.15 : st.y[0] - 1.75; // (clear of the stair)
      floors.push([dep, y, W - dep, y + 1.6]); } else if (/three/.test(name)) floors.push([dep, D - bw, W - dep, D]); }
    const lo = (c.loft = { z, name, floors: floors.map(R4), fits: [], areas: [], stair: st, chutes: [], stage: null, rails: [], head: [r2(o.fh - z), r2(o.fh + rise - z)] }), back = name === 'over the back half', l = { W, D, fits: lo.fits, places: [], walls: [], keep: [], rnd: c.rnd, o, wins: [] }, sr = st.rect;
    // the way off the stair: its landing at the wall, a walk beside the opening out to the edge
    const land = [Math.min(sr[0], st.landing[0]), st.y[0], Math.max(sr[2], st.landing[2]), st.y[1]], up = D - st.y[1] > st.y[0] || st.y[0] < 1.1, by = up ? [land[0], st.y[1], land[2], st.y[1] + 1.05] : [land[0], st.y[0] - 1.05, land[2], st.y[0]]; l.keep.push(land, by); if (st.y[0] > 1.2) l.keep.push([land[0], st.y[0] - 1.05, land[2], st.y[0]]); if (D - st.y[1] > 1.2) l.keep.push([land[0], st.y[1], land[2], st.y[1] + 1.05]);
    // the stage at the hay door in the gable: over the drive floor in front, or on the back floor; at the wall of a mow where the doors are in the long side
    const zs = r2(hd.sill), wm = Math.max(hd.w / 2 + 0.35, 1.1);
    if (o.ridge === 'x') { const x = sd === 'left' ? W - 1.3 : 0; lo.stage = { rect: R4([x, D / 2 - wm, x + 1.3, D / 2 + wm]), z: zs, ladder: R4(sd === 'left' ? [x - 0.75, D / 2 - 0.3, x, D / 2 + 0.3] : [x + 1.3, D / 2 - 0.3, x + 2.05, D / 2 + 0.3]) }; l.keep.push(sd === 'left' ? [W - dep, D / 2 - 0.65, W, D / 2 + 0.65] : [0, D / 2 - 0.65, dep, D / 2 + 0.65]); }
    else if (back || /three/.test(name)) { lo.stage = { rect: R4([W / 2 - wm, D - 1.3, W / 2 + wm, D]), z: zs, ladder: R4([W / 2 - 0.3, D - 2.05, W / 2 + 0.3, D - 1.3]) }; l.keep.push(grow(lo.stage.ladder, 0.4)); }
    else { const e = sd === 'left' ? [dep - 0.9, 0, W / 2 + wm, 1.3] : [W / 2 - wm, 0, W - dep + 0.9, 1.3]; lo.stage = { rect: R4(e), z: zs, ladder: R4(sd === 'left' ? [dep - 0.75, 1.3, dep - 0.2, 2.05] : [W - dep + 0.2, 1.3, W - dep + 0.75, 2.05]) }; l.keep.push(grow(lo.stage.ladder, 0.3)); }
    // hay to the wall, a walk along the edge; hatches over the row below
    const old = Q.MOW[o.farm] || Q.MOW.hay, wk = Q.LOFT.walk, mow = (r, side) => { lo.areas.push({ kind: 'mow', label: 'Hay mow', rect: R4(r) }); const x = side === 'left' ? [r[0], r[1], r[2] - wk, r[3]] : [r[0] + wk, r[1], r[2], r[3]], n = Math.max(1, Math.round(deep(x) / 2.8)); for (let i = 0; i < n; i++) { const p = [x[0], x[1] + (deep(x) * i) / n, x[2], x[1] + (deep(x) * (i + 1)) / n], k = c.rnd() < old[1] ? old[0] : 'hay'; for (const cut of cutBy(p, l.keep)) if (wide(cut) > 0.7 && deep(cut) > 0.7) lo.fits.push({ k, rect: R4([cut[0] + 0.02, cut[1] + 0.02, cut[2] - 0.02, cut[3] - 0.02]), face: side === 'left' ? [1, 0] : [-1, 0], stack: true }); }
      const m = Math.max(1, Math.round(deep(r) / 10)); for (let i = 0; i < m; i++) { const y = r[1] + (deep(r) * (i + 0.62)) / m, h = side === 'left' ? [r[2] - 0.92, y - 0.4, r[2] - 0.12, y + 0.4] : [r[0] + 0.12, y - 0.4, r[0] + 0.92, y + 0.4]; if (!over(h, land) && !over(h, grow(lo.stage.ladder, 0.05))) lo.chutes.push(R4(h)); } };
    if (back) { const f = floors[0]; mow([f[0], f[1], one ? f[2] / 2 : dep, f[3]], 'left'); mow([one ? f[2] / 2 : W - dep, f[1], f[2], f[3]], 'right'); if (!one) lo.areas.push({ kind: 'floor', label: 'Loft floor', rect: R4([dep, f[1], W - dep, f[3]]) }); }
    else { mow(floors[0], sd); if (floors.length > 1) mow(q(inner({ side: sd })), inner({ side: sd })); if (floors[2]) lo.areas.push({ kind: /bridge/.test(name) ? 'bridge' : 'floor', label: /bridge/.test(name) ? 'Bridge' : 'Loft floor', rect: R4(floors[2]) }); }
    const mid = lo.areas.find((a) => a.kind === 'floor'); if (mid && deep(mid.rect) > 2.6) { const r = mid.rect, st2 = lo.stage.rect; for (const x of [[r[0] + 0.5, st2[0] - 0.15], [st2[2] + 0.15, r[2] - 0.5]]) if (x[1] - x[0] > 0.8) lo.fits.push({ k: 'hay', rect: R4([x[0], r[3] - 1.2, x[1], r[3]]), face: [0, -1], stack: true }); if (deep(r) > 5) { const y = (r[1] + r[3] - 1.2) / 2, h = Math.min(1.3, (deep(r) - 3.6) / 2); lo.fits.push({ k: old[0] === 'loose' ? 'roundbales' : old[0], rect: R4([W / 2 - 1.2, y - h, W / 2 + 1.2, y + h]), face: [0, -1], stack: true }); } }
    lo.rails = edges(lo.floors, land, W, D); lo.well = R4(back ? [0, 0, W, floors[0][1]] : name === 'down one side' ? (sd === 'left' ? [dep, 0, W, D] : [0, 0, W - dep, D]) : [dep, 0, W - dep, /three/.test(name) ? D - bw : D]);
    reachLoft(c, lo, by, land);
  }
  // a rect less others: strips along y
  const cutBy = (r, keep) => { let l = [r]; for (const k of keep) l = l.flatMap((q) => { if (!over(q, k)) return [q]; const o = []; if (k[1] > q[1] + 0.05) o.push([q[0], q[1], q[2], k[1]]); if (k[3] < q[3] - 0.05) o.push([q[0], k[3], q[2], q[3]]); const y0 = Math.max(q[1], k[1]), y1 = Math.min(q[3], k[3]); if (k[0] > q[0] + 0.05) o.push([q[0], y0, k[0], y1]); if (k[2] < q[2] - 0.05) o.push([k[2], y0, q[2], y1]); return o; }); return l; };
  // the open edges of a loft: where it is not at a wall, nor at another piece of it
  const edges = (F, land, W, D) => { const out = [], on = (x, y) => F.some((f) => x > f[0] && x < f[2] && y > f[1] && y < f[3]); for (const f of F) for (const [a, b, n] of [[[f[0], f[1]], [f[2], f[1]], [0, -1]], [[f[0], f[3]], [f[2], f[3]], [0, 1]], [[f[0], f[1]], [f[0], f[3]], [-1, 0]], [[f[2], f[1]], [f[2], f[3]], [1, 0]]]) { const L0 = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(L0 / 0.1); let s = null; for (let i = 0; i <= m; i++) { const t = (i + 0.5) / m, x = a[0] + (b[0] - a[0]) * t + n[0] * 0.05, y = a[1] + (b[1] - a[1]) * t + n[1] * 0.05, open = i < m && x > 0 && x < W && y > 0 && y < D && !on(x, y); if (open && s == null) s = i / m; if (!open && s != null) { out.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[0] + (b[0] - a[0]) * (i / m), a[1] + (b[1] - a[1]) * (i / m)].map(r2)); s = null; } } } return out; };

  // ---- the machine shed: a bay to each of its doors --------------------------------------------------------------------------------------------------------------
  function shed(c, layout) {
    const { o, W, D, rnd } = c, n = o.doors.filter((d) => d.wall === 'front').length, bw = W / n, fleet = Q.FLEET[o.farm] || Q.FLEET.hay, end = rnd() < 0.5 ? 0 : n - 1, special = (o.jp ? [null, 'shop', 'seedling', 'store'] : [null, 'shop', 'store', 'plows'])[layout]; let f = 0;
    for (let i = 0; i < n; i++) { const kind = special && i === end ? special : 'machine', K = Q.BAYS[kind], r = [bw * i, 0, bw * (i + 1), D], a = area(c, kind, r, K.label), cx = (r[0] + r[2]) / 2; a.bay = true;
      if (K.place) { const what = kind === 'shop' ? 'job' : fleet[f++ % fleet.length], M = Q.MACHINE[what], h = Math.min(M[1], D - 3); c.places.push({ what, rect: [cx - M[0] / 2, 0.9, cx + M[0] / 2, 0.9 + h] }); } }
    for (let i = 0; i < n; i++) { const a = c.areas[i], K = Q.BAYS[a.kind], sides = ['back', ...(i === 0 ? ['left'] : []), ...(i === n - 1 ? ['right'] : [])], r = [a.rect[0] + (i ? 0.1 : 0), 0, a.rect[2] - (i < n - 1 ? 0.1 : 0), D], list = (K.first || []).concat(K.walls), k = Math.floor(rnd() * K.walls.length); const okd = (z) => !K.stack || Math.min(wide(z), deep(z)) < 0.8, got = must(c, r, sides, K.first || [], { name: K.label }); void list; along(c, r, sides, K.walls.slice(k).concat(K.walls.slice(0, k)), { did: got, ok: okd, most: { shelf: 2, tires: 1, ladders: 1, broom: 1, chains: 1 } });
      if (K.stack) { const w = bw - 3.1, y1 = D - 2.1, cx = (r[0] + r[2]) / 2; if (K.stack === true) { rows(c, [cx - w / 2, 1.3, cx + w / 2, y1 - 0.4], o.jp ? 'ricebags' : ['seedbags', 'fertilizer', 'totes'][Math.floor(rnd() * 3)], { gx: 0.05, gy: 0.05 }); } else rows(c, [cx - w / 2, 1.2, cx + w / 2, y1], K.stack, { gx: K.stack === 'nursery' ? 0.9 : 0.15, gy: K.stack === 'nursery' ? 0.8 : 0.25 }); } }
    // between the bays, by the posts: something low
    for (let i = 1; i < n; i++) { const x = bw * i, k = o.jp ? ['canebins', 'pallets', 'tires'][Math.floor(rnd() * 3)] : ['implement', 'implement', 'pallets', 'tires'][Math.floor(rnd() * 4)], q = TH[k], w = Math.min(q.w[1], q.w[0] + 0.2), d = Math.min(q.d, bw - 3.8); if (d > 0.6) for (const y of [1.3, 1.3 + w + 0.9]) { const r = [x - d / 2, y, x + d / 2, y + w]; if (r[3] < D - 1.6 && free(c, r, 0.7)) put(c, k, r, [1, 0]); } }
    filler(c, [[0, 0, W, D]], o.jp ? ['canebins', 'pallets', 'drums'] : ['implement', 'pallets', 'drums', 'fertilizer']);
  }

  // ---- the rooms that are one floor --------------------------------------------------------------------------------------------------------------------------------------
  function hall(c, layout) {
    const { o, W, D, rnd } = c, P = Q.ROOMS[o.kind][layout], B = [0, 0, W, D]; let R = B; const door = o.doors[0], flipX = rnd() < 0.5, shop = !!P.desk;
    if (P.room) { const q = P.room, side = q.side === 'back' ? 'back' : (flipX ? { left: 'right', right: 'left' } : { left: 'left', right: 'right' })[q.side], big = Math.min(q.long, side === 'back' ? D * 0.34 : W * 0.3), r = side === 'back' ? [0, D - big, W, D] : side === 'left' ? [0, 0, big, D] : [W - big, 0, W, D];
      const w = 0.95; if (side === 'back') { const x = clamp(W * (flipX ? 0.24 : 0.76), 1, W - 1); wall(c, [0, D - big], [W, D - big], 'board', [x - w / 2, x + w / 2]); c.walls[c.walls.length - 1].gateX = true; c.keep.push([x - w / 2 - 0.05, D - big - 0.9, x + w / 2 + 0.05, D - big + 0.9]); R = [0, 0, W, D - big]; } else { const x = side === 'left' ? big : W - big, y = clamp(D * 0.62, 1, D - 1); wall(c, [x, 0], [x, D], 'board', [y - w / 2, y + w / 2]); c.keep.push([x - 0.9, y - w / 2 - 0.05, x + 0.9, y + w / 2 + 0.05]); R = side === 'left' ? [big, 0, W, D] : [0, 0, W - big, D]; }
      area(c, 'room', r, q.label); const inn = [r[0] + (r[0] > 0.1 ? 0.05 : 0), r[1] + (r[1] > 0.1 ? 0.05 : 0), r[2] - (r[2] < W - 0.1 ? 0.05 : 0), r[3]], order = side === 'back' ? ['back', 'left', 'right', 'front'] : [side, 'back', 'front', side === 'left' ? 'right' : 'left'], got = must(c, inn, order, q.first, { name: q.label }); along(c, inn, order, q.walls, { did: got }); filler(c, [inn], ['cartons', 'crates']); }
    area(c, 'floor', R, { workshop: 'Workshop', coldstore: 'Cold room', milkhouse: 'Milk room', potting: 'Potting floor', stand: 'Farm stand', barnshop: 'Shop', nurseryshop: 'Shop', office: 'Office', cane: 'Cane shed', rice: 'Rice shed', packing: 'Packing floor', teaworks: 'Tea works', oldrice: 'Rice-drying shed', grainshed: 'Machine hall' }[o.kind]);
    // a shop's loft: the stair up the middle of the floor, clear of the slopes of the roof
    let stairUp = null; if (o.kind === 'barnshop' && layout !== 3 && L.loftFits(o)) { const run = 3.6, e = Math.min(W * 0.6, W - 1.2 - run), y = R[3] < D ? Math.min(D / 2, R[3] - 1.75) : D / 2, m = (r) => (flipX ? [W - r[2], r[1], W - r[0], r[3]] : r); stairUp = { e, run, y, m }; c.stair = { rect: R4(m([e, y - 0.5, e + run, y + 0.5])), run, side: flipX ? 'right' : 'left', free: true }; put(c, 'stair', c.stair.rect.slice(), [0, 1], { stair: true }); c.keep.push(m([e + run, y - 0.6, e + run + 0.9, y + 0.6])); }
    if (P.through) c.keep.push([W / 2 - 1.6, 0, W / 2 + 1.6, D]);
    // the machines
    if (P.places) { const l = P.places.slice(); if (flipX) l.reverse(); const big = l.findIndex((q) => q[0] === 'combine'), order = big >= 0 && l.length > 2 && big !== 1 ? (l.splice(1, 0, l.splice(big, 1)[0]), l) : l, sum = order.reduce((a, q) => a + q[1], 0), gap = (wide(R) - 1.5 - sum) / (order.length + 1); let x = R[0] + 0.75 + gap; for (const [what, w, h] of order) { const len = Math.min(h, deep(R) - 3.2); c.places.push({ what, rect: [x, 1.4, x + w, 1.4 + len] }); x += w + gap; } }
    if (P.place) { const [what, w, h] = P.place, big = o.doors.find((d) => d.big), dx = P.through ? W / 2 : big ? big.x : R[0] + wide(R) * (flipX ? 0.36 : 0.64), len = Math.min(h, deep(R) - 2.2), y = P.through ? D / 2 - len / 2 : o.kind === 'workshop' ? 1 : (R[1] + R[3] - len) / 2, x = big && !P.through ? dx : dx; if (P.through) c.keep.pop(); c.places.push({ what, rect: [x - w / 2, y, x + w / 2, y + len] }); }
    // the counter, with room behind it for who serves
    if (P.desk) { const k = P.deskis || (o.kind === 'office' ? 'desk2' : 'counter'), q = TH[k], w = Math.min(q.w[1], between(c, q.w)), gap = 1.55; let r, st; const side = flipX ? 'left' : 'right'; if (P.desk === 'back') { const x = clamp((R[0] + R[2]) / 2 + (flipX ? -1 : 1) * wide(R) * 0.18, R[0] + w / 2 + 0.8, R[2] - w / 2 - 0.8); r = [x - w / 2, R[3] - gap - q.d, x + w / 2, R[3] - gap]; st = [r[0] - 0.75, R[3] - gap, r[2] + 0.75, R[3] - 0.62]; } else { const y = clamp(R[1] + 1.1, 0, R[3] - w - 0.8); r = side === 'left' ? [R[0] + gap, y, R[0] + gap + q.d, y + w] : [R[2] - gap - q.d, y, R[2] - gap, y + w]; st = side === 'left' ? [R[0] + 0.62, y - 0.75, R[0] + gap, y + w + 0.75] : [R[2] - gap, y - 0.75, R[2] - 0.62, y + w + 0.75]; } if (free(c, r)) { put(c, k, r, P.desk === 'back' ? [0, -1] : side === 'left' ? [1, 0] : [-1, 0]); c.keep.push(st); } else c.problems.push('no room for the counter'); }
    const start = P.start === 'left' || P.start === 'right' ? (flipX && !P.room ? { left: 'right', right: 'left' }[P.start] : P.start) : P.start || 'back', order = [start, ...['back', 'left', 'right', 'front'].filter((k) => k !== start)], first = P.first.filter((k) => !(P.isle && P.isle[0] === k) && k !== 'counter' && k !== 'desk2'), list = first.concat(P.walls.filter((k, i) => !first.includes(k) || P.walls.indexOf(k) !== i)), thick = o.kind === 'milkhouse' ? 0.135 : 0, /* (a tiled wall's own thickness) */ rr = [R[0] + (R[0] > 0.1 ? 0.05 : thick), R[1] + thick, R[2] - (R[2] < W - 0.1 ? 0.05 : thick), R[3] - (R[3] < D - 0.1 ? 0.05 : thick)];
    // (the one big thing in the middle first, so the walls leave a way round it)
    const one1 = P.isle && P.isle[1] === 1, isle = () => { if (!P.isle) return; const [k, most] = P.isle, q = TH[k], m = 0.55 + 0.95, z = [rr[0] + m, rr[1] + (shop ? 1.35 : 1.45), rr[2] - m, rr[3] - m]; if (!one1 && (wide(z) < q.w[0] || deep(z) < q.d * 0.85)) { const t = [(rr[0] + rr[2]) / 2, (rr[1] + rr[3]) / 2 + 0.2], r = [t[0] - q.w[0] / 2, t[1] - q.d / 2, t[0] + q.w[0] / 2, t[1] + q.d / 2]; if (free(c, r, 0.72)) put(c, k, r, [0, -1]); return; } if (one1) { const w = clamp(wide(z), q.w[0], q.w[1]), cx = (z[0] + z[2]) / 2, cy = (z[1] + z[3]) / 2; const at = []; for (let i = -14; i <= 14; i++) for (let j = -10; j <= 10; j++) at.push([i * 0.3, j * 0.3]); at.sort((p, q) => Math.hypot(...p) - Math.hypot(...q) || p[0] - q[0] || p[1] - q[1]); for (const [dx, dy] of at) { if (Math.abs(dx) > Math.max(0, wide(z) / 2 - w / 2) + 0.6 || Math.abs(dy) > Math.max(0, deep(z) / 2 - q.d / 2) + 0.6) continue; const r = [cx - w / 2 + dx, cy - q.d / 2 + dy, cx + w / 2 + dx, cy + q.d / 2 + dy]; if (free(c, r, 0.72)) { put(c, k, r, [0, -1]); return; } } return; } rows(c, z, k, { gx: P.pair ? 0.05 : 0.95, gy: 1, most, pad: 0.7 }); if (!c.fits.some((f) => f.k === k)) for (let y = R[1] + 1.2; y < R[3] - 1.2; y += 0.2) for (let x = R[0] + 1.2; x < R[2] - 1.2; x += 0.2) { const r = [x - q.w[0] / 2, y - q.d / 2, x + q.w[0] / 2, y + q.d / 2]; if (free(c, r, 0.6)) { put(c, k, r, [0, -1]); return; } } };
    if (one1) isle(); const ok = one1 ? (r) => !c.fits.some((f) => f.k === P.isle[0] && over(grow(f.rect, 0.72), r)) : null; along(c, rr, order, P.walls, { ok, did: must(c, rr, order, first, { ok }) }); void list; if (!one1) isle();
    if (P.isle && !c.fits.some((f) => f.k === P.isle[0])) c.problems.push(`no ${TH[P.isle[0]].label.toLowerCase()}`);
    // floor still open: another of what stands there, or something low
    const more = [P.isle && P.isle[0], ...{ grainshed: ['pallets', 'implement', 'seedbags'], workshop: ['hoist', 'pallets', 'drums'], cane: ['pallets', 'canebins', 'fertilizer'], rice: ['ricebags', 'pallets'], oldrice: ['ricebags', 'pallets', 'nursery'], teaworks: ['cartons', 'pallets'], packing: ['crates', 'pallets'], coldstore: ['bins', 'crates'], milkhouse: ['washtable', 'cans', 'cans'], potting: ['soilsacks', 'seedflats'], office: ['lowtable', 'gifts'], barnshop: ['gifts', 'standsrack'], nurseryshop: ['houseplants', 'soilsacks'], stand: ['crates', 'produce'] }[o.kind]].filter(Boolean);
    c.refill = () => filler(c, [R], more); c.refill();
    if (stairUp) shopLoft(c, stairUp);
  }
  function shopLoft(c, { e, y, m }) {
    const { o, W, D } = c, rise = L.rise(o), z = Q.LOFT.floor.barnshop, half = D / 2, hAt = (v) => { const f = Math.abs(v - half) / half; return o.roof === 'gambrel' ? (f > 0.58 ? (1 - f) / 0.42 * 0.68 * rise : (0.68 + (0.58 - f) / 0.58 * 0.32) * rise) : (1 - f) * rise; }; let lo = half, hi = half; while (lo > 0 && hAt(lo - 0.05) > 1.95) lo -= 0.05; while (hi < D && hAt(hi + 0.05) > 1.95) hi += 0.05;
    const hd = Q.hayDoor(o.fh, rise, D, false), F = R4(m([0, 0, e, D])), fits = [], cart = (r, k) => { if (wide(r) > 0.6 && deep(r) > 0.5) fits.push({ k, rect: R4(m(r)), face: [0, 1], stack: true }); }, l = (c.loft = { z, name: 'an attic over part of the shop', floors: [F], fits, areas: [{ kind: 'floor', label: 'Attic store, headroom', rect: R4(m([0, lo, e, hi])) }], stair: c.stair, chutes: [], stage: null, rails: [], head: [0, r2(rise)], well: R4(m([e, 0, W, D])) });
    for (const [y0, y1] of [[Math.max(0.5, lo - 1.1), lo + 0.35], [hi - 0.35, Math.min(D - 0.5, hi + 1.1)]]) { const n = Math.max(2, Math.round((e - 0.3) / 2)); for (let i = 0; i < n; i++) cart([0.15 + ((e - 0.4) * i) / n, y0, 0.1 + ((e - 0.4) * (i + 1)) / n, y1], ['cartons', 'oldthings', 'cartons', 'wreaths'][i % 4]); }
    l.hay = { side: c.stair.side, sill: r2(hd.sill), at: r2(half) }; l.rails = [F[0] < 0.1 ? [F[2], 0, F[2], y - 0.5] : [F[0], 0, F[0], y - 0.5], F[0] < 0.1 ? [F[2], y + 0.5, F[2], D] : [F[0], y + 0.5, F[0], D]].map(R4);
    const top = m([e - 1, y - 0.5, e, y + 0.5]); if (y - 0.5 < lo - 0.1 || y + 0.5 > hi + 0.1) c.problems.push('the stair comes up under the slope of the roof'); reachLoft(c, l, top, [-9, -9, -8, -8]);
  }

  // ---- what has to hold --------------------------------------------------------------------------------------------------------------------------------------------------
  let G = 0.1; const PAD = Q.WALK / 2 - 0.02;
  function grid(x0, y0, x1, y1) { const nx = Math.round((x1 - x0) / G), ny = Math.round((y1 - y0) / G), a = new Uint8Array(nx * ny); const mark = (r, v) => { const i0 = Math.max(0, Math.ceil((r[0] - x0) / G - 0.5)), i1 = Math.min(nx - 1, Math.floor((r[2] - x0) / G - 0.5)), j0 = Math.max(0, Math.ceil((r[1] - y0) / G - 0.5)), j1 = Math.min(ny - 1, Math.floor((r[3] - y0) / G - 0.5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) a[j * nx + i] = v; }; const any = (r, v) => { const i0 = Math.max(0, Math.ceil((r[0] - x0) / G - 0.5)), i1 = Math.min(nx - 1, Math.floor((r[2] - x0) / G - 0.5)), j0 = Math.max(0, Math.ceil((r[1] - y0) / G - 0.5)), j1 = Math.min(ny - 1, Math.floor((r[3] - y0) / G - 0.5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (a[j * nx + i] === v) return true; return false; }; return { a, nx, ny, x0, y0, mark, any }; }
  const flood = (g, seeds) => { const q = []; for (const r of seeds) for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { const x = g.x0 + (i + 0.5) * G, y = g.y0 + (j + 0.5) * G; if (x > r[0] && x < r[2] && y > r[1] && y < r[3] && g.a[j * g.nx + i] === 0) { g.a[j * g.nx + i] = 2; q.push(j * g.nx + i); } } while (q.length) { const p = q.pop(), i = p % g.nx; for (const n of [i > 0 ? p - 1 : -1, i < g.nx - 1 ? p + 1 : -1, p - g.nx, p + g.nx]) if (n >= 0 && n < g.a.length && g.a[n] === 0) { g.a[n] = 2; q.push(n); } } };
  // the pieces of a wall beside its gate
  const parts = (w) => { if (!w.gate) return [[w.a, w.b]]; const [p, q] = w.gate; return w.gateX ? [[w.a, [p, w.a[1]]], [[q, w.a[1]], w.b]] : [[w.a, [w.a[0], p]], [[w.a[0], q], w.b]]; };
  const segs = (c) => c.walls.flatMap(parts).map(([a, b]) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]).filter((r) => wide(r) + deep(r) > 0.05);
  const whole = (c) => [Math.min(0, c.x0 || 0), 0, Math.max(c.W, c.x1 || 0), c.D], shapes = (c) => [[0, 0, c.W, c.D], ...(c.o.lean || []).map((v) => (v.side === 'left' ? [-v.w, v.y0, 0, v.y1] : [c.W, v.y0, c.W + v.w, v.y1]))];
  const L_AISLE = new Set(['barn', 'dairybarn', 'haybarn', 'rangehay']), WAY = new Set(['aisle', 'walk', 'stair', 'holding', 'straw', 'pit']);
  // the largest open square that is no way, no place, no thing: { s, x, y }
  function hole(c, rects, skip = []) {
    const B = whole(c), g = grid(...B); g.a.fill(1); for (const r of rects) g.mark(r, 0); for (const r of skip) g.mark(r, 1); for (const f of c.fits) if (!f.flat) g.mark(f.rect, 1); for (const p of c.places) g.mark(p.animal ? p.rect : grow(p.rect, 0.6), 1); for (const s of segs(c)) g.mark(grow(s, 0.06), 1); for (const d of c.o.doors) { const m = d.w / 2, s = SIDES[d.wall]; g.mark(s.at([0, 0, c.W, c.D], d.x - m, d.x + m, 1.1), 1); } const lf = Q.leaf(c.o); if (lf) g.mark([lf.x - lf.w / 2, 0, lf.x + lf.w / 2, 1.1], 1);
    let best = { s: 0, x: 0, y: 0 }; const t = new Uint16Array(g.nx * g.ny); for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { const p = j * g.nx + i; if (g.a[p]) continue; const v = (t[p] = i && j ? 1 + Math.min(t[p - 1], t[p - g.nx], t[p - g.nx - 1]) : 1); if (v * G > best.s + 1e-9) best = { s: v * G, x: g.x0 + (i + 1 - v / 2) * G, y: g.y0 + (j + 1 - v / 2) * G }; } return best;
  }
  function check(c) {
    const { o, W, D, problems } = c, B = whole(c); c.shut = []; const g = grid(...B), sh = shapes(c); g.a.fill(1); for (const s of sh) g.mark(s, 0);
    // on foot from its doors to every area, every thing, every place
    for (const s of sh) for (const e of [[s[0], s[1], s[2], s[1]], [s[0], s[3], s[2], s[3]], [s[0], s[1], s[0], s[3]], [s[2], s[1], s[2], s[3]]]) { const near = grow(e, PAD); g.mark(near, 1); } const holes = []; for (const w of c.walls) if (w.how === 'outer') holes.push([w.a[0] - 0.5, w.gate[0] + PAD, w.a[0] + 0.5, w.gate[1] - PAD]);
    for (const r of holes) g.mark(r, 0); for (const f of c.fits) if (!f.flat && !f.stair) g.mark(grow(f.rect, PAD - 0.05), 1); for (const f of c.fits) if (f.stair) g.mark(f.rect, 1); for (const p of c.places) if (!p.animal) g.mark(grow(p.rect, PAD - 0.05), 1); for (const s of segs(c)) g.mark(grow(s, s === null ? 0 : PAD - 0.05), 1); for (const r of holes) g.mark(r, 0);
    flood(g, o.doors.map((d) => SIDES[d.wall].at([0, 0, W, D], d.x - d.w / 2 + 0.3, d.x + d.w / 2 - 0.3, 0.8)));
    for (const a of c.areas) if (!g.any(a.kind === 'stair' ? grow(a.rect, 0.5) : a.kind === 'cows' ? grow(a.rect, 0.4) : grow(a.rect, -0.02), 2) && !(a.kind !== 'floor' && c.fits.some((f) => over(f.rect, a.rect)) && g.any(grow(a.rect, 0.5), 2))) problems.push(`${a.label || a.kind} not reached`);
    for (const f of c.fits) if (!f.flat && !f.stack && !(TH[f.k] && TH[f.k].up) && !g.any(grow(f.rect, 0.55), 2)) { if (!f.need && TH[f.k]) c.shut.push(f); else { problems.push(`${(TH[f.k] || { label: 'Stair' }).label} not reached`); for (const q of c.fits) if (!q.need && TH[q.k] && !q.flat && over(grow(f.rect, 0.75), q.rect)) c.shut.push(q); } } for (const p of c.places) if (!g.any(grow(p.rect, 0.75), 2)) problems.push(`${Q.PLACES[p.what]} not reached`);
    // (a stack is reached if one of its sides is, or the one in front of it)
    const st = c.fits.filter((f) => f.stack && !f.flat), ok = new Set(st.filter((f) => g.any(grow(f.rect, 0.55), 2))); for (let i = 0; i < 6; i++) for (const f of st) if (!ok.has(f) && st.some((q) => ok.has(q) && over(grow(q.rect, 0.2), f.rect))) ok.add(f); if (ok.size < st.length) problems.push('a stack shut in');
    // nothing before a door, nothing in anything else, all of it inside
    for (const d of o.doors) { const r = SIDES[d.wall].at([0, 0, W, D], d.x - clear(d) / 2, d.x + clear(d) / 2, d.big ? 0.8 : 1); const lf = Q.leaf(o); if (c.fits.some((f) => !f.flat && (over(f.rect, r) || (lf && over(f.rect, [lf.x - lf.w / 2, 0, lf.x + lf.w / 2, 0.8])))) || c.walls.some((w) => over(grow([Math.min(w.a[0], w.b[0]), Math.min(w.a[1], w.b[1]), Math.max(w.a[0], w.b[0]), Math.max(w.a[1], w.b[1])], 0.01), r))) problems.push('something before a door'); }
    for (const [i, f] of c.fits.entries()) { if (!sh.some((s) => f.rect[0] > s[0] - 0.03 && f.rect[1] > s[1] - 0.03 && f.rect[2] < s[2] + 0.03 && f.rect[3] < s[3] + 0.03)) problems.push(`${f.k} outside`); if (!f.flat) for (let j = i + 1; j < c.fits.length; j++) if (!c.fits[j].flat && over(f.rect, c.fits[j].rect, 0.03)) problems.push(`${f.k} in ${c.fits[j].k}`); }
    for (const p of c.places) if (c.fits.some((f) => !f.flat && over(f.rect, p.rect, 0.05))) problems.push(`something in the place of ${Q.PLACES[p.what].toLowerCase()}`);
    // windows: nothing taller than the sill close before one, but a stair, a stack in a bay or a stall's rack
    for (const f of c.fits) if (!f.flat && !f.stair && !f.stack && TH[f.k] && dark(c, f.rect, TH[f.k])) problems.push(`${TH[f.k].label} before a window`);
    // unused floor: nothing within reach of anything that is there, and no way
    const u = grid(...B); u.a.fill(1); for (const s of sh) u.mark(s, 0); let all = 0; for (const v of u.a) if (!v) all++; const used = 1; for (const a of c.areas) if (WAY.has(a.kind)) u.mark(a.rect, used); for (const f of c.fits) u.mark(grow(f.rect, 0.95), used); for (const p of c.places) { u.mark(grow(p.rect, p.animal ? 1.3 : 1), used); if (!p.animal && !L_AISLE.has(o.kind)) u.mark([p.rect[0], 0, p.rect[2], p.rect[1]], used); } /* (and its way out) */ for (const d of o.doors) u.mark(SIDES[d.wall].at([0, 0, W, D], d.x - d.w / 2, d.x + d.w / 2, 1.5), used); { const lf = Q.leaf(o); if (lf) u.mark([lf.x - lf.w / 2, 0, lf.x + lf.w / 2, 1.6], used); } for (const w of c.walls) if (w.gate) u.mark(grow(w.gateX ? [w.gate[0], w.a[1], w.gate[1], w.a[1]] : [w.a[0], w.gate[0], w.a[0], w.gate[1]], 0.9), used); let no = 0; for (const v of u.a) if (!v) no++; c.left = no / all; if (c.left > Q.LEFT) problems.push(`${Math.round(c.left * 100)}% of the floor unused`);
    const pens = c.areas.filter((a) => !WAY.has(a.kind) && !(Q.AREAS[a.kind] && Q.AREAS[a.kind].pen) && a.kind !== 'cows').map((a) => a.rect); c.patch = pens.length ? hole(c, pens).s : 0; if (c.patch > Q.PATCH) problems.push(`an open patch of ${r2(c.patch)} m`);
    // bare wall
    c.bare = 0; for (const s of kinds) { const len = SIDES[s].len([0, 0, W, D]); let run = 0; for (let v = 0.05; v < len; v += 0.1) { const r = SIDES[s].at([0, 0, W, D], v - 0.02, v + 0.02, 1.1), at = (t) => t.wall === s && Math.abs(v - t.x) < t.w / 2 + 0.3; const has = o.doors.some(at) || (s === 'front' && Q.leaf(o) && Math.abs(v - Q.leaf(o).x) < Q.leaf(o).w / 2 + 0.3) || c.wins.some(at) || c.fits.some((f) => over(f.rect, r, 0)) || c.places.some((p) => over(grow(p.rect, p.animal ? 0.9 : 0.3), r, 0)) || c.areas.some((a) => (a.label === 'Way to the lean-to' || a.kind === 'stair') && over(a.rect, r, 0)) || (c.leanAt && c.leanAt[s] != null && Math.abs(v - c.leanAt[s]) < 0.9); run = has ? 0 : run + 0.1; if (run > c.bare) { c.bare = run; c.bareAt = { side: s, v: v - run / 2 }; } } } if (c.bare > Q.BARE) problems.push(`${r2(c.bare)} m of bare wall`);
    // the loft clears the doors and does not cut a window in two
    if (c.loft && c.loft.z) { const low = c.loft.z - Q.LOFT.deck; for (const d of o.doors) if (d.h > low) { const r = SIDES[d.wall].at([0, 0, W, D], d.x - d.w / 2 + (d.big ? 0.2 : 0), d.x + d.w / 2 - (d.big ? 0.2 : 0), 0.6); if (c.loft.floors.some((f) => over(f, r))) problems.push('the loft is lower than a door'); } for (const w of c.wins) if (w.z + w.h > low + 0.01 && w.z < c.loft.z && c.loft.floors.some((f) => over(f, SIDES[w.wall].at([0, 0, W, D], w.x - w.w / 2, w.x + w.w / 2, 0.3)))) problems.push('the loft cuts a window'); }
    c.problems = [...new Set(problems)];
  }
  function reachLoft(c, lo, start, land) {
    const g = grid(0, 0, c.W, c.D); g.a.fill(1); for (const f of lo.floors) g.mark(f, 0); for (const e of lo.rails) g.mark(grow([Math.min(e[0], e[2]), Math.min(e[1], e[3]), Math.max(e[0], e[2]), Math.max(e[1], e[3])], PAD - 0.05), 1); for (const f of lo.fits) g.mark(grow(f.rect, PAD - 0.05), 1); if (lo.stair && lo.stair.landing) g.mark(lo.stair.rect, 1); if (lo.stage) g.mark(lo.stage.ladder, 1); flood(g, [start]);
    for (const a of lo.areas) if (!g.any(a.rect, 2)) c.problems.push(`loft: ${a.label.toLowerCase()} not reached`); for (const f of lo.fits) if (!g.any(grow(f.rect, 0.6), 2) && !lo.fits.some((q) => q !== f && over(grow(q.rect, 0.1), f.rect) && g.any(grow(q.rect, 0.6), 2))) c.problems.push('loft: something shut in'); if (lo.stage && !g.any(grow(lo.stage.ladder, 0.6), 2)) c.problems.push('loft: no way to the hay door'); void land;
  }
})(typeof window !== 'undefined' ? window : globalThis);
