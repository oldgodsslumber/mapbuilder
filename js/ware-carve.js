/* Lays out a warehouse, its lot and its floor together, so that its dock doors open on the court (the rules:
 * js/ware-rules.js, js/dock-rules.js).
 *   wareCarve.carve({ W, D, type, water }, { seed }) -> { kind, way, truck, lot: [{ kind, rect, n }], building: rect, gate: { a, b },
 *     stands: [rect], inside: { w, d, side, areas, doors, up }, doors: [{ at: [u, v], out: [u, v], kind, w }], flipped, waste, problems: [] }
 * W x D the lot (u along the street, v back from it). lot: areas that tile it. inside: its own frame, the dock wall at the
 * bottom (y 0), x along it; `areas` tile the floor, `up` one floor repeated above. wareCarve.fit(area) the racks or units in an area.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.wareRules, K = MB.docks, L = (MB.wareCarve = {});
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], area = (r) => wide(r) * deep(r);
  const over = (a, b, e = 0.03) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  const mixed = (l, rnd) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const pick = (o, r) => { const k = Object.keys(o); let s = k.reduce((a, q) => a + o[q], 0) * r; for (const q of k) { s -= o[q]; if (s <= 0) return q; } return k[k.length - 1]; };
  // the length two rects share along an edge
  const touch = (a, b) => { const e = 0.04, x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return Math.abs(a[2] - b[0]) < e || Math.abs(a[0] - b[2]) < e ? Math.max(0, y) : Math.abs(a[3] - b[1]) < e || Math.abs(a[1] - b[3]) < e ? Math.max(0, x) : 0; };
  const adder = (l) => (kind, r, more) => { if (r[2] - r[0] < 0.05 || r[3] - r[1] < 0.05) return null; const a = Object.assign({ kind, rect: r.map(r2) }, more); l.push(a); return a; };

  // o.dry: there is no water behind (js/industry-plan.js); a plan sheet leaves it out
  L.carve = (o, opt = {}) => {
    const T = Q.TYPES[o.type], rnd = rng((opt.seed | 0) * 7919 + 77), dry = o.dry && ['wharf', 'pier'].includes(T.kind), kind = dry ? Object.assign({}, Q.KINDS[T.kind], { ways: Q.KINDS.big.ways, through: null, docks: 7 }) : Q.KINDS[T.kind]; let best = null; if (!T) return null; // (dry: a shed for the wharf on a lot with no water: docks and a court, like any other)
    const ways = T.wall ? { wall: 1 } : kind.ways, flip = rnd() < 0.5, first = pick(ways, rnd()), list = [first].concat(Object.keys(ways).filter((k) => k !== first));
    for (const way of list) { // (the way it rolled, if the lot takes it; else the others)
      for (let i = 0; i < 14; i++) { const p = L[way](o, T, kind, rnd, way); if (!p) continue; p.problems = L.check(o, p); p.score = -p.problems.length * 100 - Math.max(0, p.waste - 0.05) * 60 + Math.min(6, p.stands.length) + rnd() * 3; if (!best || p.score > best.score) best = p; if (i > 2 && !best.problems.length && best.waste < 0.08) break; }
      if (best && !best.problems.length && best.waste <= Q.SPARE) break;
    }
    if (best && flip) turn(best, o.W); return best;
  };
  function turn(p, W) {
    const f = (r) => [r2(W - r[2]), r[1], r2(W - r[0]), r[3]]; for (const a of p.lot) a.rect = f(a.rect); p.building = p.building && f(p.building); p.stands = p.stands.map(f); if (p.gate) p.gate = Object.assign({}, p.gate, { a: r2(W - p.gate.b), b: r2(W - p.gate.a) });
    for (const d of p.doors) { d.at[0] = r2(W - d.at[0]); d.out[0] = -d.out[0]; } p.flipped = true; if (p.stand) p.stand = { 'u+': 'u-', 'u-': 'u+' }[p.stand] || p.stand;
  }

  // ---------------------------------------------------------------- the floor
  // the rooms down a strip L long: the ones it must have, then what else there is length for; the rest is stock
  function rooms(L0, must, may, rnd, fixed, jp) {
    const R = (k) => (fixed && fixed[k]) || (jp ? [Math.max(2.2, Q.AREAS[k].room[0] * 0.86), Q.AREAS[k].room[1]] : Q.AREAS[k].room); let l = must.slice(); const sum = (i) => l.reduce((a, k) => a + R(k)[i], 0);
    if (sum(0) > L0 + 0.01) return null; for (const k of mixed(may, rnd)) if (sum(1) < L0 && sum(0) + R(k)[0] <= L0) l.push(k);
    const spare = Math.max(0, L0 - sum(1)), rest = spare > 3.2 ? spare : 0, len = L0 - rest, k = sum(1) > sum(0) ? (len - sum(0)) / (sum(1) - sum(0)) : 0;
    const out = l.map((q) => ({ kind: q, l: R(q)[0] + (R(q)[1] - R(q)[0]) * k })); if (rest) out.push({ kind: 'bulk', l: rest }); return out;
  }
  // w x d, the dock wall at y 0. o: { strip: 'end' | 'far', ends, through, bays, off: the dock wall's first free x, floors, hand, cold }
  L.inside = (w, d, T, kind, o, rnd) => { if (kind.floor) return kind.floor(w, d, T, kind, o, rnd); // (a place with floors of its own: js/factory-carve.js)
    const areas = [], add = adder(areas), jit = (a, b) => a + rnd() * (b - a), jp = T.jp, floors = T.floors || kind.floors, city = o.bays != null;
    const tight = floors && o.strip === 'end' && d < 23 && w > 21;
    const ai = clamp(w * 0.07, kind.hand || w < 17 || tight ? 2 : 2.6, 3.8), f = o.bays ? 3 : clamp(d * (jp ? 0.2 : 0.22), d < 11 ? 3 : jp ? 3.4 : 4, 9), by = o.bays ? K.TRUCKS[jp ? 'jp' : 'box'].l + 1 : 0, back = o.through ? clamp(d * 0.14, 2.2, 6) : 0;
    const must = [kind.storage ? 'counter' : 'office', 'restrooms', 'break'].concat(kind.must || []), stock = (T.stock || kind.stock).slice(), units = kind.storage;
    let sx0 = 0, sx1 = w, sy1 = d - back, up = null; const sd = o.strip === 'end' ? (tight ? clamp(w * 0.18, 5.6, 7.5) : clamp(w * jit(0.15, 0.2), floors ? 3.6 : 3.8, 7.5)) : clamp(d * jit(0.17, 0.22), 3.8, 7); let st = []; const fixed = { stair: sd >= 5.6 ? [2.8, 2.8] : [5.6, 5.6], lift: sd >= 4.4 ? [3.2, 3.6] : [3.4, 4.2] };
    if (o.strip === 'end') { // rooms down one end (and the other, where it is long)
      const two = tight || (w > 34 && (floors || w > 56)), ends = two ? 2 : 1; if (w - ends * (sd + ai) < (tight ? 6 : ends > 1 ? 10 : 5)) return null;
      for (let e = 0; e < ends; e++) {
        let m = e ? [tight ? 'break' : 'restrooms'].concat(kind.cold ? ['engine'] : []) : must.filter((k) => !tight || (k !== 'break' && k !== 'engine')); if (e && !floors) m.unshift('charging'); if (floors) { const rest = m.slice(e ? 0 : 1); m = (e ? [] : [m[0]]).concat(['stair', 'lift'], rest); if (!two || e) m.push('stair'); }
        const l = rooms(d, m, kind.may.filter((k) => !m.includes(k) && !areas.some((q) => q.kind === k)), rnd, fixed, jp); if (!l) return null; if (floors && l[l.length - 1].kind !== 'stair') { const i = l.map((q) => q.kind).lastIndexOf('stair'); if (i > 1 && i < l.length) l.push(l.splice(i, 1)[0]); }
        let y = 0; for (const q of l) { const r = e ? [w - sd, y, w, y + q.l] : [0, y, sd, y + q.l]; add(q.kind, r, { strip: e + 1, face: [e ? -1 : 1, 0] }); y += q.l; }
      }
      const a0 = sd, a1 = two ? w - sd : w, y0 = o.bays ? by : 0; if (o.bays) { const bw = K.TRUCKS[jp ? 'jp' : 'box'].w + 1.9, n = o.bays, b0 = two ? (a0 + a1 - n * bw) / 2 : a1 - n * bw; if (b0 - a0 < 2.4) return null; add('dock floor', [a0, 0, b0, by]); if (two) add('dock floor', [b0 + n * bw, 0, a1, by]); for (let i = 0; i < n; i++) add('bay', [b0 + i * bw, 0, b0 + (i + 1) * bw, by]); }
      add('dock floor', [a0, y0, a1, y0 + f]); if (back) add('dock floor', [a0, d - back, a1, d], { back: true });
      add('aisle', [a0, y0 + f, a0 + ai, d - back]); if (two) add('aisle', [a1 - ai, y0 + f, a1, d - back]); sx0 = a0 + ai; sx1 = two ? a1 - ai : w; o.fy = y0 + f;
    } else { // rooms along the far wall, behind a cross aisle
      const l = rooms(w, must, kind.may, rnd, fixed); if (!l || d - sd - ai - f < 5) return null; let x = 0; const turned = rnd() < 0.3 ? l.slice().reverse() : l; for (const q of turned) { add(q.kind, [x, d - sd, x + q.l, d], { strip: 1, face: [0, -1] }); x += q.l; }
      add('aisle', [0, d - sd - ai, w, d - sd]); add('dock floor', [0, 0, w, f]); sy1 = d - sd - ai; o.fy = f; if (w < 9.5) return null;
      if (rnd() < 0.5) { add('aisle', [0, f, ai, sy1]); sx0 = ai; } else { add('aisle', [w - ai, f, w, sy1]); sx1 = w - ai; } // (and one between the two)
    }
    // the stock, side by side, each open to the dock floor
    const sw = sx1 - sx0, sh = sy1 - o.fy; if (sw < 4 || sh < 3.5) return null; const least = kind.cold ? 6 : 6.5, n = units ? 1 : clamp(Math.round(sw / jit(11, 20)), 1, Math.min(stock.length + 1, Math.floor(sw / least) || 1));
    const ks = n === 1 ? [stock[Math.floor(rnd() * Math.min(stock.length, 3))]] : [stock[0]].concat(mixed(stock.slice(1), rnd), stock[0]).slice(0, n), sh0 = ks.map((k, i) => (i ? jit(0.6, 1.1) : jit(1, 1.7))), s = sh0.reduce((a, b) => a + b, 0); let x = sx0; mixed(ks.map((k, i) => [k, sh0[i]]), rnd).forEach(([k, q], i, l) => { const e = i === l.length - 1 ? sx1 : x + least + (sw - least * n) * (q / s); add(k, [x, o.fy, e, sy1], { along: 'y', jp, hand: kind.hand }); x = e; });
    // one floor for all those above: the stairs and lifts where they are, stock the rest
    if (floors) { const l = [], put = adder(l); up = l; for (const e of [1, 2]) { let run = null; const end = () => { if (run) { const h = deep(run); put(h > 3 && h < 14 ? (kind.storage ? 'units' : l.some((a) => a.kind === 'workroom') ? 'samples' : 'workroom') : kind.cold ? 'cooler' : units ? 'units' : 'shelves', run, { along: 'x', face: [e > 1 ? -1 : 1, 0] }); run = null; } }; for (const a of areas.filter((q) => q.strip === e)) if (['stair', 'lift', 'restrooms'].includes(a.kind)) { end(); put(a.kind, a.rect, { strip: e, face: a.face }); } else run = run ? [run[0], run[1], run[2], a.rect[3]] : a.rect.slice(); end(); }
      const two = areas.some((a) => a.strip === 2), a0 = sd, a1 = two ? w - sd : w; put('aisle', [a0, 0, a0 + ai, d]); if (two) put('aisle', [a1 - ai, 0, a1, d]); const m = kind.cold || units ? 1 : clamp(Math.round(d / jit(10, 18)), 1, 3); const kk = mixed(stock, rnd); const c = two ? 2 : kind.cold ? 2 : m, x = two ? 2.4 : 0; if (two) put('aisle', [a0 + ai, (d - x) / 2, a1 - ai, (d + x) / 2], { cross: true }); for (let i = 0; i < c; i++) put(kind.cold ? [...new Set(stock)][i % new Set(stock).size] : kk[i % kk.length], [a0 + ai, i ? (d * i) / c + x / 2 : 0, two ? a1 - ai : a1, i === c - 1 ? d : (d * (i + 1)) / c - x / 2], { along: 'x', jp, hand: kind.hand }); }
    // the doors: the front one, the steel ones at the ends of the aisles
    const doors = [], of = areas.find((a) => a.kind === must[0]).rect, mid = (r, k) => (r[k] + r[k + 2]) / 2;
    doors.push(o.strip === 'far' ? { x: mid(of, 0), y: d, side: 'far', kind: 'front', w: 1 } : { x: mid(of, 0), y: 0, side: 'near', kind: 'front', w: 1 });
    if (o.strip === 'far') doors.push({ x: w, y: d - sd - ai / 2, side: 'right', kind: 'steel', w: 1 }, { x: 0, y: d - sd - ai / 2, side: 'left', kind: 'steel', w: 1 }); else for (const a of areas) if ((a.kind === 'aisle' && !back) || a.back) doors.push({ x: a.back ? a.rect[0] + 1 : mid(a.rect, 0), y: d, side: 'far', kind: 'steel', w: 1 });
    return { w: r2(w), d: r2(d), areas, up, doors, sd, strip: o.strip };
  };

  // What stands in an area of stock: rows of racks, shelves or units, along its `along`, with the ways between open at the end it is reached from
  L.fit = (a) => {
    const how = (Q.AREAS[a.kind] || {}).stock; if (!how) return []; const y = (a.along || 'y') === 'y', r = a.rect, w = y ? wide(r) : deep(r), l = y ? deep(r) : wide(r), R = Q.RACK;
    const [one, two, ai] = how === 'rack' ? [R.one, R.two, a.jp || a.hand ? R.narrow : R.aisle] : how === 'shelf' ? [0.6, 1.2, a.hand ? R.hand : 1.8] : how === 'unit' ? [Q.UNIT.deep, Q.UNIT.deep * 2, Q.UNIT.hall] : [1.3, 2.6, a.hand ? 2 : 2.8];
    let best = null; for (const right of [1, 0]) for (let n = 0; n < 60; n++) { const need = one * (1 + right) + n * two + (n + 1) * ai; if (need > w + 0.01) break; const left = w - need; if (!best || left < best.left) best = { right, n, left, ai: ai + left / (n + 1) }; }
    if (!best) return w < 1.2 || l < 1.2 ? [] : [{ t: how, r: y ? [r[0], r[1] + 1, r[0] + Math.min(one, w * 0.45), r[3]] : [r[0] + 1, r[1], r[2], r[1] + Math.min(one, w * 0.45)] }];
    const out = [], put = (p, q) => { const e = 0.3, cut = l > 30 ? l / 2 : 0, s = cut ? [[e, cut - ai / 2], [cut + ai / 2, l - e]] : [[e, l - e]]; for (const [b, c] of s) out.push({ t: how, r: (y ? [r[0] + p, r[1] + b, r[0] + p + q, r[1] + c] : [r[0] + b, r[1] + p, r[0] + c, r[1] + p + q]).map(r2) }); };
    let p = 0; put(p, one); p += one + best.ai; for (let i = 0; i < best.n; i++) { put(p, two); p += two + best.ai; } if (best.right) put(w - one, one); return out;
  };

  // ---------------------------------------------------------------- the building on its lot
  // side: which wall of it the docks are in: 'front', 'back', 'right'
  function place(p, B, side) {
    const I = p.inside, to = side === 'front' ? (x, y) => [B[0] + x, B[1] + y] : side === 'back' ? (x, y) => [B[0] + x, B[3] - y] : (x, y) => [B[2] - y, B[1] + x], O = to(0, 0), dir = (x, y) => { const q = to(x, y); return [r2(q[0] - O[0]), r2(q[1] - O[1])]; };
    p.building = B.map(r2); I.side = side; const N = { near: [0, -1], far: [0, 1], left: [-1, 0], right: [1, 0] };
    for (const d of I.doors) p.doors.push({ at: to(d.x, d.y).map(r2), out: dir(...N[d.side]), kind: d.kind, w: d.w }); p.to = to; return p;
  }
  function docks(p, from, to, truck, B, side, o) {
    const wall = side === 'front' ? B[1] : side === 'back' ? B[3] : B[2], s = side === 'front' ? 'v-' : side === 'back' ? 'v+' : 'u+', base = side === 'right' ? B[1] : B[0], l = K.row(from, to, truck, o); if (!l.length) return false;
    for (const d of l) { d.x = d.at; const q = Object.assign({}, d, { at: base + d.at }); p.inside.doors.push({ x: d.x, y: 0, side: 'near', kind: d.dock ? 'dock' : 'drive-in', w: d.w }); p.stands.push(K.stand(q, wall, s, truck)); } p.stand = s; return true;
  }
  const start = (way, truck, T) => ({ kind: T.kind, way, truck, lot: [], stands: [], doors: [], trucksIn: 0 });
  // the strip at the street, with the gate cut out of it
  function street(add, W, g, v = Q.EDGE) { add('planting', [0, 0, g.a, v]); add('gate', [g.a, 0, g.b, v]); add('planting', [g.b, 0, W, v]); }
  // ground beside a building that does not fill its lot: cars, then stacks and containers. lo: the side cars come in from
  function beside(add, r) {
    const [S1, S2, SA] = K.STALL, w = wide(r), h = deep(r); if (w < 0.1) return; const row = (a, b) => add('stalls', [a, r[1], b, r[3]], { n: K.stalls(r, 'v').n, along: 'v' }); if (h < 6 || w < 4) { add('grass', r); return; }
    if (w < S2 + SA) { add('yard', r); return; } if (w < 2 * S2 + SA) { const m = r[2] - S2; add('drive', [r[0], r[1], m, r[3]]); row(m, r[2]); return; }
    const spare = w - 2 * S2 - SA, y = spare > 7 ? spare : 0, a = r[0] + y; if (y) add('yard', [r[0], r[1], a, r[3]]); row(a, a + S2); add('drive', [a + S2, r[1], r[2] - S2, r[3]]); row(r[2] - S2, r[2]);
  }
  const share = (p, o) => { p.waste = p.lot.filter((a) => (Q.AREAS[a.kind] || {}).green).reduce((s, a) => s + area(a.rect), 0) / (o.W * o.D); return p; };
  const size = (T, kind) => (T.floors ? [Math.min(kind.max[0], 60), Math.min(kind.max[1], 62)] : kind.max);

  // docks in the front, a court between them and the street; behind it a rail siding or a quay for the kinds that have one
  L.front = (o, T, kind, rnd, way) => {
    const { W, D } = o, jp = T.jp, jit = (a, b) => a + rnd() * (b - a), E = Q.EDGE, M = size(T, kind), th = kind.through, tail = th ? (th === 'quay' && o.water ? Q.QUAY : Q.RAIL.deck + Q.RAIL.track) : Q.SIDE;
    const truck = K.truck({ depth: Math.min(D * (D > 85 ? 0.45 : 0.4), D - tail - E - 16), jp, small: T.kind === 'small' && W < 50 }, rnd), C = K.TRUCKS[truck], least = jp && th ? 8.9 : th || jp || W < 26 ? 9.5 : 12, room = D - E - tail - least; if (room < Math.min(C.court[0], 13)) return null;
    const c = E + clamp(jit(C.court[0], C.court[1]), Math.min(13, room), room), sl = W < 20 ? 0 : Q.SIDE; let bw = Math.min(M[0], W - sl - Q.SIDE); const spare = W - sl - Q.SIDE - bw; if (spare > 0 && spare < 12) bw = W - sl - Q.SIDE; const B = [sl, c, sl + bw, Math.min(D - tail, c + (th ? 99 : M[1]))], p = start(way, truck, T), add = adder(p.lot);
    if (D - tail - B[3] > 0.1 && (th || D - tail - B[3] < 5)) B[3] = D - tail; p.inside = L.inside(bw, deep(B), T, kind, { strip: 'end', through: !!th }, rnd); if (!p.inside) return null;
    const n = clamp(Math.round((p.inside.sd + sl) / K.STALL[0]) + (W > 44 ? Math.round(jit(1, 5)) : W > 28 ? 1 : 0), 2, 12), cw = n * K.STALL[0], end = p.inside.areas.some((a) => a.strip === 2) ? bw - p.inside.sd : bw;
    if (!docks(p, Math.max(p.inside.sd, cw - sl) + 0.3, end - 0.2, truck, B, 'front', { mid: rnd() < 0.5, drive: rnd() < 0.7, most: clamp(Math.round((bw * jit(0.5, 0.9)) / K.PITCH), 2, T.docks || kind.docks) })) return null;
    p.gate = K.gate(W, { truck, lo: 1, hi: W - 1, at: jit(cw * 0.6, W * 0.9), doors: p.stands.length }); street(add, W, p.gate);
    const sv = c - Q.SIDE - 0.3 - K.STALL[1]; add('court', [0, E, cw, sv]); add('stalls', [0, sv, cw, sv + K.STALL[1]], { n, along: 'u' }); add('walk', [0, sv + K.STALL[1], cw, c]);
    const gh = p.gate.house && p.gate.a > cw + 4; if (gh) { add('gatehouse', [p.gate.a - 2.6, E, p.gate.a, E + 3]); add('court', [cw, E, p.gate.a - 2.6, E + 3]); add('court', [p.gate.a, E, W, E + 3]); } add('court', [cw, gh ? E + 3 : E, W, c]);
    if (sl) add('side way', [0, c, sl, B[3]]); if (spare >= 12) { beside(add, [B[2], c, W, B[3]]); } else { const bin = !th && deep(B) > 6; if (bin) add('bins', [W - Q.SIDE, c, W, c + 2.6]); add('side way', [W - Q.SIDE, bin ? c + 2.6 : c, W, B[3]]); }
    if (th) { const q = th === 'quay' && o.water; if (q) add('quay', [0, B[3], W, D]); else { add('rail dock', [0, B[3], W, B[3] + Q.RAIL.deck]); add('siding', [0, B[3] + Q.RAIL.deck, W, D]); } const l = K.row(p.inside.sd + 2.5, end - 0.3, 'box', { most: Math.max(1, Math.round(bw / 9)) }), gap = l.length > 1 ? (end - p.inside.sd - 5) / (l.length) : 0; l.forEach((d, i) => p.inside.doors.push({ x: gap ? p.inside.sd + 3.4 + gap * (i + 0.5) : d.at, y: deep(B), side: 'far', kind: 'cargo', w: 2.6 })); }
    else { add('side way', [0, B[3], W, B[3] + tail]); if (D - B[3] - tail > 0.1) add('grass', [0, B[3] + tail, W, D]); }
    return share(place(p, B, 'front'), o);
  };

  // a court down one side, the docks in the long wall on it; the office at the street
  L.side = (o, T, kind, rnd, way) => {
    const { W, D } = o, jit = (a, b) => a + rnd() * (b - a), E = Q.EDGE, M = size(T, kind), truck = K.truck({ depth: W * 0.4, jp: T.jp, small: T.kind === 'small' }, rnd), C = K.TRUCKS[truck], [S1, S2, SA] = K.STALL;
    const cars = W > 58 && rnd() < 0.6, cw = clamp(jit(C.court[0], C.court[1]), 12, W * 0.6) + (cars ? S2 : 0), sl = Q.SIDE, fr = E + 2.6, bw0 = W - sl - cw; if (bw0 < 14) return null; const bw = Math.min(M[1], bw0), cx = sl + bw, B = [sl, fr, cx, D - Q.SIDE]; if (deep(B) < 22 || deep(B) > M[0] || W - cx > cw + 14) return null;
    const p = start(way, truck, T), add = adder(p.lot); p.inside = L.inside(deep(B), bw, T, kind, { strip: 'end' }, rnd); if (!p.inside) return null; const two = p.inside.areas.some((a) => a.strip === 2), tail = cars ? 1.5 : S2 + SA - Q.SIDE;
    if (!docks(p, p.inside.sd + 0.8, Math.min(two ? deep(B) - p.inside.sd : deep(B), deep(B) - tail) - 0.2, truck, B, 'right', { drive: rnd() < 0.7, most: clamp(Math.round((deep(B) * jit(0.45, 0.8)) / K.PITCH), 2, T.docks || kind.docks) })) return null;
    p.gate = K.gate(W, { truck, lo: cx + 0.6, hi: W - 1, at: cx + (cars ? cw - S2 : W - cx) * jit(0.45, 0.8), doors: p.stands.length }); street(add, W, p.gate); add('walk', [0, E, cx, E + Q.WALK || E + 1.5]); add('planting', [0, E + 1.5, sl + 1, fr]); add('walk', [sl + 1, E + 1.5, cx, fr]);
    add('side way', [0, fr, sl, D]); add('side way', [sl, B[3], cx, D]);
    if (cars) { const n = Math.floor((D - E - 12) / S1), v = D - 3 - n * S1; add('court', [cx, E, W - S2, D]); add('court', [W - S2, E, W, v]); add('stalls', [W - S2, v, W, D - 3], { n, along: 'v' }); add('bins', [W - S2, D - 3, W, D]); }
    else { const n = Math.floor((W - cx - 3) / S1), u = cx + n * S1; add('court', [cx, E, W, D - S2]); add('stalls', [cx, D - S2, u, D], { n, along: 'u' }); add('bins', [u, D - S2, W, D]); }
    p.inside.doors[0].side = 'left'; p.inside.doors[0].x = 0; p.inside.doors[0].y = r2(clamp(bw * 0.12, 1.2, 3)); p.inside.officeTurn = true; const of = p.inside.areas.find((a) => a.kind === 'office').rect; p.inside.doors[0].y = r2((of[1] + of[3]) / 2);
    return share(place(p, B, 'right'), o);
  };

  // cars and the office at the street, a drive down the side, the court behind
  L.back = (o, T, kind, rnd, way) => {
    const { W, D } = o, jit = (a, b) => a + rnd() * (b - a), E = Q.EDGE, M = size(T, kind), [S1, S2, SA] = K.STALL, truck = K.truck({ depth: D * (D > 100 ? 0.36 : 0.32), jp: T.jp, small: T.kind === 'small' }, rnd), C = K.TRUCKS[truck], ln = truck === 'rig' || truck === 'semi' ? 7.5 : 6.4;
    const c = jit(C.court[0], C.court[1]), f = E + S2 + SA + 1.5, sl = Q.SIDE; let bd = D - f - c - 1; if (bd < 15 || W < 34) return null; let row = 0; if (bd > 44 && (truck === 'rig' || truck === 'semi')) { row = C.l; bd -= row; } bd = Math.min(bd, M[1]); const cv = f + bd, cd = D - 1 - row - cv, L1 = W - ln; let bw = Math.min(M[0], L1 - sl); if (L1 - sl - bw < 12) bw = L1 - sl; const B = [sl, f, sl + bw, cv];
    if (cd > C.court[1] + 16) return null; const p = start(way, truck, T), add = adder(p.lot); p.inside = L.inside(bw, bd, T, kind, { strip: T.floors ? 'end' : 'far' }, rnd); if (!p.inside || T.floors) return null;
    if (!docks(p, 0.8, bw - 0.5, truck, B, 'back', { mid: rnd() < 0.6, drive: rnd() < 0.6, most: clamp(Math.round((bw * jit(0.5, 0.85)) / K.PITCH), 2, T.docks || kind.docks) })) return null;
    p.gate = { a: r2(L1), b: r2(W - 0.4), house: false }; street(add, W, p.gate); const n = K.stalls([0, 0, L1 - 3, 1], 'u').n, u = n * S1; add('stalls', [0, E, u, E + S2], { n, along: 'u' }); add('planting', [u, E, L1, E + S2]); add('drive', [0, E + S2, L1, E + S2 + SA]); add('walk', [0, f - 1.5, L1, f]); add('drive', [L1, E, W, cv]);
    add('side way', [0, f, sl, cv]); if (L1 - B[2] > 0.1) beside(add, [B[2], f, L1, cv]); add('bins', [0, D - 1 - row - 5, 3, D - 1 - row]); add('court', [0, cv, 3, D - 1 - row - 5]); add('court', [3, cv, W, D - 1 - row]);
    if (row) { const k = Math.floor(W / 3.4); add('trailers', [0, D - 1 - row, W, D - 1], { n: k, along: 'u' }); } add('planting', [0, D - 1, W, D]); return share(place(p, B, 'back'), o);
  };

  // from wall to wall: trucks at doors on the sidewalk, or backed into bays inside; a yard behind, or a siding
  L.wall = (o, T, kind, rnd, way) => {
    const { W, D } = o, rail = T.rail, set = kind.storage ? 0 : 0, tail = rail ? Q.RAIL.deck + Q.RAIL.track : clamp(D * 0.09, 3, 5), B = [0, set, W, D - tail], truck = T.jp ? 'jp' : 'box', p = start(way, truck, T), add = adder(p.lot);
    const bays = rnd() < (kind.storage ? 0.9 : 0.6) && deep(B) > 24 ? (W > 40 ? 2 + Math.floor(rnd() * 2) : W > 26 && rnd() < 0.5 ? 2 : 1) : 0; p.inside = L.inside(W, deep(B), T, kind, { strip: 'end', bays, through: !!rail }, rnd); if (!p.inside) return null; const end = p.inside.areas.some((a) => a.strip === 2) ? W - p.inside.sd : W;
    if (bays) { for (const a of p.inside.areas) if (a.kind === 'bay') { const x = (a.rect[0] + a.rect[2]) / 2, t = K.TRUCKS[truck]; p.inside.doors.push({ x, y: 0, side: 'near', kind: 'bay', w: 3.4 }); p.stands.push([x - t.w / 2, 0.6, x + t.w / 2, 0.6 + t.l].map(r2)); } p.trucksIn = bays; }
    else if (!docks(p, p.inside.sd + 0.3, end - 0.2, truck, B, 'front', { mid: true, most: clamp(Math.round(W / 9), 1, 6) })) return null; else p.curb = true;
    if (rail) { add('rail dock', [0, B[3], W, B[3] + Q.RAIL.deck]); add('siding', [0, B[3] + Q.RAIL.deck, W, D]); const x0 = p.inside.sd + 3.4, k = Math.max(1, Math.round((end - x0) / 10)); for (let i = 0; i < k; i++) p.inside.doors.push({ x: x0 + ((end - x0) * (i + 0.5)) / k, y: deep(B), side: 'far', kind: 'cargo', w: 2.6 }); } else { add('bins', [W - 3, B[3], W, D]); add('back yard', [0, B[3], W - 3, D]); }
    return share(place(p, B, 'front'), o);
  };

  // a pier: trucks drive in at one end between the stacks, the water at both sides
  L.pier = (o, T, kind, rnd, way) => {
    const { W, D } = o, ap = clamp(W * 0.1, 3, 6), B = [ap, 0, W - ap, D - ap], w = wide(B), d = deep(B), p = start(way, 'box', T), add = adder(p.lot), areas = [], put = adder(areas), tw = 6.4, m = w * (0.42 + rnd() * 0.16), a = m - tw / 2, b = m + tw / 2, fd = clamp(d * 0.13, 4.4, 6), cw = 2.2, back = clamp(d * 0.12, 4, 6); if (a < 9.6 || w - b < 7) return null;
    const l = rooms(a, ['office', 'restrooms', 'break'], [], rnd), r = rooms(w - b, ['gear'], ['repair', 'cage', 'lockers', 'charging'], rnd); if (!l || !r) return null; let x = 0; for (const q of l) { put(q.kind, [x, 0, x + q.l, fd], { strip: 1, face: [0, 1] }); x += q.l; } x = b; for (const q of r) { put(q.kind, [x, 0, x + q.l, fd], { strip: 2, face: [0, 1] }); x += q.l; }
    put('truck way', [a, 0, b, d - back]); put('aisle', [0, fd, a, fd + cw]); put('aisle', [b, fd, w, fd + cw]); put('dock floor', [0, d - back, w, d], { back: true });
    for (const [x0, x1] of [[0, a], [b, w]]) { const h = d - back - fd - cw, n = clamp(Math.round(h / 14), 1, 3), ks = mixed(kind.stock, rnd); for (let i = 0; i < n; i++) put(ks[i % ks.length], [x0, fd + cw + (h * i) / n, x1, fd + cw + (h * (i + 1)) / n], { along: 'x' }); }
    const doors = [{ x: l[0].l / 2, y: 0, side: 'near', kind: 'front', w: 1 }, { x: m, y: 0, side: 'near', kind: 'bay', w: 4.4 }]; for (const s of ['left', 'right']) { doors.push({ x: s === 'left' ? 0 : w, y: fd + cw / 2, side: s, kind: 'steel', w: 1 }); } const k = Math.max(1, Math.round(w / 11)); for (let i = 0; i < k; i++) doors.push({ x: (w * (i + 0.5)) / k, y: d, side: 'far', kind: 'cargo', w: 2.8 });
    p.inside = { w: r2(w), d: r2(d), areas, up: null, doors, sd: fd, strip: 'pier' }; p.trucksIn = 1; p.stands.push([ap + m - 1.2, fd + 4, ap + m + 1.2, fd + 11.8].map(r2)); add('apron', [0, 0, ap, D]); add('apron', [W - ap, 0, W, D]); add('apron', [ap, D - ap, W - ap, D]); return share(place(p, B, 'front'), o);
  };

  // self-storage: rows of units with drives between, the office by the gate; the rows on the lot's line are its fence
  L.rows = (o, T, kind, rnd, way) => {
    const { W, D } = o, jp = T.jp, U = Q.UNIT, E = Q.EDGE, p = start(way, 'box', T), add = adder(p.lot), across = rnd() < 0.4, [S1, S2] = K.STALL, ow = clamp(W * 0.22, 5, 8), n = W < 36 ? 2 : 4, f = E + 6.5, gw = 6.2; p.truck = jp ? 'jp' : 'box';
    const cols = (len, open) => { let best = null; const lo = jp ? 2.4 : U.row[0], hi = jp ? 4.8 : U.row[1], blo = jp ? 4.8 : U.back[0], bhi = jp ? 7.2 : U.back[1], al = jp ? 5 : U.aisle[0], ah = jp ? 6 : U.aisle[1]; for (let k = 1; k < 12; k++) { const singles = open ? 1 : 2, dbl = open ? k - 1 : k - 1, mn = singles * lo + dbl * blo + k * al, mx = singles * hi + dbl * bhi + k * ah; if (len < mn - 0.01 || len > mx + 0.01) continue; const t = mx > mn ? (len - mn) / (mx - mn) : 0, c = { k, s: lo + (hi - lo) * t, b: blo + (bhi - blo) * t, a: al + (ah - al) * t, sc: rnd() }; if (!best || c.sc > best.sc) best = c; } return best; };
    const units = (r, along, dbl) => { const l = along === 'v' ? deep(r) : wide(r), pitch = [1.5, 2.4, 3.05][Math.floor(rnd() * 3)]; add('unit row', r, { along, back: dbl, n: Math.max(1, Math.round(l / pitch)) * (dbl ? 2 : 1) }); };
    const G = { a: r2(ow + n * S1 + 0.8), b: 0 }; G.b = r2(Math.min(W - 0.6, G.a + gw)); if (G.b - G.a < 5) return null; p.gate = G; street(add, W, G);
    const B = [0.6, E, ow, f]; add('planting', [0, E, 0.6, f]); p.building = B; add('stalls', [ow, E, ow + n * S1, E + S2], { n, along: 'u' }); add('drive', [ow, E + S2, ow + n * S1, f]); add('drive', [ow + n * S1, E, W, f]); p.doors.push({ at: [r2((ow + 0.6) / 2), r2(f)], out: [0, 1], kind: 'front', w: 1 });
    const v0 = f + 6.2; add('drive', [0, f, W, v0]);
    if (!across) { const c = cols(W, false); if (!c) return null; const loop = D - v0 > 26 && rnd() < 0.6, v1 = loop ? D - 5.8 : D; let u = 0; for (let i = 0; i <= c.k; i++) { const e = i === 0 || i === c.k, w = e ? c.s : c.b; units([u, v0, u + w, e ? D : v1], 'v', !e); u += w; if (i < c.k) { add('drive', [u, v0, u + c.a, loop ? v1 : D]); u += c.a; } } if (loop) add('drive', [c.s, v1, W - c.s, D]); }
    else { const c = cols(D - v0 + (jp ? 5 : U.aisle[0]), false), sd = 6.2; if (!c) return null; const c2 = fitRows(D - v0, jp, cols, rnd); if (!c2) return null; add('drive', [W - sd, v0, W, D]); let v = v0; for (const [t, h] of c2) { if (t) units([0, v, W - sd, v + h], 'u', t > 1); else add('drive', [0, v, W - sd, v + h]); v += h; } }
    p.inside = null; return share(p, o);
  };
  // rows across the lot: double rows, a drive before each, a single one at the back
  function fitRows(len, jp, cols, rnd) { const [bl, bh] = jp ? [4.8, 7.2] : Q.UNIT.back, [sl, sh] = jp ? [2.4, 4.8] : Q.UNIT.row, [al, ah] = jp ? [5, 6] : Q.UNIT.aisle, l = []; for (let k = 1; k < 12; k++) { const mn = k * bl + k * al + sl, mx = k * bh + k * ah + sh; if (len >= mn && len <= mx) l.push([k, (len - mn) / (mx - mn)]); } if (!l.length) return null; const [k, t] = l[Math.floor(rnd() * l.length)], out = []; for (let i = 0; i < k; i++) out.push([2, bl + (bh - bl) * t], [0, al + (ah - al) * t]); out.push([1, sl + (sh - sl) * t]); return out; }

  // ---------------------------------------------------------------- what is wrong with a plan
  L.check = (o, p) => {
    const out = [], { W, D } = o, say = (s) => out.push(s), B = p.building, tile = (l, w, d, name) => { let s = 0; for (const a of l) { const r = a.rect; s += area(r); if (r[0] < -0.03 || r[1] < -0.03 || r[2] > w + 0.03 || r[3] > d + 0.03) say(`${name}: ${a.kind} reaches outside`); } for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (over(l[i].rect, l[j].rect)) say(`${name}: ${l[i].kind} over ${l[j].kind}`); if (Math.abs(s - w * d) > w * d * 0.004 + 0.3) say(`${name}: ${r2(w * d - s)} m2 is nothing`); };
    tile(p.lot.concat([{ kind: 'building', rect: B }]), W, D, 'lot'); if (p.waste > Q.SPARE) say(`lot: ${Math.round(p.waste * 100)}% of it is grass`);
    // trucks and cars get where they stand, from the gate
    const drives = p.lot.filter((a) => (Q.AREAS[a.kind] || {}).drive).map((a) => a.rect);
    if (p.gate) {
      const g = [(p.gate.a + p.gate.b) / 2, 1.6], t = K.TRUCKS[p.truck];
      if (p.stands.length) { const m = p.stands.map((r) => K.mouth(r, p.stand, t.turn - 0.5)), lost = K.reach(W, D, drives, [], g, m, t.w + 0.4); if (lost.length) say(`lot: ${lost.length} of ${m.length} dock doors no truck gets to`); for (const r of p.stands) if (!drives.some((q) => over(r, q))) say('lot: a truck stands off the court'); for (const r of p.stands) for (const a of p.lot) if (!(Q.AREAS[a.kind] || {}).drive && over(r, a.rect, 0.1)) say(`lot: a truck stands on the ${a.kind}`); }
      const mouths = []; for (const a of p.lot) if (a.kind === 'stalls') { const r = a.rect, c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; mouths.push(a.along === 'u' ? [[c[0], r[1] - 1.6], [c[0], r[3] + 1.6]] : [[r[0] - 1.6, c[1]], [r[2] + 1.6, c[1]]]); } else if (a.kind === 'unit row') { const r = a.rect, c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; mouths.push(a.along === 'u' ? [[c[0], r[1] - 1.6], [c[0], r[3] + 1.6]] : [[r[0] - 1.6, c[1]], [r[2] + 1.6, c[1]]]); } else if (a.kind === 'trailers') { const r = a.rect; mouths.push([[(r[0] + r[2]) / 2, r[1] - 3], [0, 0]]); }
      const inside = (q) => q[0] > 0 && q[1] > 0 && q[0] < W && q[1] < D, l = [...new Set(mouths.flat().filter(inside))], lost = new Set(l.length ? K.reach(W, D, drives, [], g, l, 2.3) : []); if (mouths.some((m) => !m.some((q) => inside(q) && !lost.has(q)))) say('lot: a row no car gets to');
    }
    if (!p.inside) return out; const I = p.inside, isWay = (a) => (Q.AREAS[a.kind] || {}).way;
    for (const [l, name] of [[I.areas, 'floor'], [I.up, 'floor above']]) { if (!l) continue; tile(l, I.w, I.d, name);
      const ways = l.filter(isWay), seen = new Set([0]), q = [0]; while (q.length) { const i = q.pop(); ways.forEach((a, j) => { if (!seen.has(j) && touch(ways[i].rect, a.rect) > 1.2) { seen.add(j); q.push(j); } }); } if (seen.size < ways.length) say(`${name}: its ways do not join`);
      for (const a of l) { if (isWay(a)) continue; if (!ways.some((b) => touch(a.rect, b.rect) > 1.15)) say(`${name}: no way to the ${a.kind}`); if (Math.min(wide(a.rect), deep(a.rect)) < 2.2) say(`${name}: ${a.kind} is ${r2(Math.min(wide(a.rect), deep(a.rect)))} m wide`); if ((Q.AREAS[a.kind] || {}).stock) { const f = L.fit(a), s = f.reduce((x, k) => x + area(k.r), 0) / area(a.rect); if (s < 0.12) say(`${name}: ${a.kind} nearly bare`); for (const k of f) if (k.r[0] < a.rect[0] - 0.02 || k.r[1] < a.rect[1] - 0.02 || k.r[2] > a.rect[2] + 0.02 || k.r[3] > a.rect[3] + 0.02) say(`${name}: ${a.kind} racks reach outside`); } }
      const need = ['restrooms'].concat(l === I.areas ? ['break'] : []); for (const k of need) if (!l.some((a) => a.kind === k)) say(`${name}: no ${k}`); if (I.up && l.filter((a) => a.kind === 'stair').length < 2) say(`${name}: fewer than two stairs`); if (I.up && !l.some((a) => a.kind === 'lift')) say(`${name}: no lift`); }
    // every door stands in its own room's wall, and opens on ground outside
    for (const d of I.doors) { const e = 0.3, q = d.side === 'near' ? [d.x, e] : d.side === 'far' ? [d.x, I.d - e] : d.side === 'left' ? [e, d.y] : [I.w - e, d.y], a = I.areas.find((k) => q[0] >= k.rect[0] - 0.01 && q[0] <= k.rect[2] + 0.01 && q[1] >= k.rect[1] - 0.01 && q[1] <= k.rect[3] + 0.01); if (!a) { say(`${d.kind} door in no room`); continue; } const ok = d.kind === 'front' ? ['office', 'counter'].includes(a.kind) : d.kind === 'bay' ? ['bay', 'truck way'].includes(a.kind) : isWay(a); if (!ok) say(`${d.kind} door opens in the ${a.kind}`); }
    for (const d of p.doors) { const q = [d.at[0] + d.out[0] * 0.5, d.at[1] + d.out[1] * 0.5]; if (q[1] < 0) continue; const a = p.lot.find((k) => q[0] >= k.rect[0] - 0.01 && q[0] <= k.rect[2] + 0.01 && q[1] >= k.rect[1] - 0.01 && q[1] <= k.rect[3] + 0.01); if (!a || ['bins', 'stalls', 'planting', 'siding', 'unit row'].includes(a.kind)) say(`${d.kind} door opens on ${a ? a.kind : 'nothing'}`); if (p.stands.some((r) => !p.trucksIn && q[0] > r[0] && q[0] < r[2] && q[1] > r[1] && q[1] < r[3]) && !['dock', 'drive-in', 'bay'].includes(d.kind)) say(`a truck stands in front of the ${d.kind} door`); }
    if (!I.doors.some((d) => ['dock', 'drive-in', 'bay'].includes(d.kind))) say('no dock door'); if (I.doors.filter((d) => ['front', 'steel'].includes(d.kind)).length < 2) say('fewer than two ways out');
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
