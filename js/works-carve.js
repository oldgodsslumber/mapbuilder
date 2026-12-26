/* Lays out the lot of a works as areas (the rules: js/works-rules.js): the building on it, a gate, the court
 * before the big doors, the drive down the side, the yard behind with what stands round it.
 *   worksCarve.carve({ W, D, w, d, doors: [{ a, b }], door, back, def }, { seed, near: [sigs] })
 * W x D the lot, the street at the bottom (y 0); w x d the building, outside; doors: the big doors from its left
 * end; door: the front door's middle; back: the back door's, or null. Returns { building, turn, drives: [rect],
 * gate, areas: [{ kind, rect, face, spaces: [rect] }], walks, sig, problems: [] } or null.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.worksRules, L = (MB.worksCarve = {});
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, over = (a, b, e = 0.02) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, area = (r) => (r[2] - r[0]) * (r[3] - r[1]);
  const mixed = (l, rnd) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  L.carve = (o, opt = {}) => {
    const rnd = rng((opt.seed | 0) * 7919 + 31); let best = null, got = 0;
    // (worked out with the office at the left and the drive at the right; turned over if the office is at the right)
    const turn = o.door > (o.doors[0].a + o.doors[0].b) / 2, f = (v) => (turn ? o.w - v : v);
    const q = Object.assign({}, o, { door: f(o.door), back: o.back == null ? null : f(o.back), doors: o.doors.map((d) => (turn ? { a: f(d.b), b: f(d.a) } : d)) });
    const have = Object.keys(o.def.outside.may || {}).filter((k) => rnd() < o.def.outside.may[k]);
    for (let n = 0; n < 14000 && (n < 2500 || got < 150); n++) { const p = one(q, have, rnd); if (!p) continue; got++; if ((opt.near || []).includes(p.sig)) p.score += 100; if (!best || p.score < best.score) best = p; }
    if (!best) return null;
    if (turn) { const F = (r) => [r2(o.W - r[2]), r[1], r2(o.W - r[0]), r[3]]; best.building = F(best.building); best.gate = [r2(o.W - best.gate[1]), r2(o.W - best.gate[0])]; best.drives = best.drives.map(F); best.walks = best.walks.map(F); for (const a of best.areas) { a.rect = F(a.rect); a.spaces = a.spaces.map(F); a.face = { left: 'right', right: 'left' }[a.face] || a.face; } }
    best.turn = turn; best.problems = L.check(best, o); return best;
  };

  // one try. strips: ground along a drive, to be shared out: { at, rect, face (the side the drive is on), foot }
  const one = (o, have, rnd) => {
    const { W, D, w, d, def } = o, X = def.outside, S = Q.STALL, apron = X.apron || 7.5, lane = X.lane || Q.LANE, aisle = X.aisle || 7, pick = (a, b) => a + (b - a) * rnd();
    // across: the narrow side (0.6 to 1.6, or room for things reached on foot), the building, the drive, a strip past it
    // (deep enough for things parked nose in: the drive wide enough to turn into them)
    const spare = W - w - lane; if (spare < 0.6) return null;
    const a = rnd(), rs = r2(spare < 3.4 || a < 0.35 ? 0 : a < 0.65 || spare < 8 ? pick(2.6, 5) : pick(5.5, 11)), lw = (rs > 5.2 ? Math.max(lane, aisle * 0.92) : lane) + pick(0, 2.4), gl = r2(W - w - rs - lw);
    if (gl < 0.55 || (gl > 1.7 && gl < 3) || gl > 5.4) return null;
    const bx = gl, lx0 = r2(bx + w), lx1 = r2(W - rs);
    // back from the street: the court, the building, the yard
    const cars = Math.max(Q.PARK.least, Math.round((w * d) / Q.PARK.per)), row = rnd() < 0.6, dA = Math.min(...o.doors.map((q) => q.a)) + bx;
    const F = r2((row ? Math.max(Q.EDGE + S.d + 6.2, apron + 1.5) : Math.max(Q.WALK + S.d + 6.4, apron + 1.5)) + (rnd() < 0.3 ? pick(0, 2.5) : 0)), y0 = F, y1 = r2(F + d);
    const rear = D - y1; if (rear < (X.rear ? X.rear[0] : 8)) return null;
    const drives = [], strips = [], areas = [], walks = [];
    const gate = [r2(Math.max(lx0 - 2.5, lx1 - Q.GATE)), lx1]; drives.push([0, Q.EDGE, lx1, y0], [lx0, y0, lx1, y1], [gate[0], 0, gate[1], Q.EDGE]);
    // customers: a row at the street, or nosed up to the office end of the building
    const past = F - Q.EDGE - S.d >= apron, end = Math.min(gate[0] - 0.6, past ? 1e9 : dA - 0.3);
    if (row) { const n = Math.min(cars, Math.floor((end - 0.6) / S.w)); if (n < Q.PARK.least) return null; const x1 = r2(0.6 + n * S.w); park(areas, [0.6, Q.EDGE, x1, Q.EDGE + S.d], 'back'); if (end - x1 >= 4) strips.push({ at: 'front', rect: [r2(x1 + 0.6), Q.EDGE, r2(end), Q.EDGE + S.d], face: 'back' }); }
    else { const x0 = Math.max(0.6, 0), n = Math.min(cars, Math.floor((dA - 0.4 - x0) / S.w)); if (n < Q.PARK.least) return null; park(areas, [x0, y0 - Q.WALK - S.d, r2(x0 + n * S.w), y0 - Q.WALK], 'front'); walks.push([x0, y0 - Q.WALK, r2(dA - 0.4), y0]); if (F - Q.WALK - 2 * S.d - 6 >= Q.EDGE && end > 5) strips.push({ at: 'front', rect: [0.6, Q.EDGE, r2(end), Q.EDGE + S.d], face: 'back' }); }
    // (grass and the sign along the street, as deep as the court can spare)
    const from = row ? areas[0].rect[2] + 0.6 : 0.6, dg = Math.min(F - Q.EDGE - apron, row ? S.d : F - Q.WALK - S.d - 6.2 - Q.EDGE), to = gate[0] - 0.4, st = strips.find((t) => t.at === 'front');
    const green = !st && dg >= 1.4 && to - from >= 2.5 ? [r2(from), Q.EDGE, r2(to), r2(Q.EDGE + dg)] : null; if (green) { if ((X.front || []).some((k) => Q.KINDS[k].ways.some((v) => dg >= v.d[0] && to - from >= v.l[0]))) strips.push({ at: 'front', rect: green, face: 'back' }); else areas.push({ kind: 'front green', rect: green, face: 'back', at: 'front green', spaces: [] }); }
    // the narrow side, on foot
    if (gl >= 3) strips.push({ at: 'side', foot: true, rect: [0.3, y0, bx, y1], face: 'side', d: gl - 0.3 - Q.WALK });
    // the yard: a court with things on three sides, or rows with drives between
    const deep = X.back || [6, 9], rows = rear > 2 * aisle + 2 * deep[0] && rnd() < (X.rows || 0.35), bd = pick(deep[0], Math.min(deep[1], rear - aisle)); if (bd < deep[0] - 0.01) return null;
    if (rows) {
      const mid = rear - 2 * aisle - bd; if (mid < deep[0] || mid > deep[1] * 1.05) return null;
      const m0 = r2(y1 + aisle), m1 = r2(m0 + mid); drives.push([0, y1, lx1, m0], [lx0, m0, lx1, m1], [0, m1, lx1, r2(D - bd)]);
      strips.push({ at: 'island', rect: [0.4, m0, r2(lx0 - 0.4), m1], face: 'front' }, { at: 'back', rect: [0.4, r2(D - bd), W - 0.4, D - 0.4], face: 'front', cr: rs });
      if (rs) strips.push({ at: 'right', rect: [lx1, Q.EDGE + 0.6, W - 0.4, r2(D - bd)], face: 'left' });
    } else {
      const yb = r2(D - bd); if (yb - y1 < aisle) return null; const most = yb - y1; if (most > aisle + 4 && !(rnd() < 0.1)) return null;
      const wide = lx1 - aisle * 1.1, xl = wide > 3 && rnd() < 0.75 ? r2(Math.min(wide, pick(2.4, 11))) : 0;
      drives.push([xl, y1, lx1, yb]); strips.push({ at: 'back', rect: [0.4, yb, W - 0.4, D - 0.4], face: 'front', cl: xl > 2.4 ? xl : 0, cr: rs });
      if (xl > 2.4) strips.push({ at: 'left', rect: [0.4, r2(y1 + (o.back != null && o.back + bx < xl + 1 ? 2 : 0.6)), xl, yb], face: 'right' });
      if (rs) strips.push({ at: 'right', rect: [lx1, Q.EDGE + 0.6, W - 0.4, yb], face: 'left' });
    }
    const e0 = () => false;
    // (or that corner left to grass and plowed snow)
    let score = 0;
    for (const t of strips) for (const c of ['cl', 'cr']) if (t[c] && (t[c] < 4.2 ? rnd() < 0.35 : rnd() < 0.8)) { const r = c === 'cl' ? [0.4, t.rect[1], t.cl, t.rect[3]] : [r2(W - t.cr), t.rect[1], W - 0.4, t.rect[3]]; areas.push({ kind: 'spare ground', rect: r.map(r2), face: 'front', at: 'corner', spaces: [] }); score += area(r) * (t[c] > 5 ? 0.4 : 0.15); t.rect = t.rect.slice(); t.rect[c === 'cl' ? 0 : 2] = c === 'cl' ? r[2] : r[0]; t[c] = 0; }
    // who stands where: the largest first, each in a strip it fits; then what is over, to those that can take it
    const len = (s) => (s.face === 'left' || s.face === 'right' || s.face === 'side' ? s.rect[3] - s.rect[1] : s.rect[2] - s.rect[0]), dep = (s) => s.d || (s.face === 'left' || s.face === 'right' ? s.rect[2] - s.rect[0] : s.rect[3] - s.rect[1]);
    for (const s of strips) { s.len = len(s); s.dep = dep(s); s.left = s.len; s.l = []; }
    const fits = (k, s) => { const K = Q.KINDS[k]; if (s.at === 'front' ? !(X.front || []).includes(k) : (X.front || []).includes(k) && !(X.must || []).includes(k) && !(X.may || {})[k]) return null; if (s.foot && !K.foot) return null; if (K.roof === 'lean-to' && !s.foot) return null; return K.ways.find((v) => s.dep >= v.d[0] - 0.01 && s.dep <= v.d[1] + 0.7) || K.ways.find((v) => s.dep >= v.d[0] - 0.01 && s.dep <= v.d[1] + 2.5) || null; };
    const put = (k, s, v, beside) => { const l = v.unit ? Math.ceil((v.l[0] - 0.01) / v.unit) * v.unit : v.l[0]; if (s.left < l + 0.01) return false; const e = { k, v, l, beside }; s.left -= l; s.l.push(e); return e; };
    const big = (k) => { const v = Q.KINDS[k].ways[0]; return -(v.d[0] * v.l[0]); }, seen = new Set();
    const must = (X.must || []).slice().sort((p, q) => big(p) - big(q) || (p < q ? -1 : 1));
    for (const k of [...must, ...mixed(have, rnd), ...(X.front || [])]) {
      if (seen.has(k)) continue; const K = Q.KINDS[k], need = must.includes(k); let done = false;
      for (const s of mixed(strips, rnd).sort((p, q) => Math.abs(wayOff(k, p)) - Math.abs(wayOff(k, q)))) {
        const v = fits(k, s); if (!v) continue;
        if (K.with) { const m = fits(K.with, s); if (!m || s.left < v.l[0] + m.l[0] + 0.02) continue; put(k, s, v); put(K.with, s, m, k); seen.add(K.with); } else if (!put(k, s, v)) continue;
        done = true; break;
      }
      if (done) seen.add(k); else if (need) { score += 400; if ((X.key || []).includes(k)) return null; } else score += (X.front || []).includes(k) ? 14 : 5;
    }
    function wayOff(k, s) { const v = Q.KINDS[k].ways.find((x) => s.dep >= x.d[0] - 0.01); return !v ? 99 : Math.max(0, s.dep - v.d[1]) + (s.foot && Q.KINDS[k].foot ? -0.5 : 0); }
    for (const s of strips) {
      let guard = 0; while (s.left > 0.6 && guard++ < 60) {
        // the one that can grow the furthest grows a space; if none can, one more of a kind that takes up ground
        const g0 = s.l.filter((e) => { const u = e.v.unit || Math.min(1, s.left); return e.l + u <= e.v.l[1] + 0.01 && u <= s.left + 0.01; });
        if (g0.length) { const e = g0.reduce((p, q) => (q.l / q.v.l[1] < p.l / p.v.l[1] ? q : p)), u = e.v.unit || Math.min(1, s.left); e.l += u; s.left -= u; continue; }
        const more = mixed([...(X.must || []), ...have, ...(s.at === 'front' ? X.front || [] : [])], rnd).find((k) => Q.KINDS[k].grow && !s.l.some((e) => e.k === k) && fits(k, s) && !Q.KINDS[k].with && put(k, s, fits(k, s))); if (!more) break;
      }
      // (a little over: stretched between them; more than that is ground with nothing on it)
      const over0 = s.left; if (s.l.length && over0 <= 1.6 * s.l.length) { for (const e of s.l) e.pad = over0 / s.l.length; } else score += over0 * s.dep * (s.foot || s.at === 'front' ? 0.25 : 1.6);
      // in what order: a tank by its rack; the dumpster and the smallest by the way in
      let l = mixed(s.l.filter((e) => !e.beside), rnd); for (const e of s.l.filter((q) => q.beside)) { const i = l.findIndex((q) => q.k === e.beside); l.splice(i + (rnd() < 0.5 ? 1 : 0), 0, e); }
      // (a corner behind another strip: something that runs on past it, reached from where it shows)
      for (const [c, end] of [[s.cl, 0], [s.cr, 1]]) if (c && l.length) { const ok = (e) => e && !e.v.unit && !Q.KINDS[e.k].line && e.l + (e.pad || 0) >= c + 2.4, i = end ? l.length - 1 : 0; if (!ok(l[i])) { const j = l.findIndex((e, n) => ok(e) && !(end && s.cl && n === 0) && !e.beside); if (j < 0) { score += 45; if (!e0(l[i], c)) return null; } else l.splice(end ? l.length - 1 : 0, 0, l.splice(j, 1)[0]); } }
      if (s.at === 'front' && s.left > 2 && s.l.length < 1) areas.push({ kind: 'front green', rect: s.rect.map(r2), face: 'back', at: 'front green', spaces: [] });
      let u = 0; const along = s.face === 'left' || s.face === 'right' || s.face === 'side';
      for (const e of l) {
        const len1 = e.l + (e.pad || 0), dd = Math.min(s.dep, e.v.d[1]), K = Q.KINDS[e.k]; let r;
        if (s.face === 'side') { const lean = K.roof === 'lean-to'; r = lean ? [bx - dd, s.rect[1] + u, bx, s.rect[1] + u + len1] : [s.rect[0], s.rect[1] + u, s.rect[0] + dd, s.rect[1] + u + len1]; }
        else if (s.face === 'left') r = [s.rect[0], s.rect[1] + u, s.rect[0] + dd, s.rect[1] + u + len1]; else if (s.face === 'right') r = [s.rect[2] - dd, s.rect[1] + u, s.rect[2], s.rect[1] + u + len1];
        else if (s.face === 'back') r = [s.rect[0] + u, s.rect[3] - dd, s.rect[0] + u + len1, s.rect[3]]; else r = [s.rect[0] + u, s.rect[1], s.rect[0] + u + len1, s.rect[1] + dd];
        score += (s.dep - dd) * len1 * 0.4; r = r.map(r2);
        const n = e.v.unit ? Math.round(e.l / e.v.unit) : 0, sp = Array.from({ length: n }, (_, i) => { const p = (i / n) * len1, q = ((i + 1) / n) * len1; return (along ? [r[0], r[1] + p, r[2], r[1] + q] : [r[0] + p, r[1], r[0] + q, r[3]]).map(r2); });
        areas.push({ kind: e.k, rect: r, face: s.face, at: s.at, spaces: sp, ...(e.v.along ? { along: true } : {}) }); u += len1;
      }
      if (s.foot) { const lean = s.l.some((e) => Q.KINDS[e.k].roof === 'lean-to'), flat = s.l.some((e) => Q.KINDS[e.k].roof !== 'lean-to'); if (lean && flat) return null; if (s.l.length) walks.push(lean ? [0.3, y0, r2(0.3 + Q.WALK), y1] : [r2(bx - Q.WALK), y0, bx, y1]); }
    }
    score += Math.max(0, cars - areas[0].spaces.length) * 6 + rnd() * 6;
    return { building: [r2(bx), y0, lx0, y1], drives, gate, areas, walks, score, sig: [rows ? 'rows' : 'court', row ? 'street' : 'nosed', gl > 1 ? 'side' : '', rs ? 'right' : '', ...areas.filter((q) => q.at === 'back').map((q) => q.kind)].join('|') };
  };
  const park = (areas, r, face) => { const S = Q.STALL; r = r.map(r2); areas.push({ kind: 'customer parking', rect: r, face, at: 'front', stands: 'car', spaces: Array.from({ length: Math.round((r[2] - r[0]) / S.w) }, (_, i) => [r2(r[0] + i * S.w), r[1], r2(r[0] + (i + 1) * S.w), r[3]]) }); };

  // The hard rules, on the finished lot: a list of what is wrong
  L.check = (p, o) => {
    const { W, D, def } = o, X = def.outside, bad = [], B = p.building, dx = (v) => B[0] + v;
    for (const k of X.must || []) if (!p.areas.some((a) => a.kind === k)) bad.push(`no ${Q.KINDS[k].label.toLowerCase()}`);
    for (const a of p.areas) {
      const l = Q.KINDS[a.kind].label.toLowerCase(), line = Q.KINDS[a.kind].line || 0;
      if (a.rect[0] < -0.01 || a.rect[1] < -0.01 || a.rect[2] > W + 0.01 || a.rect[3] > D + 0.01) bad.push(`${l}: off the lot`);
      if (over(a.rect, B)) bad.push(`${l}: in the building`);
      if (line && over([a.rect[0] - 1.5, a.rect[1] - 1.5, a.rect[2] + 1.5, a.rect[3] + 1.5], B)) bad.push(`${l}: too near the building`);
      for (const b of p.areas) if (a !== b && p.areas.indexOf(a) < p.areas.indexOf(b) && over(a.rect, b.rect)) bad.push(`${l}: on the ${Q.KINDS[b.kind].label.toLowerCase()}`);
      // (before the big doors: nothing for as far as what stands inside has to swing)
      for (const d of o.doors) if (over(a.rect, [dx(d.a) - 0.2, B[1] - (X.apron || 7.5), dx(d.b) + 0.2, B[1]])) bad.push(`${l}: in front of a big door`);
      if (over(a.rect, [dx(o.door) - 0.6, B[1] - 1.1, dx(o.door) + 0.6, B[1]])) bad.push(`${l}: in front of the front door`);
      if (o.back != null && over(a.rect, [dx(o.back) - 0.6, B[3], dx(o.back) + 0.6, B[3] + 1.2])) bad.push(`${l}: against the back door`);
    }
    // a truck from the gate: every quarter meter its middle can be, clear all round it
    const s = 0.25, h = Q.TRUCK / 2, nx = Math.ceil(W / s), ny = Math.ceil(D / s), hard = [B, ...p.areas.map((a) => a.rect)], free = new Uint8Array(nx * ny), at = (x, y) => y * nx + x;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * s, y = (j + 0.5) * s; free[at(i, j)] = (x > h && x < W - h && !hard.some((r) => x > r[0] - h && x < r[2] + h && y > r[1] - h && y < r[3] + h)) ? 1 : 0; }
    const q = [], gx = Math.floor((p.gate[0] + p.gate[1]) / 2 / s); if (free[at(gx, 0)]) { free[at(gx, 0)] = 2; q.push(gx); }
    for (let n = 0; n < q.length; n++) { const i = q[n] % nx, j = Math.floor(q[n] / nx); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < nx && y < ny && free[at(x, y)] === 1) { free[at(x, y)] = 2; q.push(at(x, y)); } } }
    const near = (r) => { for (const n of q) { const x = ((n % nx) + 0.5) * s, y = (Math.floor(n / nx) + 0.5) * s; if (x > r[0] - h - 1 && x < r[2] + h + 1 && y > r[1] - h - 1 && y < r[3] + h + 1) return true; } return false; };
    for (const a of p.areas) if (!['side', 'corner', 'front green'].includes(a.at)) for (const r of a.spaces.length ? a.spaces : [a.rect]) if (!near(r)) { bad.push(`${Q.KINDS[a.kind].label.toLowerCase()}: no truck can reach it`); break; }
    for (const d of o.doors) if (!near([dx(d.a), B[1] - 0.1, dx(d.b), B[1]])) bad.push('a big door no truck can reach');
    return bad;
  };
})(typeof window !== 'undefined' ? window : globalThis);
