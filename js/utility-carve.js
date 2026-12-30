/* Lays out power and utilities, depots and docks on their lots (the rules: js/utility-rules.js). Plans only: not in index.html.
 *   utilityCarve.carve({ W, D, type }, { seed }) -> { shape, W, D, building: rect, lot: [area], floors: [{ from, to, areas }], doors, problems: [] }
 *     an area: { kind, label, rect, fit: [rect], round, way, room, cold, green, places: [rect] } fit: what stands there; places: where a vehicle
 *     may stand, always empty; pits: under a repair lane; all of it in the lot's frame (u along the street, v back from it), meters
 *     a door: { at, out, kind: 'front' | 'steel' | 'big', w }
 * The same seed gives the same plan. Halls of machines come from js/factory-carve.js, and are turned here into the same form.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.utilityRules, F = MB.factoryRules, L = (MB.utilityCarve = {});
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], area = (r) => wide(r) * deep(r), sum = (l, f) => l.reduce((a, q) => a + f(q), 0);
  const mixed = (l, rnd) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const over = (a, b, e = 0.03) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  const touch = (a, b) => { const e = 0.05, x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return Math.abs(a[2] - b[0]) < e || Math.abs(a[0] - b[2]) < e ? Math.max(0, y) : Math.abs(a[3] - b[1]) < e || Math.abs(a[1] - b[3]) < e ? Math.max(0, x) : 0; };
  const fit = (r, m, jp) => (mach(m).most ? few(r, mach(m)) : MB.factoryCarve.fit(r, m, { jp }));
  // the machines there are only a few of: as large as they come, no more than its row in MACHINES says, a way beside each row, spread over the room
  const few = (r, M) => {
    let best = null; const e = 0.5, w = wide(r) - 2 * e, d = deep(r) - 2 * e;
    for (const t of [false, true]) { const len = t ? d : w, dep = t ? w : d; if (len < M.w[0] - 0.4 || dep < M.d[0] - 0.4) continue; for (let n = 1; n <= M.most; n++) for (let k = 1; n * k <= M.most; k++) { let mw = Math.min(M.w[1], (len - (n - 1) * M.gap) / n), md = Math.min(M.d[1], k > 1 ? (dep - (k - 1) * M.way) / k : dep - (dep > M.d[0] + M.way ? M.way : 0)); if (M.round) mw = md = Math.min(mw, md); if (mw < M.w[0] - 0.4 || md < M.d[0] - 0.4) continue; const cover = n * k * mw * md; if (!best || cover > best.cover * 1.03) best = { cover, t, n, k, mw, md, len, dep }; } }
    if (!best) return []; const b = best, out = [], sx = (b.len - b.n * b.mw) / b.n, sy = (b.dep - b.k * b.md) / b.k; for (let j = 0; j < b.k; j++) for (let i = 0; i < b.n; i++) { const x = e + i * (b.mw + sx) + sx / 2, y = e + (b.k > 1 || M.mid ? j * (b.md + sy) + sy / 2 : 0); out.push((b.t ? [r[0] + y, r[1] + x, r[0] + y + b.md, r[1] + x + b.mw] : [r[0] + x, r[1] + y, r[0] + x + b.mw, r[1] + y + b.md]).map(r2)); } return out;
  };
  const mach = (m) => F.MACHINES[m] || {};
  // an area with a machine in it
  const stocked = (a, m, jp) => { a.m = m; const l = fit(a.rect, m, jp); if (mach(m).empty) { a.places = l; a.fit = []; } else a.fit = l; if (mach(m).round) { a.round = true; a.fit = a.fit.map((r) => { const d = Math.min(wide(r), deep(r)), x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2; return [x - d / 2, y - d / 2, x + d / 2, y + d / 2].map(r2); }); } return a; };
  const adder = (l) => (kind, label, r, more) => { if (wide(r) < 0.05 || deep(r) < 0.05) return null; const a = Object.assign({ kind, label, rect: r.map(r2), fit: [] }, more); l.push(a); return a; };
  // rooms shared out over a length; each between its least and its most, what is over given to the largest kinds. null: they do not fit
  const share = (keys, T, len) => { const lo = sum(keys, (k) => T[k].room[0]), hi = sum(keys, (k) => T[k].room[1]); if (lo > len + 0.01) return null; const t = hi > lo ? clamp((len - lo) / (hi - lo), 0, 1) : 0, more = Math.max(0, len - hi); return keys.map((k) => T[k].room[0] + (T[k].room[1] - T[k].room[0]) * t + (more * T[k].room[1]) / hi); };

  L.carve = (o, opt = {}) => {
    const T = Q.TYPES[o.type]; if (!T) return null; const q = Object.assign({}, o); if (T.use) { q.W = Math.min(o.W, T.use[0]); q.D = Math.min(o.D, T.use[1]); }
    let best = null; for (let i = 0; i < 24; i++) {
      const rnd = rng((opt.seed | 0) * 7919 + i * 104729 + 17), p = L[T.shape](q, T, rnd, opt, i); if (!p) continue; Object.assign(p, { type: o.type, shape: T.shape, W: q.W, D: q.D }); if (T.shape !== 'works' && rnd() < 0.5) turn(p, q.W);
      p.problems = (p.problems || []).concat(L.check(p, T)); if (!best || p.problems.length < best.problems.length) best = p; if (!best.problems.length) break;
    } return best;
  };
  const turn = (p, W) => { const f = (r) => [r2(W - r[2]), r[1], r2(W - r[0]), r[3]]; p.building = f(p.building); for (const a of p.lot.concat(...p.floors.map((q) => q.areas))) for (const k of ['fit', 'places', 'pits']) if (a[k]) a[k] = a[k].map(f); for (const a of p.lot.concat(...p.floors.map((q) => q.areas))) a.rect = f(a.rect); for (const d of p.doors) { d.at = [r2(W - d.at[0]), d.at[1]]; d.out = [-d.out[0], d.out[1]]; } };

  // ---------------------------------------------------------------- works: the factories' plan, in this form
  L.works = (o, T, rnd, opt, i) => {
    Q.install(); const p = MB.factoryCarve.carve({ W: o.W, D: o.D, type: o.type }, { seed: (opt.seed | 0) + i * 1000 }); Q.remove(); if (!p) return null;
    const f = Object.assign({}, F.FLOWS[T.flow], T.names), W = o.W, to = (r) => { const a = p.to(r[0], r[1]), b = p.to(r[2], r[3]), u = [a[0], b[0]].map((x) => (p.flipped ? W - x : x)); return [Math.min(...u), Math.min(a[1], b[1]), Math.max(...u), Math.max(a[1], b[1])].map(r2); }, AR = MB.wareRules.AREAS;
    const name = (a) => (a.kind !== 'dock floor' ? a.label : a.back && f.behind ? f.behind : a.goes === 'in' ? f.in : a.goes === 'out' ? f.out : f.in === f.out ? f.in : `${f.in}, ${f.out[0].toLowerCase()}${f.out.slice(1)}`);
    const floors = p.inside.floors.map((q) => ({ from: q.from, to: q.to, areas: q.areas.map((a) => { const c = { kind: a.kind === 'step' ? 'step' : a.kind, label: name(a), rect: to(a.rect), fit: (a.fit || []).map(to), m: a.m, way: a.kind === 'aisle' || a.kind === 'dock floor', cold: a.cold }; if (a.m && mach(a.m).most) stocked(c, a.m, T.jp); if (a.kind === 'supplies') c.label = 'Supplies'; return c; }) }));
    const lot = p.lot.map((a) => ({ kind: a.kind, label: a.label || (AR[a.kind] || {}).label || a.kind, rect: a.rect, fit: a.m && mach(a.m).most ? fit(a.rect, a.m) : a.fit || [], m: a.m, n: a.n, along: a.along, round: a.m && mach(a.m).round, green: (AR[a.kind] || {}).green, way: (AR[a.kind] || {}).drive || (AR[a.kind] || {}).foot }));
    return { building: p.building, lot, floors, trucks: p.stands.filter((r) => r[1] >= 0), doors: p.doors.map((d) => ({ at: d.at, out: d.out, w: d.w, kind: d.kind === 'front' || d.kind === 'steel' ? d.kind : 'big' })), problems: p.problems.filter((s) => !(T.flow === 'substation' && s === 'no break room')).map((s) => 'works: ' + s) };
  };

  // ---------------------------------------------------------------- barns
  // the floor in its own frame: the vehicle doors at y 0, x along them; T.rear turns it so that they look away from the street
  L.barn = (o, T, rnd) => { if (T.along && o.W >= T.along) return along(o, T, rnd);
    const { W, D } = o, V = Q.VEHICLES[T.veh], jp = T.jp, side = W > 26 ? 1.5 : 0.6, tail = T.rear ? 3.6 : 1.5, max = T.max || [99, 99], lot = [], add = adder(lot);
    let bw = Math.min(W - 2 * side, max[0]), bd = Math.min(D - T.apron - tail, max[1]); let spare = W - 2 * side - bw; if (spare < 3.8) { bw += spare; spare = 0; } bw = r2(bw); bd = r2(bd); const front = T.rear ? T.apron : D - tail - bd, B = [side, front, r2(side + bw), r2(front + bd)], levels = T.fl[0];
    const I = hall(bw, bd, T, V, levels, rnd); if (!I) return null; const f = (r) => (T.rear ? [B[0] + r[0], B[3] - r[3], B[0] + r[2], B[3] - r[1]] : [B[0] + r[0], B[1] + r[1], B[0] + r[2], B[1] + r[3]]).map(r2);
    for (const q of I.floors) for (const a of q.areas) for (const k of ['rect', 'fit', 'places', 'pits']) if (a[k]) a[k] = k === 'rect' ? f(a[k]) : a[k].map(f);
    const doors = I.doors.map((d) => { const y = T.rear ? B[3] - d.y : B[1] + d.y; return { at: [r2(B[0] + d.x), r2(y)], out: [d.out[0], T.rear ? -d.out[1] : d.out[1]], kind: d.kind, w: d.w }; });
    const rail = V.rail, lane = V.lane;
    if (T.rear) { add('apron', 'Front walk', [0, 0, W, front], { way: true }); add('tracks', 'Tracks to the line', [0, B[3], W, D], { way: true, rail: 'u' }); }
    else { if (front > 5) { const n = Math.floor((front - 1) / Q.STALL(jp)[0]), sw = Q.STALL(jp)[1], cars = !rail && front > 7.6 && !spare; add('apron', rail ? 'Tracks in from the street' : 'Way in and out', [0, 0, cars ? W - sw : W, front], { way: true, rail: rail ? 'v' : null }); if (cars) add('stalls', 'Cars', [W - sw, 0, W, front], { n, along: 'v' }); } else if (front > 0) add('apron', rail ? 'Tracks in from the street' : 'Sidewalk doors', [0, 0, W, front], { way: true, rail: rail ? 'v' : null }); add('side way', 'Side way', [0, B[3], W, D], { way: true }); }
    add('side way', 'Side way', [0, front, B[0], B[3]], { way: true });
    if (spare) { const x0 = B[2], x1 = W, n = Math.max(1, Math.floor((x1 - x0 - 0.4) / lane)), l = bd, k = Math.floor((l - 1 + V.gap) / (V.l + V.gap)), w = (x1 - x0) / n, pl = []; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const c = x0 + w * (i + 0.5), y = front + (l - (k * (V.l + V.gap) - V.gap)) / 2 + j * (V.l + V.gap); pl.push([c - 1.3, y, c + 1.3, y + V.l].map(r2)); } add(rail ? 'tracks' : 'stands', `${V.label} outside`, [x0, front, x1, B[3]], { places: pl, way: true, rail: rail ? 'v' : null, tracks: n }); } else add('side way', 'Side way', [B[2], front, W, B[3]], { way: true });
    return { building: B, lot, floors: I.floors, doors, count: I.count };
  };
  // a wide lot: the tracks run along the street, several cars on each, and leave at one end of the lot; the crew's rooms face the street
  function along(o, T, rnd) {
    const { W, D } = o, lot = [], add = adder(lot), tail = 4.4, side = 1.5, front = T.apron, B = [side, front, r2(W - tail), r2(D - 1.5)], I = hall(r2(deep(B)), r2(wide(B)), Object.assign({}, T, { rear: false, ends: true }), Q.VEHICLES[T.veh], 1, rnd); if (!I) return null;
    const f = (r) => [B[2] - r[3], B[1] + r[0], B[2] - r[1], B[1] + r[2]].map(r2), desk = I.floors[0].areas.find((a) => a.kind === 'dispatch').rect;
    for (const a of I.floors[0].areas) { for (const k of ['rect', 'fit', 'places', 'pits']) if (a[k]) a[k] = k === 'rect' ? f(a[k]) : a[k].map(f); if (a.rail) a.rail = 'u'; }
    const doors = I.doors.map((d) => (d.kind === 'front' ? { at: [r2(B[2] - (desk[1] + desk[3]) / 2), B[1]], out: [0, -1], kind: 'front', w: 1 } : { at: [r2(B[2] - d.y), r2(B[1] + d.x)], out: [-d.out[1], 0], kind: d.kind, w: d.w }));
    add('apron', 'Front walk', [0, 0, W, front], { way: true }); add('side way', 'Side way', [0, front, side, D], { way: true }); add('side way', 'Side way', [side, B[3], B[2], D], { way: true }); add('tracks', 'Tracks to the line', [B[2], front, W, D], { way: true, rail: 'u', lines: doors.filter((d) => d.kind === 'big').map((d) => d.at[1]) });
    return { building: B, lot, floors: I.floors, doors, count: I.count };
  }
  function hall(w, d, T, V, levels, rnd) {
    const R = Q.BARNROOMS, jp = T.jp, areas = [], add = adder(areas), doors = [], walk = w < 20 ? 1.3 : 1.6, sd = clamp(w * 0.13, w < 22 ? 2.9 : 3.4, 5.6), last = levels > 1 && w * d > F.TWO ? ['stair'] : [], through = V.through && d - V.through > V.l + 1.6 ? V.through : 0;
    const strip = (keys, x0, x1, y0, y1, face, up) => { const l = share(keys, R, y1 - y0); if (!l) return false; let y = y0; keys.forEach((k, i) => { const e = i === keys.length - 1 ? y1 : y + l[i], a = add(k, R[k].label, [x0, y, x1, e], { room: true, up }); if (R[k].m && a) stocked(a, R[k].m, jp); y = e; }); return true; };
    // the crew's rooms down one side, the front room at the street
    let crew = T.crew.concat(last); while (sum(crew, (k) => R[k].room[0]) > d && crew.length > 3) crew.splice(crew.length - 1 - last.length, 1); const fill = d - sum(crew, (k) => R[k].room[1]); if (fill > 3.4) { const m = ['first', 'broom', 'foreman'].find((k) => !crew.includes(k)); if (m) crew.splice(crew.length - last.length, 0, m); }
    if (fill > 9 && !crew.includes('canteen') && levels < 2) crew.splice(crew.length - last.length, 0, 'canteen'); // (long ones have room for a canteen)
    if (!strip(T.rear ? crew.slice().reverse() : crew, 0, sd, 0, d)) return null; add('aisle', 'Walk', [sd, 0, sd + walk, d], { way: true });
    // the shops: down the other side where buses drive through, else across the back
    const cars = (l) => Math.floor((l - 0.9 + V.gap) / (V.l + V.gap)), flush = !through && (d - walk - 3.2 < V.l + 0.9 || (!!T.ends && cars(d - walk - 3.2) < cars(d))); // (along the street: the shops go down the side where across the end they would cost each track a car)
    let x0 = sd + walk, x1 = w, y1 = d; const wind = T.shops.includes('winding');
    if (through || flush) { const ss = clamp(w * 0.17, flush ? 3.6 : 4.6, 7.5); let l = T.shops.slice(); while (sum(l, (k) => R[k].room[0]) > d - through) l.pop(); if (!strip(l, w - ss, w, 0, d - through)) return null; x1 = w - ss; }
    else { const bs = wind ? clamp(d * 0.42, 9, 17) : clamp(d * 0.2, jp ? 3.2 : 4.4, 9); let l = T.shops.slice(); while (l.length > 1 && sum(l, (k) => R[k].room[0]) > x1 - x0) l.pop(); const s = share(l, R, x1 - x0); if (!s) return null; let x = x0; l.forEach((k, i) => { const e = i === l.length - 1 ? x1 : x + s[i]; stocked(add(k, R[k].label, [x, d - bs, e, d], { room: true }), R[k].m, jp); x = e; }); add('aisle', 'Walk', [x0, d - bs - walk, x1, d - bs], { way: true }); y1 = d - bs - walk; }
    // the lanes: storage first, then the wash, then those over pits, next to the shops
    const hw = x1 - x0, inn = through ? Q.LANE.in : 0, n0 = Math.floor((hw - inn) / V.lane), rep = Math.max(1, Math.round(n0 / Q.PIT.per)), wash = !through && n0 > 6 ? 1 : 0, wR = T.veh === 'cable' ? 4.2 : Q.LANE.repair, st = Math.max(1, Math.floor((hw - inn - rep * wR - wash * Q.LANE.wash) / V.lane)), used = inn + rep * wR + wash * Q.LANE.wash + st * V.lane, ex = Math.max(0, hw - used) / (st + rep + wash); if (used > hw + 0.01) return null;
    let x = x0, count = 0; const yE = through ? d - through : y1, lane = (kind, label, lw, more) => { const r = [x, 0, Math.min(x1, x + lw), yE], len = deep(r), k = Math.floor((len - 0.9 + V.gap) / (V.l + V.gap)), gap = k > 1 ? Math.min(2.4, (len - 0.9 - k * V.l) / (k - 1)) : 0, c = (r[0] + r[2]) / 2, pl = []; for (let i = 0; i < k; i++) { const y = 0.45 + i * (V.l + gap); pl.push([c - 1.3, y, c + 1.3, y + V.l].map(r2)); } const a = add(kind, label, r, Object.assign({ lane: true, places: pl, rail: V.rail ? 'v' : null, way: true }, more)); if (kind === 'repair') a.pits = pl.map((q) => [c - Q.PIT.w / 2, q[1] + 0.8, c + Q.PIT.w / 2, q[3] - 0.8].map(r2)); doors.push({ x: r2(c), y: 0, out: [0, -1], kind: 'big', w: Math.min(V.door, lw - 0.4) }); count += pl.length; x += lw; return k; };
    if (through) { const m = d * 0.46, c = x + inn / 2; add('service', 'In: fares and fuel', [x, 0, x + inn, m], { way: true, fit: [[x + 0.3, 3, x + 1, 5.4], [x + 0.3, 7.4, x + 1, 9.8]].map((r) => r.map(r2)) }); add('service', 'Washer', [x, m, x + inn, d - through], { way: true, fit: [[x + 0.3, m + 1.5, x + 0.9, d - through - 1.5], [x + inn - 0.9, m + 1.5, x + inn - 0.3, d - through - 1.5]].map((r) => r.map(r2)) }); doors.push({ x: r2(c), y: 0, out: [0, -1], kind: 'big', w: V.door + 0.5 }); add('cross', 'Way round to the lanes', [x, d - through, w, d], { way: true }); x += inn; }
    let k0 = 0; for (let i = 0; i < st; i++) k0 = lane('lane', V.label, V.lane + ex); if (!k0) return null; if (wash) lane('washlane', V.rail ? 'Wash and sand' : 'Wash', Q.LANE.wash + ex); for (let i = 0; i < rep; i++) lane('repair', 'Repairs over a pit', wR + ex);
    doors.push({ x: r2(sd / 2), y: T.rear ? d : 0, out: [0, T.rear ? 1 : -1], kind: 'front', w: 1 }, { x: r2(sd + walk / 2), y: T.rear ? 0 : d, out: [0, T.rear ? -1 : 1], kind: 'steel', w: 1 }, { x: r2(sd + walk / 2), y: T.rear ? d : 0, out: [0, T.rear ? 1 : -1], kind: 'steel', w: 1 });
    const floors = [{ from: 0, to: 0, areas }];
    if (levels > 1) { // the floor above: the stairs over the stairs, shops across the rest
      const up = [], put = adder(up), S = areas.filter((a) => a.room && a.rect[0] < 0.01), keep = ['stair', 'restrooms'], big = ['carpentry', 'paint', 'upholstery', 'machines', 'winding'], people = T.up.filter((k) => !big.includes(k) && k !== 'stores'), work = T.up.filter((k) => big.includes(k) || k === 'stores'); let run = null; const spans = [], end = () => { if (run) spans.push(run); run = null; };
      for (const a of S) { if (keep.includes(a.kind)) { end(); put(a.kind, a.label, a.rect, { room: true }); } else run = run ? [run[0], a.rect[3]] : [a.rect[1], a.rect[3]]; } end(); const ks = people.slice(); spans.sort((a, b) => b[1] - b[0] - (a[1] - a[0])); const take = spans.map(() => []); while (ks.length) { const k = ks.shift(); let b = 0; spans.forEach((s, i) => { if (s[1] - s[0] - sum(take[i], (q) => R[q].room[0]) > spans[b][1] - spans[b][0] - sum(take[b], (q) => R[q].room[0])) b = i; }); if (spans[b][1] - spans[b][0] - sum(take[b], (q) => R[q].room[0]) >= R[k].room[0]) take[b].push(k); } const more = ['records', 'broom', 'first', 'training', 'canteen'].filter((k) => !people.includes(k));
      spans.forEach((s, i) => { if (!take[i].length) take[i].push(more.find((k) => R[k].room[0] <= s[1] - s[0]) || 'broom'), more.shift(); const h = sum(take[i], (k) => R[k].room[1]); if (s[1] - s[0] > h + 3 && more.length) { const k = more.shift(); if (sum(take[i], (q) => R[q].room[0]) + R[k].room[0] < s[1] - s[0]) take[i].push(k); } let y = s[0]; const len = s[1] - s[0], l = share(take[i], R, len) || take[i].map(() => len / take[i].length); take[i].forEach((k, j) => { const e = j === take[i].length - 1 ? s[1] : y + l[j]; put(k, R[k].label, [0, y, sd, e], { room: true }); y = e; }); });
      put('aisle', 'Corridor', [sd, 0, sd + walk, d], { way: true }); const s = share(work, R, d); if (!s) return null; let y = 0; mixed(work.map((k, i) => [k, s[i]]), rnd).forEach(([k, l], i, q) => { const e = i === q.length - 1 ? d : y + l; stocked(put(k, R[k].label, [sd + walk, y, w, e], { room: true }), R[k].m, jp); y = e; }); floors.push({ from: 1, to: 1, areas: up });
    }
    return { floors, doors, count };
  }

  // ---------------------------------------------------------------- a small house: rooms for people off a short hall, the machine rooms beside them
  function house(w, d, T, rnd) {
    const R = Q.HOUSEROOMS, areas = [], add = adder(areas), doors = [], jp = T.jp, ai = w < 9.5 ? 1.2 : 1.5, sd = clamp(w * 0.2, 2.5, 4.4), keys = T.small.slice(), first = keys[0], big = T.big, single = big.length === 1 && w < 9.5;
    if (single) { const s = 2.5, l = share(keys, R, d) || keys.map(() => d / keys.length); let y = 0; keys.forEach((k, i) => { const e = i === keys.length - 1 ? d : y + l[i]; add(k, R[k].label, [0, y, s, e], { room: true }); y = e; }); const a = add('machine', big[0].label, [s, 0, w, d], { way: true }); stocked(a, big[0].m, jp); doors.push({ x: s / 2, y: 0, out: [0, -1], kind: 'front', w: 0.95 }, { x: r2((s + w) / 2), y: 0, out: [0, -1], kind: 'big', w: 1.8 }); return { w, d, areas, doors }; }
    // the office and as many others as fit on the left; the rest on the right of the hall, shorter by the way through to the machine rooms
    const way = 1.6, lo = (l) => sum(l, (k) => R[k].room[0]); let left = [first], right = []; for (const k of keys.slice(1)) (lo(left) + R[k].room[0] <= d ? left : right).push(k); if (lo(right) > d - way) return null; if (!right.length && sum(left, (k) => R[k].room[1]) < d * 0.8 && left.length > 3) right = left.splice(-1);
    // (where the right hand is nearly empty, half of the left goes over)
    if (right.length && lo(right) < (d - way) * 0.4 && left.length > 3) right.unshift(left.pop());
    const col = (l, a, b, y1) => { const s = share(l, R, y1); let y = 0; l.forEach((k, i) => { const e = i === l.length - 1 ? y1 : y + s[i]; add(k, R[k].label, [a, y, b, e], { room: true }); y = e; }); };
    col(left, 0, sd, d); const xr = sd + ai + (right.length ? sd : 0), pub = big.some((q) => q.public); if (w - xr < 3.2) return null; add('aisle', 'Hall', [sd, 0, sd + ai, d], { way: true }); if (right.length) col(right, sd + ai, xr, d - way);
    const multi = big.length > 1 || right.length; if (multi) add('aisle', 'Hall', [sd + ai, d - way, w, d], { way: true }); const y1 = multi ? d - way : d, all = sum(big, (q) => q.share), min = (q) => { const m = mach(q.m); return m.stock ? 3 : Math.max(2.6, Math.min(m.w[0], m.d[0]) + m.way + 0.5); }; let free = w - xr - sum(big, min); if (free < -0.01) return null; let x = xr;
    big.forEach((q, i) => { const e = i === big.length - 1 ? w : x + min(q) + (free * q.share) / all, a = stocked(add('machine', q.label, [x, 0, e, y1], { room: true, cold: q.cold, public: q.public, big: true }), q.m, jp); if (q.public && i === 0) doors.push({ x: r2((x + e) / 2), y: 0, out: [0, -1], kind: 'front', w: 1.8 }); else if (!q.cold || !multi) doors.push({ x: r2((x + e) / 2), y: 0, out: [0, -1], kind: 'big', w: r2(Math.min(3, e - x - 0.8)) }); x = e; void a; });
    doors.push({ x: r2(pub ? sd + ai / 2 : sd / 2), y: 0, out: [0, -1], kind: pub ? 'steel' : 'front', w: 1 }, { x: r2(sd + ai / 2), y: d, out: [0, 1], kind: 'steel', w: 1 }); if (multi && w > 14) doors.push({ x: w, y: r2(d - way / 2), out: [1, 0], kind: 'steel', w: 1 });
    return { w, d, areas, doors };
  }
  const put = (H, u, v) => { const f = (r) => [r[0] + u, r[1] + v, r[2] + u, r[3] + v].map(r2); for (const a of H.areas) { a.rect = f(a.rect); a.fit = a.fit.map(f); if (a.places) a.places = a.places.map(f); } return { building: f([0, 0, H.w, H.d]), floors: [{ from: 0, to: 0, areas: H.areas }], doors: H.doors.map((d) => ({ at: [r2(d.x + u), r2(d.y + v)], out: d.out, kind: d.kind, w: d.w })) }; };
  const between = (q, rnd, most) => { const a = q[0], b = Math.min(q[1], most); return b < a ? r2(b) : r2(a + (b - a) * (0.35 + 0.65 * rnd())); };

  // ---------------------------------------------------------------- a yard on both sides of a lane
  L.yard = (o, T, rnd) => {
    const { W, D } = o, E = Q.EDGE, jp = T.jp, lot = [], add = adder(lot), left = T.spare.slice(), lw = T.lane, [S1, S2] = Q.STALL(jp), one = W - lw < 17 || W < 24, hw = between(T.house[0], rnd, one ? W - lw - 0.8 : (W - lw) * 0.62 - 1), hd = between(T.house[1], rnd, D * 0.42);
    // (what the ground left over is for: the next thing on the type's list, or planting where that does not fit)
    const spare = (r) => { const q = left.shift(), a = add('plot', q ? q.label : 'Planting', r); if (a && q) stocked(a, q.m, jp); if (a && !a.fit.length) { a.kind = 'planting'; a.label = 'Planting'; a.green = true; } return a; };
    let H = null; for (let k = 0; k < 5 && !H; k++) H = house(r2(Math.min(hw * (1 + k * 0.08), one ? W - lw - 0.8 : 99)), r2(hd * (1 + k * 0.05)), T, rnd); if (!H) return null;
    const least = (q, w) => { const m = mach(q.m), a = Math.min(m.w[0], m.d[0]) + 1, b = Math.max(m.w[0], m.d[0]) + 1; return Math.min(m.stock ? 4 : w > b ? a + m.way * 0.6 : b, 40); };
    // the house's side holds it, the cars and the end of the work; the other side starts it
    const wa = one ? W - lw : clamp(Math.max(H.w + 1.4, (W - lw) * 0.5), H.w + 1, W - lw - 6.5), x0 = wa, x1 = wa + lw, two = !one, v0 = E + (T.fence ? 0 : 1.4); add('planting', 'Planting', [0, 0, x0, E], { green: true }); add('gate', 'Gate', [x0, 0, x1, E], { way: true }); if (two) add('planting', 'Planting', [x1, 0, W, E], { green: true });
    const p = put(H, 0.6, v0), vb = r2(v0 + H.d), out = Object.assign(p, { lot }); add('walk', 'Walk', [0, E, x0, v0], { way: true }); add('side way', 'Side way', [0, v0, 0.6, vb], { way: true }); const free = x0 - 0.6 - H.w; let v = vb + 1.4; add('walk', 'Walk', [0, vb, x0, v], { way: true });
    if (free > S2 + 1) { const n = Math.floor((vb - v0) / S1); const x = 0.6 + H.w; add('stalls', 'Cars', [x0 - S2, v0, x0, vb], { n, along: 'v' }); if (free > S2 + 5.5) { add('walk', 'Walk', [x, v0, x + 1.6, vb], { way: true }); spare([x + 1.6, v0, x0 - S2, vb]); } else add('walk', 'Walk', [x, v0, x0 - S2, vb], { way: true }); }
    else { add('walk', 'Walk', [0.6 + H.w, v0, x0, vb], { way: true }); const n = clamp(Math.floor((D * 0.16) / S1), 2, 6), len = n * S1; if (wa > S2 + 3 && sum(T.plots, (q) => least(q, wa)) < D - v - len) { add('stalls', 'Cars', [x0 - S2, v, x0, v + len], { n, along: 'v' }); const k = [0, v, x0 - S2, v + len]; spare(k).beside = true; v += len; } }
    // the work: up the far side of the lane, over the end of it, back down to the house
    const turnW = two ? Math.min(9, (W - x1) * 0.55) : 0, turnD = two && D > 34 ? (T.lane > 10 ? 14 : 7.5) : 0; add('lane', 'Lane', [x0, E, x1, D], { way: true }); if (turnD) add('lane', 'Turning place', [x1, D - turnD, x1 + turnW, D], { way: true });
    const col = (l, r) => { let len = deep(r); const w = wide(r), lo = sum(l, (q) => least(q, w)); if (lo > len) return false; const s = sum(l, (q) => q.share); let y = r[1]; l.forEach((q, i) => { const e = i === l.length - 1 ? r[3] : y + least(q, w) + ((len - lo) * q.share) / s; stocked(add('plot', q.label, [r[0], y, r[2], e], { drive: q.drive }), q.m, jp); y = e; }); return true; };
    const l = T.plots.slice(); if (!two) return col(l, [0, v, x0, D]) ? out : null; const la = D - v, lb = D - E, sa = la * wa, sb = lb * (W - x1), tot = sum(l, (q) => q.share); let k = 0, s = 0, best = null; for (k = 1; k < l.length; k++) { s = sum(l.slice(0, k), (q) => q.share) / tot; const e = Math.abs(s - sb / (sa + sb)); if (!best || e < best.e) best = { e, k }; }
    const up = l.slice(0, best.k), down = l.slice(best.k).reverse(), rb = [x1, E, W, D]; if (turnD) { rb[3] = D - turnD; if (W - x1 - turnW > 2) { const c = [x1 + turnW, D - turnD, W, D]; spare(c); } }
    return col(up, rb) && col(down, [0, v, x0, D]) ? out : null;
  };

  // ---------------------------------------------------------------- a small dock: a yard at the street, the house, the quay behind it
  L.dock = (o, T, rnd) => {
    const { W, D } = o, E = Q.EDGE, lot = [], add = adder(lot), [S1, S2] = Q.STALL(), qd = clamp(D * 0.12, 5, 7), hd = between(T.house[1], rnd, D * 0.34), sw = 3.6, hw = between(T.house[0], rnd, W - sw - 4.4), H = house(hw, hd, T, rnd); if (!H) return null;
    const v1 = r2(D - qd), v0 = r2(v1 - hd), left = r2(W - sw - hw), gx = [r2(W * 0.5), r2(W * 0.5 + 7)], p = put(H, left, v0); add('planting', 'Planting', [0, 0, gx[0], E], { green: true }); add('gate', 'Gate', [gx[0], 0, gx[1], E], { way: true }); add('planting', 'Planting', [gx[1], 0, W, E], { green: true });
    const n = Math.floor((v0 - E - 1.5) / S1), m = Math.max(2, Math.min(n, 9)), ve = E + m * S1; add('stalls', 'Cars', [0, E, S2, ve], { n: m, along: 'v' }); if (v0 - 1.5 - ve > 0.05) { const a = stocked(add('plot', T.plots[0].label, [0, ve, S2, v0 - 1.5]), T.plots[0].m); if (!a.fit.length) { a.kind = 'planting'; a.label = 'Planting'; a.green = true; } } const tw = W > 40 ? 6.5 : 4.6; stocked(add('plot', T.plots[0].label, [W - tw, E, W, v0 - 1.5]), T.plots[0].m);
    // (a wide yard keeps boats on stands along the side with the stacks: their places are marked, no boat is drawn)
    const cw = W - tw - S2, bl = clamp(cw - 13, 0, 10), l0 = v0 - 1.5 - E, nb = bl > 6.5 ? Math.floor(l0 / 4.2) : 0, xb = nb ? W - tw - bl - 0.6 : W - tw; if (nb) { const pl = []; for (let i = 0; i < nb; i++) { const c = E + (l0 * (i + 0.5)) / nb; pl.push([xb + 0.6, c - 1.5, xb + bl, c + 1.5].map(r2)); } add('boats', 'Boats on stands', [xb, E, W - tw, v0 - 1.5], { places: pl, way: true }); }
    add('court', 'Truck yard', [S2, E, xb, v0 - 1.5], { way: true, truck: true }); add('walk', 'Walk', [0, v0 - 1.5, W, v0], { way: true }); { const a = stocked(add('plot', T.plots[0].label, [0, v0, left, v1]), T.plots[0].m); if (!a.fit.length) { a.kind = 'side way'; a.label = 'Side way'; a.way = true; } } add('side way', 'Way to the quay', [W - sw, v0, W, v1], { way: true }); const quay = add('quay', 'Quay', [0, v1, W, D], { way: true, water: true }); const k = Math.max(1, Math.round(W / 16)); for (let i = 0; i < k; i++) { const u = (W * (i + 0.5)) / k; quay.fit.push([u - 0.8, D - 2, u + 0.8, D - 0.4].map(r2)); } quay.m = 'hoist';
    return Object.assign(p, { lot });
  };

  // ---------------------------------------------------------------- a ferry: lanes to wait in, a house by the water
  L.ferry = (o, T, rnd) => {
    const { W, D } = o, E = Q.EDGE, lot = [], add = adder(lot), [S1, S2] = Q.STALL(), hw = between(T.house[0], rnd, W * 0.4), hd = between(T.house[1], rnd, D * 0.26), H = house(hw, hd, T, rnd); if (!H) return null; const CL = Q.CARLANE, qd = 6, ap = T.booths ? 15 : 9, merge = 13;
    const wantA = hw + 3, n = clamp(Math.floor((W - wantA - 5) / CL), T.lanes[0], T.lanes[1]), lw = n * CL, ex = 4.8, xa = r2(W - lw - ex); if (xa < wantA) return null; const v1 = D - qd, v0 = r2(v1 - hd - 1.5), p = put(H, r2((xa - hw) / 2), v0), B = p.building, x2 = r2(xa + ex);
    const mod = 2 * S2 + 7, k2 = Math.max(1, Math.floor(xa / mod)), px = xa < mod ? r2(xa * 0.4) : r2(clamp(xa * 0.4 - S2, 0, xa - k2 * mod)), gl = xa < mod ? px : r2(px + S2); // (px: where the parking starts; gl: its first lane, behind the gate)
    add('planting', 'Planting', [0, 0, gl, E], { green: true }); add('gate', 'Way in for drop-off and parking', [gl, 0, gl + 7, E], { way: true }); add('planting', 'Planting', [gl + 7, 0, xa, E], { green: true }); add('gate', 'Way out', [xa, 0, x2, E], { way: true }); add('gate', 'Way in', [x2, 0, W, E], { way: true });
    add('lane', 'Cars off the ferry', [xa, E, x2, D - qd - merge], { way: true }); const appr = add('lane', 'Way to the booths', [x2, E, W, E + ap], { way: true }); if (T.booths) { const b = clamp(Math.round(n / 3), 2, 4), s = lw / b; appr.fit = []; for (let i = 0; i < b; i++) appr.fit.push([x2 + s * (i + 0.5) - 0.8, E + ap - 6, x2 + s * (i + 0.5) + 0.8, E + ap - 3].map(r2)); appr.m = 'booth'; } else appr.label = 'Way in';
    const y0 = E + ap, y1 = D - qd - merge, pl = [], k = Math.floor((y1 - y0 - 1) / 6), wait = add('queue', `Cars wait here, ${n} lanes`, [x2, y0, W, y1], { way: true }); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const u = x2 + CL * (i + 0.5), v = y0 + 0.6 + j * ((y1 - y0 - 1) / k); pl.push([u - 1, v, u + 1, v + 4.8].map(r2)); } wait.places = pl;
    add('lane', 'Way on to the ferry', [xa, D - qd - merge, W, D - qd], { way: true }); const quay = add('quay', 'Quay, with the ramp to the ferry', [0, D - qd, W, D], { way: true, water: true }), rw = Math.min(7.5, lw * 0.6), rm = (xa + W) / 2; quay.fit = [[rm - rw / 2, D - qd + 0.6, rm + rw / 2, D].map(r2)]; quay.m = 'ramp';
    // the other side: people on foot
    add('walk', 'Side way', [0, v0, B[0], v1], { way: true, label: 'Side way' }); add('walk', 'Side way', [B[2], v0, xa, v1], { way: true, label: 'Side way' }); add('walk', 'Walk to the ferry', [B[0], B[3], B[2], v1], { way: true }); const stop = 4.2, walk = 3; add('walk', 'Walk', [0, v0 - walk, xa, v0], { way: true }); add('stop', 'Drop-off, buses and taxis', [0, v0 - walk - stop, xa, v0 - walk], { way: true });
    // short-stay parking: rows on both sides of a lane, a second pair where there is room; the first lane is the way in
    const py = v0 - walk - stop, m = Math.floor((py - E) / S1), t = r2(py - m * S1), green = (a, b, c, d) => add('planting', 'Planting', [a, b, c, d], { green: true }), row = (a) => { add('stalls', 'Short-stay parking', [a, t, a + S2, py], { n: m, along: 'v' }); green(a, E, a + S2, t); };
    if (xa < mod) { const a = gl, one = a > S2 + 0.1; if (one) { green(0, E, a - S2, py); row(a - S2); } else green(0, E, a, py); add('lane', 'Parking lane', [a, E, a + 7, py], { way: true }); if (xa - a - 7 > S2 + 0.1) { row(a + 7); green(a + 7 + S2, E, xa, py); } else green(a + 7, E, xa, py); }
    else { const x = px; green(0, E, x, py); for (let i = 0; i < k2; i++) { row(x + i * mod); add('lane', 'Parking lane', [x + i * mod + S2, E, x + i * mod + S2 + 7, py], { way: true }); row(x + i * mod + S2 + 7); } green(x + k2 * mod, E, xa, py); }
    return Object.assign(p, { lot });
  };

  // ---------------------------------------------------------------- what is wrong with a plan
  L.check = (p, T) => {
    const out = [], say = (s) => out.push(s), { W, D } = p, lot = p.lot, B = p.building, all = sum(lot, (a) => area(a.rect)) + area(B); if (T.shape === 'works') return out;
    if (Math.abs(all - W * D) > W * D * 0.004 + 0.4) say(`lot: ${r2(W * D - all)} m2 is nothing`); if (over(B, [-9, -9, W + 9, -0.02]) || B[0] < -0.02 || B[2] > W + 0.02 || B[3] > D + 0.02) say('building outside the lot');
    lot.forEach((a, i) => { if (over(a.rect, B)) say(`${a.label} over the building`); for (let j = 0; j < i; j++) if (over(a.rect, lot[j].rect)) say(`${a.label} over ${lot[j].label}`); });
    const green = sum(lot.filter((a) => a.green), (a) => area(a.rect)) / (W * D); if (green > 0.16) say(`${Math.round(green * 100)}% of the lot is planting`);
    const ways = lot.filter((a) => a.way), seen = new Set(), q = []; ways.forEach((a, i) => { if (a.rect[1] < 0.02) { seen.add(i); q.push(i); } }); while (q.length) { const i = q.pop(); ways.forEach((a, j) => { if (!seen.has(j) && touch(ways[i].rect, a.rect) > 0.55) { seen.add(j); q.push(j); } }); } ways.forEach((a, i) => { if (!seen.has(i) && !/^side way$/.test(a.kind)) say(`no way from the street to ${a.label}`); });
    if (T.shape === 'yard') lot.forEach((a, i) => { if (a.kind === 'plot' && lot.some((b, j) => j < i && b.kind === 'plot' && b.label === a.label)) say(`${a.label} twice`); });
    for (const a of lot) { if (['plot', 'stalls'].includes(a.kind) && !ways.some((b) => touch(a.rect, b.rect) > 1.2)) say(`no way to ${a.label}`); if (a.kind === 'plot' && !a.fit.length && !(a.places || []).length) say(`nothing fits at ${a.label}`); }
    for (const Fl of p.floors) {
      const l = Fl.areas, name = Fl.from ? 'upstairs' : 'ground', t = sum(l, (a) => area(a.rect)); if (Math.abs(t - area(B)) > area(B) * 0.004 + 0.3) say(`${name}: ${r2(area(B) - t)} m2 is nothing`); for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (over(l[i].rect, l[j].rect)) say(`${name}: ${l[i].label} over ${l[j].label}`);
      const w = l.filter((a) => a.way); for (const a of l) { const s = Math.min(wide(a.rect), deep(a.rect)); if (!a.way && !w.some((b) => touch(a.rect, b.rect) > 0.95)) say(`${name}: no way to ${a.label}`); if (!a.way && s < 1.95) say(`${name}: ${a.label} is ${r2(s)} m wide`); if (a.m && a.kind !== 'lane' && !a.fit.length) say(`${name}: nothing fits in ${a.label}`); for (const r of a.fit.concat(a.places || [], a.pits || [])) if (r[0] < a.rect[0] - 0.05 || r[1] < a.rect[1] - 0.05 || r[2] > a.rect[2] + 0.05 || r[3] > a.rect[3] + 0.05) { say(`${name}: things reach out of ${a.label}`); break; } }
      if (!l.some((a) => a.kind === 'restrooms')) say(`${name}: no restrooms`); if (Fl.from) for (const k of ['stair', 'restrooms']) { const key = (L0) => L0.filter((a) => a.kind === k).map((a) => a.rect.join()).sort().join('|'); if (key(l) !== key(p.floors[0].areas)) say(`upstairs: ${k} not over the one below`); }
    }
    for (const d of p.doors) { const u = [d.at[0] + d.out[0] * 0.4, d.at[1] + d.out[1] * 0.4]; if (u[1] < 0) continue; const a = lot.find((k) => u[0] >= k.rect[0] - 0.02 && u[0] <= k.rect[2] + 0.02 && u[1] >= k.rect[1] - 0.02 && u[1] <= k.rect[3] + 0.02); if (!a || !a.way) say(`${d.kind} door opens on ${a ? a.label : 'nothing'}`); }
    if (p.doors.filter((d) => d.kind !== 'big').length < 2 && area(B) > 90) say('fewer than two ways out'); return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
