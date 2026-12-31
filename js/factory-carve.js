/* Lays out a factory or a food plant: its lot, and every floor of it (the rules: js/factory-rules.js). The lot, the docks
 * and the courts are the warehouses' (js/ware-carve.js); what is on the floors is laid out here, in the order of the work.
 *   factoryCarve.carve({ W, D, type, water }, { seed, levels: a floor count set by hand }) -> the same shape as a warehouse's plan (js/ware-carve.js), and
 *     inside: { w, d, sd, areas, floors: [{ from, to, areas }], doors, levels, fh, escape }
 *       areas: the ground floor's, and floors[0].areas; from, to: the floors above that are laid out this way (1 = the first above)
 *       an area: { kind: 'step' | 'aisle' | 'dock floor' | a room's name, label, rect, step, m, cold, fit: [rect] } (fit: the machines)
 *     lot: also kind 'plot' ({ label, m, fit }): what stands beside or behind the building
 * W x D the lot (u along the street, v back from it). Floors: the dock wall at y 0, x along it, as in the warehouses.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.factoryRules, A = MB.wareRules, K = MB.docks, L = (MB.factoryCarve = {});
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], area = (r) => wide(r) * deep(r), sum = (l, f) => l.reduce((a, q) => a + f(q), 0);
  const mixed = (l, rnd) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const over = (a, b, e = 0.03) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  // how far apart two rects are, and the length they share along an edge
  const apart = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
  const touch = (a, b) => { const e = 0.04, x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return Math.abs(a[2] - b[0]) < e || Math.abs(a[0] - b[2]) < e ? Math.max(0, y) : Math.abs(a[3] - b[1]) < e || Math.abs(a[1] - b[3]) < e ? Math.max(0, x) : 0; };
  const isWay = (a) => a.kind === 'aisle' || a.kind === 'dock floor', DOCK = ['dock', 'drive-in', 'bay', 'big'];

  // what a floor by the doors is called: a flow (or a type: names) has its own words for goods in and goods out
  L.nameOf = (a, T) => {
    const f = Object.assign({}, Q.FLOWS[T.flow], T.names); if (a.kind !== 'dock floor' || !f.in) return a.label; if (a.back && f.behind) return f.behind;
    return a.goes === 'in' ? f.in : a.goes === 'out' ? f.out : f.in === f.out ? f.in : `${f.in}, ${f.out[0].toLowerCase()}${f.out.slice(1)}`;
  };
  // ---------------------------------------------------------------- the machines in a room
  // the machines there are only a few of: as large as they come, no more than its row in MACHINES says, a way beside each row, spread over the room
  const few = (r, M) => {
    let best = null; const e = 0.5, w = wide(r) - 2 * e, d = deep(r) - 2 * e;
    for (const t of [false, true]) { const len = t ? d : w, dep = t ? w : d; if (len < M.w[0] - 0.4 || dep < M.d[0] - 0.4) continue; for (let n = 1; n <= M.most; n++) for (let k = 1; n * k <= M.most; k++) { let mw = Math.min(M.w[1], (len - (n - 1) * M.gap) / n), md = Math.min(M.d[1], k > 1 ? (dep - (k - 1) * M.way) / k : dep - (dep > M.d[0] + M.way ? M.way : 0)); if (M.round) mw = md = Math.min(mw, md); if (mw < M.w[0] - 0.4 || md < M.d[0] - 0.4) continue; const cover = n * k * mw * md; if (!best || cover > best.cover * 1.03) best = { cover, t, n, k, mw, md, len, dep }; } }
    if (!best) return []; const b = best, out = [], sx = (b.len - b.n * b.mw) / b.n, sy = (b.dep - b.k * b.md) / b.k; for (let j = 0; j < b.k; j++) for (let i = 0; i < b.n; i++) { const x = e + i * (b.mw + sx) + sx / 2, y = e + (b.k > 1 || M.mid ? j * (b.md + sy) + sy / 2 : 0); out.push((b.t ? [r[0] + y, r[1] + x, r[0] + y + b.md, r[1] + x + b.mw] : [r[0] + x, r[1] + y, r[0] + x + b.mw, r[1] + y + b.md]).map(r2)); } return out;
  };
  // rows of one machine, with a way beside each: whichever way round fills the room better
  L.fit = (r, name, o = {}) => {
    const M = Q.MACHINES[name]; if (!M) return []; if (M.most) return few(r, M); const w = wide(r), d = deep(r);
    if (M.stock) return MB.wareCarve.fit({ kind: M.stock, rect: r, along: w > d ? 'x' : 'y', jp: o.jp, hand: Math.min(w, d) < 7 || o.hand }).map((q) => q.r);
    let best = null; const e = 0.45; // (the least from a machine to the wall behind it)
    for (const turned of [false, true]) {
      const len = (turned ? d : w) - 2 * e, dep = turned ? w : d, n = Math.floor((len + M.gap) / (M.w[0] + M.gap)); if (n < 1) continue;
      const mw = Math.min(M.w[1], (len - (n - 1) * M.gap) / n); let rows = 0, need = 0; // (rows stand in pairs, back to back: a way, a pair, a way)
      const used = (k) => k * M.d[0] + Math.ceil(k / 2) * M.way + Math.floor((k - 1) / 2) * 0.3 + e + (k % 2 ? 0 : e);
      for (let k = 1; k < 60 && used(k) <= dep + 0.01; k++) { rows = k; need = used(k); } if (!rows) continue;
      const md = Math.min(M.d[1], M.d[0] + (dep - need) / rows), ways = Math.ceil(rows / 2), extra = Math.max(0, dep - need - (md - M.d[0]) * rows) / ways, g0 = n > 1 ? (len - n * mw) / (n - 1) : 0, cover = (n * mw * rows * md) / (w * d);
      if (!best || cover > best.cover) best = { cover, turned, n, mw, md, rows, way: M.way + extra, g0 };
    }
    if (!best) return []; const out = [], b = best, len = b.turned ? d : w; let y = e;
    for (let k = 0; k < b.rows; k++) { // machine, way, machine; then back to back with the next
      for (let i = 0; i < b.n; i++) { const x = b.n > 1 ? e + i * (b.mw + b.g0) : (len - b.mw) / 2; out.push((b.turned ? [r[0] + y, r[1] + x, r[0] + y + b.md, r[1] + x + b.mw] : [r[0] + x, r[1] + y, r[0] + x + b.mw, r[1] + y + b.md]).map(r2)); }
      y += b.md + (k % 2 ? 0.3 : b.way);
    }
    return out;
  };
  const cover = (a) => sum(a.fit, area) / area(a.rect);

  // ---------------------------------------------------------------- which step is on which floor
  // Goods come in and go out on the ground, with the heavy work. The rest goes up by the freight elevator and comes down floor by floor
  L.levels = (T, levels, size = 0) => {
    const steps = Q.LINES[T.line], up = levels > 1 && !T.one ? steps.filter((k) => !Q.STEPS[k].g) : [], ground = steps.filter((k) => !up.includes(k)), k = levels - 1; if (levels < 2) return [{ from: 0, to: 0, steps }];
    const list = up.length ? up : ['supplies2'], out = [{ from: 0, to: 0, steps: ground }], share = (c) => sum(c, (q) => Q.STEPS[q].share), some = [['food', 'tanks'].includes(T.flow) ? 'cartons' : 'stockup', 'supplies2'].filter((q) => !steps.includes(q) && !list.includes(q));
    let sets = list.map((q) => ({ c: [q], n: 1 })); // small work next to each other shares a floor
    for (;;) { let b = -1, s = 99; for (let i = 1; i < sets.length; i++) { const v = share(sets[i - 1].c) + share(sets[i].c); if (v < s) { s = v; b = i; } } if (b < 0 || (sets.length <= k && s > 1.6)) break; sets.splice(b - 1, 2, { c: sets[b - 1].c.concat(sets[b].c), n: 1 }); }
    while (sum(sets, (c) => c.n) < k) { let b = sets[0]; for (const c of sets) if (share(c.c) / c.n > share(b.c) / b.n) b = c; if (some.length && share(b.c) / b.n < 1.4) sets.unshift({ c: [some.shift()], n: 1 }); else b.n++; } // (the longest work has several floors, all alike; a building with little work upstairs has a store there)
    if (size > 220) for (const c of sets) if (some.length && share(c.c) < 1) c.c = c.c.concat(some.shift());
    let top = k; for (const c of sets) { out.push({ from: top - c.n + 1, to: top, steps: c.c }); top -= c.n; } return [out[0]].concat(out.slice(1).reverse());
  };

  // ---------------------------------------------------------------- the rooms in the strips
  // len: a strip's length, n: how many strips. The front room first, the stairs far apart; what is left over holds supplies
  function strips(len, n, sd, first, levels, two, must, may, T, fh, rnd) {
    const SL = Q.STAIR.l(fh), R = (k) => (k === 'stair' ? (sd >= SL ? [Q.STAIR.w, Q.STAIR.w] : [SL, SL]) : k === 'lift' ? [Q.LIFT, Q.LIFT] : T.jp ? [Math.max(2.2, Q.ROOMS[k].room[0] * 0.86), Q.ROOMS[k].room[1]] : Q.ROOMS[k].room);
    const l = [[first].concat(levels > 1 ? ['stair', 'lift'] : [], ['restrooms']), []].slice(0, n), end = levels > 1 && two ? 'stair' : null, last = n - 1, least = (i) => sum(l[i], (k) => R(k)[0]) + (end && i === last ? R(end)[0] : 0), most = (i) => sum(l[i], (k) => R(k)[1]) + (end && i === last ? R(end)[1] : 0);
    if (least(0) > len + 0.01) return null;
    for (const k of must) { const i = n > 1 && len - least(1) >= len - least(0) ? 1 : 0; if (least(i) + R(k)[0] > len + 0.01) return null; l[i].push(k); }
    for (const k of mixed(may, rnd)) { const i = n > 1 && most(1) < most(0) ? 1 : 0; if (most(i) < len && least(i) + R(k)[0] <= len) l[i].push(k); }
    for (let i = 0; i < n; i++) { const h = l[i].filter((k) => [first, 'stair', 'lift'].includes(k)); l[i] = h.concat(mixed(l[i].slice(h.length), rnd)); } // (the front room, the stairs and the lift, then the others as they fall)
    if (end) l[last].push(end);
    return l.map((s) => {
      const lo = sum(s, (k) => R(k)[0]), hi = sum(s, (k) => R(k)[1]), rest = len - hi, out = s.map((k) => ({ k, l: R(k)[0] + (R(k)[1] - R(k)[0]) * (hi > lo ? clamp((len - lo) / (hi - lo), 0, 1) : 0) }));
      if (rest > 0.01) { const free = out.filter((q) => !['stair', 'lift'].includes(q.k)); if (rest >= 3 && !s.includes('supplies')) out.splice(end && s[s.length - 1] === 'stair' ? out.length - 1 : out.length, 0, { k: 'supplies', l: rest }); else for (const q of free) if (q.k === 'supplies' || !free.some((z) => z.k === 'supplies')) q.l += rest / (free.some((z) => z.k === 'supplies') ? 1 : free.length); }
      return out;
    });
  }

  // ---------------------------------------------------------------- the work, laid out in what is left of a floor
  const least = (k) => { const S = Q.STEPS[k], M = Q.MACHINES[S.m]; return Math.max(S.least || 3, M.stock ? 0 : r2(M.d[0] + M.way + 0.46)); }; // (one row of its machine, and the way beside it)
  // a length cut into steps by their shares, none shorter than it can be
  const cut = (len, l) => { const s0 = sum(l, least); if (s0 > len + 0.01) return null; let left = len, w = sum(l, (k) => Q.STEPS[k].share), open = l.slice(); const out = {}; for (let go = true; go;) { go = false; for (const k of open) if ((left * Q.STEPS[k].share) / w < least(k)) { out[k] = least(k); left -= least(k); w -= Q.STEPS[k].share; open = open.filter((q) => q !== k); go = true; break; } } for (const k of open) out[k] = (left * Q.STEPS[k].share) / w; return l.map((k) => out[k]); };
  // way: which sides of R have a way along them: { bottom (the dock floor), top, rear (goods come in there), lone (two aisles that nothing joins yet) }. Each answer: { steps: [[k, rect]], ways: [rect], split }
  const PATTERN = {
    // side by side, each open to the dock floor
    across(R, l, way, ai) {
      const ways = []; let [x0, y0, x1, y1] = R; if (!way.bottom && !way.top) { ways.push([x0, y0, x1, y0 + ai]); y0 += ai; } if (y1 - y0 < Math.max(...l.map(least))) return null;
      const c = cut(x1 - x0, l); if (!c) return null; let x = x0; const steps = l.map((k, i) => { const r = [x, y0, i === l.length - 1 ? x1 : x + c[i], y1]; x += c[i]; return [k, r]; }); return { steps, ways, split: l.length > 1 ? x0 + c[0] + (x1 - x0 - c[0]) * 0.45 : null };
    },
    // one behind the other: in at the back, worked forward to the street
    behind(R, l) { const [x0, y0, x1, y1] = R; if (x1 - x0 < Math.max(...l.map(least))) return null; const c = cut(y1 - y0, l); if (!c) return null; let y = y1; return { steps: l.map((k, i) => { const r = [x0, i === l.length - 1 ? y0 : y - c[i], x1, y]; y -= c[i]; return [k, r]; }), ways: [], split: null }; },
    // up one side of a middle aisle and back down the other
    round(R, l, way, ai, rnd) {
      if (l.length < 3 || way.rear) return null; const ways = []; let [x0, y0, x1, y1] = R; if (!way.bottom) { ways.push([x0, y0, x1, y0 + ai]); y0 += ai; }
      const all = sum(l, (k) => Q.STEPS[k].share), t = 0.4 + rnd() * 0.2; let k = 1, s = 0; for (let i = 0; i < l.length - 1; i++) { s += Q.STEPS[l[i]].share; k = i + 1; if (s > all * t) break; }
      const a = l.slice(0, k), b = l.slice(k), sa = clamp(sum(a, (q) => Q.STEPS[q].share) / all, 0.36, 0.64), w = x1 - x0 - ai, m = x0 + w * sa; if (m - x0 < Math.max(...a.map(least)) || x1 - m - ai < Math.max(...b.map(least))) return null;
      const ca = cut(y1 - y0, a), cb = cut(y1 - y0, b); if (!ca || !cb) return null; ways.push([m, y0, m + ai, y1]); const steps = []; let y = y0; a.forEach((q, i) => { steps.push([q, [x0, y, m, i === a.length - 1 ? y1 : y + ca[i]]]); y += ca[i]; }); y = y1; b.forEach((q, i) => { steps.push([q, [m + ai, i === b.length - 1 ? y0 : y - cb[i], x1, y]]); y -= cb[i]; });
      return { steps, ways, split: m + ai };
    },
    // the stores in front, the work in a line behind an aisle; with a quay or a siding behind, the raw goods start at the back
    along(R, l, way, ai, rnd) {
      if (l.length < 4) return null; const [x0, y0, x1, y1] = R, W = x1 - x0, H = y1 - y0 - ai, share = (q) => sum(q, (k) => Q.STEPS[k].share); let front, back;
      if (way.rear) { let k = 1, s = 0; for (let i = 0; i < l.length - 1; i++) { s += Q.STEPS[l[i]].share; k = i + 1; if (s > share(l) * (0.42 + rnd() * 0.14)) break; } back = l.slice(0, k); front = l.slice(k).reverse(); }
      else { const t = l.length > 5 && rnd() < 0.5 ? 2 : 1; front = [l[0]].concat(l.slice(-t).reverse()); back = l.slice(1, -t); }
      const hf = clamp(H * clamp(share(front) / share(l), 0.3, 0.6), Math.max(...front.map(least)), H - Math.max(...back.map(least))); if (hf < Math.max(...front.map(least)) - 0.01) return null; const cf = cut(W, front), cb = cut(W, back); if (!cf || !cb) return null;
      const steps = [], row = (q, c, a, b) => { let x = x0; q.forEach((k, i) => { steps.push([k, [x, a, i === q.length - 1 ? x1 : x + c[i], b]]); x += c[i]; }); }; row(front, cf, y0, y0 + hf); row(back, cb, y0 + hf + ai, y1); steps.sort((a, b) => l.indexOf(a[0]) - l.indexOf(b[0]));
      return { steps, ways: [[x0, y0 + hf, x1, y0 + hf + ai]], split: way.rear ? null : x0 + cf[0] };
    },
  };
  function work(R, l, way, ai, T, rnd) {
    const got = []; for (const name of Object.keys(PATTERN)) for (let i = 0; i < 2; i++) { const p = name === 'behind' && way.lone ? null : PATTERN[name](R, l, way, ai, rnd); if (!p) continue; let bad = 0, thin = 0;
      p.name = name; p.areas = p.steps.map(([k, r]) => { const S = Q.STEPS[k], a = { kind: 'step', step: k, label: S.label, rect: r.map(r2), m: S.m, fit: L.fit(r.map(r2), S.m, { jp: T.jp }) }; if (S.cold) a.cold = true; const c = cover(a), q = Math.max(wide(r) / deep(r), deep(r) / wide(r)); if (c < 0.15) bad++; thin += Math.max(0, q - 3.2) + Math.max(0, 0.3 - c) * 4; return a; });
      p.score = -bad * 50 - thin * 2 - (name === 'behind' && l.length > 3 && !way.rear ? 2 : 0) + rnd() * 5; got.push(p); }
    let b = null; for (const p of got) if (!b || p.score > b.score) b = p; return b;
  }

  // ---------------------------------------------------------------- the building
  // what js/ware-carve.js asks for: w x d, the dock wall at y 0; o.strip 'end' (the rooms down one end) or 'far' (along the far wall)
  L.floor = (w, d, T, kind, o, rnd) => {
    if (o.bays) return null; const F = Q.FLOWS[T.flow], fh = T.fh, levels = T.levels, SL = Q.STAIR.l(fh), two = w * d > Q.TWO, first = T.front || 'office', plan = L.levels(T, levels, w * d), jp = T.jp;
    const must = F.must.slice(0, w * d < 260 ? 1 : 2), may = F.may.concat(w * d > Q.LARGE ? Q.MORE : []).filter((k) => !must.includes(k)); if (levels < 2) must.push('break'); if (levels < 2 && w * d > 200) must.push('lockers');
    const ai = w < 8 ? 1.16 : w < 10 ? 1.5 : w < 17 || d < 13 ? 1.8 : clamp(w * 0.05, 2.2, 3.6), far = o.strip === 'far', back = o.through ? clamp(d * 0.1, 2.2, 5) : 0, f = clamp(d * 0.16, w < 12 ? 2.4 : d < 14 ? 2.6 : 3.2, 8), len = far ? w : d;
    let sd = far ? clamp(d * 0.17, 3.4, 6.5) : w < 10 ? 2.8 : w < 14 ? 3 : clamp(w * (0.14 + rnd() * 0.04), 3.6, 7.5); if (!far && levels > 1 && d < 20 && w > 2 * SL + 12) sd = Math.max(sd, SL + 0.05);
    const order = far ? [1] : w > 40 ? [2, 1] : w > 22 ? [1, 2] : [1]; let S = null; for (const n of order) if ((S = strips(len, n, sd, first, levels, two, must, may, T, fh, rnd))) break; if (!S) return null; const right = S.length > 1;
    const x0 = far ? 0 : sd, x1 = right ? w - sd : w, top = far ? d - sd : d; // (the floor between the strips)
    const rooms = (S2) => { const out = []; S2.forEach((s, i) => { let y = 0; s.forEach((q, j) => { const e = j === s.length - 1 ? len : y + q.l; out.push({ kind: q.k, label: Q.ROOMS[q.k].label, strip: i + 1, face: far ? [0, -1] : [i ? -1 : 1, 0], rect: (far ? [y, d - sd, e, d] : i ? [w - sd, y, w, e] : [0, y, sd, e]).map(r2), fit: [] }); y = e; }); }); return out; };
    const way = (kind_, label, r) => ({ kind: kind_, label, rect: r.map(r2), fit: [] });
    const extra = ['lockers', 'break'].filter((k) => !S.some((s) => s.some((q) => q.k === k))), turn = mixed(['plan', 'supplies', 'lab', 'samples', 'records', 'shop'].concat(w * d > Q.LARGE ? ['canteen', 'training', 'spares'] : []), rnd); let next = 0;
    const floors = [];
    for (const lv of plan) {
      const ground = lv.from === 0, areas = []; let R;
      if (ground) areas.push(...rooms(S)); else { // (the stairs, the lift and the restrooms stand over those below; the rest is let to others)
        const seen = new Set(); areas.push(...rooms(S.map((s) => { const out = []; let run = 0; const end = () => { if (run > 0.01) { const n = Math.max(1, Math.min(4, Math.round(run / 6.5))); for (let i = 0; i < n; i++) { let k = extra.shift(); for (let j = 0; !k && j < turn.length; j++) { const q = turn[(next + j) % turn.length]; if (!seen.has(q)) { k = q; next += j + 1; } } k = k || 'supplies'; seen.add(k); out.push({ k, l: run / n }); } } run = 0; }; for (const q of s) if (['stair', 'lift', 'restrooms'].includes(q.k)) { end(); out.push(q); } else run += q.l; end(); return out; })));
      }
      const y0 = ground ? f : 0, y1 = ground && back ? d - back : top - (far ? ai : 0);
      if (far) { areas.push(way('aisle', 'Aisle', [0, top - ai, w, top]), way('aisle', 'Aisle', [0, y0, ai, top - ai])); R = [ai, y0, w, top - ai]; }
      else { areas.push(way('aisle', 'Aisle', [x0, y0, x0 + ai, y1])); if (right) areas.push(way('aisle', 'Aisle', [x1 - ai, y0, x1, y1])); R = [x0 + ai, y0, right ? x1 - ai : x1, y1]; }
      if (wide(R) < 3.2 || deep(R) < 3.2) return null; const p = work(R, lv.steps, { bottom: ground, top: far || (ground && back > 0), rear: ground && back > 0, lone: right && !ground }, ai, T, rnd); if (!p || p.score < -40) return null;
      areas.push(...p.areas, ...p.ways.map((r) => way('aisle', 'Aisle', r)));
      if (ground) { const a = far ? 0 : x0, b = far ? w : x1; if (back) areas.push(Object.assign(way('dock floor', o.through === 'x' ? 'Dock floor' : 'Goods in from behind', [x0, d - back, x1, d]), { back: true })); if (p.split && p.split - a > 4 && b - p.split > 4) areas.push(Object.assign(way('dock floor', F.pit && !T.nopit ? 'Truck pit' : 'Goods in', [a, 0, p.split, f]), { goes: 'in' }), Object.assign(way('dock floor', 'Goods out', [p.split, 0, b, f]), { goes: 'out' })); else areas.push(way('dock floor', 'Goods in and out', [a, 0, b, f])); }
      floors.push({ from: lv.from, to: lv.to, areas, pattern: p.name });
    }
    const G = floors[0].areas, of = G.find((a) => a.kind === first).rect, mid = (r, k) => (r[k] + r[k + 2]) / 2, doors = [far ? { x: mid(of, 0), y: d, side: 'far', kind: 'front', w: 1 } : { x: mid(of, 0), y: 0, side: 'near', kind: 'front', w: 1 }];
    if (far) doors.push({ x: w, y: top - ai / 2, side: 'right', kind: 'steel', w: 1 }, { x: 0, y: top - ai / 2, side: 'left', kind: 'steel', w: 1 }); else if (back) doors.push({ x: x0 + 1, y: d, side: 'far', kind: 'steel', w: 1 }); else { doors.push({ x: x0 + ai / 2, y: d, side: 'far', kind: 'steel', w: 1 }); if (right) doors.push({ x: x1 - ai / 2, y: d, side: 'far', kind: 'steel', w: 1 }); }
    if (first !== 'office') G.find((a) => a.kind === first).front = first, (G.find((a) => a.kind === first).kind = 'office'); // (the lots look for an office at the front door)
    return { w: r2(w), d: r2(d), areas: G, floors, up: null, doors, sd, strip: o.strip, levels, fh, escape: levels > 1 && !two };
  };

  // ---------------------------------------------------------------- the lot
  L.carve = (o, opt = {}) => {
    const T0 = Q.TYPES[o.type]; if (!T0) return null; const rnd = rng((opt.seed | 0) * 7919 + 131), F = Q.FLOWS[T0.flow]; if (T0.use) o = Object.assign({}, o, { W: Math.min(o.W, T0.use[0]), D: Math.min(o.D, T0.use[1]) }); const { W, D } = o;
    const x0 = rnd(), rolled = opt.levels || T0.fl[0] + Math.floor(x0 * (T0.fl[1] - T0.fl[0] + 1)), high = F.tall || (W * D > Q.LARGE && !Q.LINES[T0.line].some((k) => !Q.STEPS[k].g && !['cartons', 'cans'].includes(k))) || (T0.one && W * D > Q.LARGE), flip = rnd() < 0.5, ways = T0.city ? ['wall'] : W < 28 ? mixed(['front', 'wall'], rnd) : mixed(['front', 'side', 'back'], rnd).concat('wall'); let best = null;
    for (const w of ways) for (let i = 0; i < 26; i++) {
      const T = Object.assign({}, T0, { kind: T0.flow, levels: high ? 1 : rolled }), wet = T.quay && o.water, rail = T.rail && (T.rail === 'always' || rnd() < 0.6), kind = { max: T0.max || F.max, docks: F.docks, floor: L.floor, through: wet ? 'quay' : rail ? 'rail' : null }; T.rail = w === 'wall' && rail; if (kind.through && w !== 'front' && w !== 'wall' && i < 13) continue;
      const add = yards(o, T0, F, kind, w, i, rnd), p = MB.wareCarve[w](Object.assign({}, o, { W: r2(W - add.side), D: r2(D - add.back) }), T, kind, rnd, w); if (!p || !p.inside) continue;
      plots(p, o, T0, F, add, w, rnd); trucks(p, F, T, rnd); p.waste = sum(p.lot.filter((a) => (A.AREAS[a.kind] || {}).green), (a) => area(a.rect)) / (W * D); p.levels = T.levels; p.flow = T0.flow; p.type = o.type;
      p.problems = L.check(o, p); p.score = -p.problems.length * 100 - Math.max(0, p.waste - 0.05) * 60 + (add.side ? 2 : 0) + (add.back ? 1 : 0) + (p.big ? 3 : 0) + rnd() * 3; if (!best || p.score > best.score) best = p; if (i > 3 && !best.problems.length) break;
    }
    if (best && flip) turn(best, W); return best;
  };
  // the ground kept back for tanks, silos and stacks: down the side, with a lane for trucks; behind, on foot
  function yards(o, T, F, kind, w, i, rnd) {
    const { W, D } = o, out = { side: 0, back: 0 }; if (w === 'wall') return out; const jp = T.jp, lane = jp ? 5 : Q.LANE;
    if (T.yard) { out.back = r2(5.6 + rnd() * 1.4); return out; }
    if (W > (jp ? 42 : 52) && rnd() < (F.scale ? 1 : i < 13 ? 0.85 : 0.4)) out.side = r2(lane + clamp(W * 0.08, 3.6, 7) + rnd() * 1.4);
    if (!kind.through && w !== 'back' && D > (jp ? 34 : 48) && rnd() < (out.side ? 0.3 : 0.75)) out.back = r2((jp ? 3.2 : 3.8) + rnd() * 2 + (w === 'side' ? 1.2 : 0)); return out;
  }
  function plots(p, o, T, F, add, w, rnd) {
    const { W, D } = o, W1 = r2(W - add.side), D1 = r2(D - add.back), E = A.EDGE, put = (kind, r, more) => p.lot.push(Object.assign({ kind, rect: r.map(r2) }, more));
    const lay = (l, r, v) => { const L0 = v ? deep(r) : wide(r), n = clamp(Math.floor(L0 / 5), 1, l.length + (L0 > 60 && !F.once ? 1 : 0)), k = []; for (let i = 0; i < n; i++) k.push(l[i % l.length]); const s = sum(k, (q) => q.share); let x = v ? r[1] : r[0]; k.forEach((q, i) => { const e = i === k.length - 1 ? (v ? r[3] : r[2]) : x + (L0 * q.share) / s, c = v ? [r[0], x, r[2], e] : [x, r[1], e, r[3]]; put('plot', c, { label: q.label, m: q.m, fit: L.fit(c.map(r2), q.m) }); x = e; }); };
    if (add.side) { const lane = T.jp ? 5 : Q.LANE; put('planting', [W1, 0, W, E]); put('drive', [W1, E, W1 + lane, D1]); lay(mixed(F.side, rnd), [W1 + lane, E, W, D1], true); }
    if (add.back) { let y = D1; if (w === 'side') { put('walk', [0, D1, W, D1 + 1.2]); y += 1.2; } lay(T.yard || mixed(F.back, rnd), [0, y, W, D], false); }
  }
  // which door takes goods in and which lets them out; a big door for large pieces; a pit under the doors where grain is tipped
  function trucks(p, F, T, rnd) {
    const I = p.inside, G = I.areas, a = G.find((q) => q.goes === 'in'), b = G.find((q) => q.goes === 'out'), at = I.doors.map((d, i) => ({ d, i })).filter((q) => q.d.side === 'near' && DOCK.includes(q.d.kind));
    if (a && b) {
      let l = at.filter((q) => q.d.x < a.rect[2]), r = at.filter((q) => q.d.x >= a.rect[2]);
      if (F.big && l.length && wide(b.rect) > 6) { // the finished piece leaves through one large door
        const w = Math.min(wide(b.rect) - 1.6, T.jp ? 8 : 12), x = r2((b.rect[0] + b.rect[2]) / 2), gone = new Set(r.map((q) => q.i)), stands = p.stands.filter((s, j) => !gone.has(at[j].i)), like = p.doors[at[0].i]; p.stands = stands; I.doors = I.doors.filter((d, i) => !gone.has(i)); p.doors = p.doors.filter((d, i) => !gone.has(i));
        I.doors.push({ x, y: 0, side: 'near', kind: 'big', w: r2(w) }); p.doors.push({ at: p.to(x, 0).map(r2), out: like.out.slice(), kind: 'big', w: r2(w) }); p.big = true; return;
      }
      if (!l.length || !r.length) { a.rect = [a.rect[0], a.rect[1], b.rect[2], a.rect[3]]; a.label = 'Goods in and out'; delete a.goes; G.splice(G.indexOf(b), 1); return; }
      if (F.pit && !T.nopit) for (const q of l) { q.d.kind = 'drive-in'; p.doors[q.i].kind = 'drive-in'; }
    }
  }
  function turn(p, W) {
    const f = (r) => [r2(W - r[2]), r[1], r2(W - r[0]), r[3]]; for (const a of p.lot) { a.rect = f(a.rect); if (a.fit) a.fit = a.fit.map(f); } p.building = f(p.building); p.stands = p.stands.map(f); if (p.gate) p.gate = Object.assign({}, p.gate, { a: r2(W - p.gate.b), b: r2(W - p.gate.a) });
    for (const d of p.doors) { d.at[0] = r2(W - d.at[0]); d.out[0] = -d.out[0]; } p.flipped = true; p.stand = { 'u+': 'u-', 'u-': 'u+' }[p.stand] || p.stand;
  }

  // ---------------------------------------------------------------- what is wrong with a plan
  L.check = (o, p) => {
    const I = p.inside, out = MB.wareCarve.check(o, Object.assign({}, p, { inside: null })), say = (s) => out.push(s), T = Q.TYPES[o.type], SL = Q.STAIR.l(T.fh), ways = p.lot.filter((a) => { const k = A.AREAS[a.kind] || {}; return k.drive || k.foot; });
    for (const a of p.lot) if (a.kind === 'plot') { if (!ways.some((b) => touch(a.rect, b.rect) > 1.2)) say(`lot: no way to the ${a.label}`); if (!a.fit.length) say(`lot: nothing fits at ${a.label}`); }
    const done = [];
    for (const F of I.floors) {
      const l = F.areas, name = F.from ? `floor ${F.from}` : 'ground', all = sum(l, (a) => area(a.rect)); if (Math.abs(all - I.w * I.d) > I.w * I.d * 0.004 + 0.3) say(`${name}: ${r2(I.w * I.d - all)} m2 is nothing`);
      for (let i = 0; i < l.length; i++) { const r = l[i].rect; if (r[0] < -0.03 || r[1] < -0.03 || r[2] > I.w + 0.03 || r[3] > I.d + 0.03) say(`${name}: ${l[i].label} reaches outside`); for (let j = 0; j < i; j++) if (over(r, l[j].rect)) say(`${name}: ${l[i].label} over ${l[j].label}`); }
      const w = l.filter(isWay), seen = new Set([0]), q = [0]; while (q.length) { const i = q.pop(); w.forEach((a, j) => { if (!seen.has(j) && touch(w[i].rect, a.rect) > 1.15) { seen.add(j); q.push(j); } }); } if (seen.size < w.length) say(`${name}: its ways do not join`);
      for (const a of l) { if (isWay(a)) continue; const s = Math.min(wide(a.rect), deep(a.rect)); if (!w.some((b) => touch(a.rect, b.rect) > 1.15)) say(`${name}: no way to ${a.label}`); if (s < 2.15) say(`${name}: ${a.label} is ${r2(s)} m wide`); if (a.kind === 'stair' && (s < Q.STAIR.w - 0.02 || Math.max(wide(a.rect), deep(a.rect)) < SL - 0.02)) say(`${name}: no real stair fits in ${a.rect}`); if (a.kind === 'step') { if (cover(a) < 0.15) say(`${name}: ${a.label} nearly bare`); for (const r of a.fit) if (r[0] < a.rect[0] - 0.02 || r[1] < a.rect[1] - 0.02 || r[2] > a.rect[2] + 0.02 || r[3] > a.rect[3] + 0.02) say(`${name}: machines reach out of ${a.label}`); for (let i = 0; i < a.fit.length; i++) for (let j = 0; j < i; j++) if (over(a.fit[i], a.fit[j])) { say(`${name}: machines over one another in ${a.label}`); i = 1e9; break; } } }
      const st = l.filter((a) => a.kind === 'step'); done.push(...st.map((a) => a.step)); for (let i = 1; i < st.length; i++) if (apart(st[i - 1].rect, st[i].rect) > 4.2) say(`${name}: ${st[i].label} is far from ${st[i - 1].label}`);
      if (!l.some((a) => a.kind === 'restrooms')) say(`${name}: no restrooms`);
      if (I.levels > 1) { const key = (L0, k) => L0.filter((a) => a.kind === k).map((a) => a.rect.join()).sort().join('|'); for (const k of ['stair', 'lift', 'restrooms']) if (key(l, k) !== key(I.areas, k)) say(`${name}: ${k} not over the one below`); if (!key(l, 'lift')) say(`${name}: no lift`); if (l.filter((a) => a.kind === 'stair').length < (I.w * I.d > Q.TWO ? 2 : 1)) say(`${name}: too few stairs`); }
    }
    for (const k of Q.LINES[T.line]) if (!done.includes(k)) say(`no ${k}`); const n = sum(I.floors, (F) => F.to - F.from + 1); if (n !== I.levels) say(`${n} floors laid out of ${I.levels}`);
    if (!Q.FLOWS[T.flow].unstaffed && (!I.floors.some((F) => F.areas.some((a) => a.kind === 'break')))) say('no break room');
    for (const d of I.doors) { const e = 0.3, q = d.side === 'near' ? [d.x, e] : d.side === 'far' ? [d.x, I.d - e] : d.side === 'left' ? [e, d.y] : [I.w - e, d.y], a = I.areas.find((k) => q[0] >= k.rect[0] - 0.01 && q[0] <= k.rect[2] + 0.01 && q[1] >= k.rect[1] - 0.01 && q[1] <= k.rect[3] + 0.01); if (!a || !(d.kind === 'front' ? a.kind === 'office' : isWay(a))) say(`${d.kind} door opens in ${a ? a.label : 'nothing'}`); }
    for (const d of p.doors) { const q = [d.at[0] + d.out[0] * 0.5, d.at[1] + d.out[1] * 0.5]; if (q[1] < 0) continue; const a = p.lot.find((k) => q[0] >= k.rect[0] - 0.01 && q[0] <= k.rect[2] + 0.01 && q[1] >= k.rect[1] - 0.01 && q[1] <= k.rect[3] + 0.01); if (!a || ['bins', 'stalls', 'planting', 'siding', 'plot'].includes(a.kind)) say(`${d.kind} door opens on ${a ? a.label || a.kind : 'nothing'}`); else if (['big', 'dock', 'drive-in'].includes(d.kind) && !(A.AREAS[a.kind] || {}).drive) say(`${d.kind} door opens on the ${a.kind}`); if (d.kind === 'big' && p.stands.some((r) => Math.abs((r[0] + r[2]) / 2 - d.at[0]) < d.w / 2 && Math.abs(r[3] - d.at[1]) < 0.5)) say('a truck stands in front of the big door'); }
    if (!I.doors.some((d) => DOCK.includes(d.kind))) say('no truck door'); if (I.doors.filter((d) => ['front', 'steel'].includes(d.kind)).length < 2) say('fewer than two ways out'); return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
