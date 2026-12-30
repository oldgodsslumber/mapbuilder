/* Lays out a repair or trade shop, or a material yard: its lot, its building and its rooms together, so that a car
 * or a truck can get in at every door (what each kind has: js/trade-rules.js; courts and trucks: js/dock-rules.js).
 *   tradeCarve.carve({ W, D, type }, { seed, near: [sig] }) -> { kind, way, truck, lot: [{ kind, label, rect, n, along }], building: rect,
 *     gate: { a, b }, marks: [{ kind: 'scale', rect }], inside: { w, d, side, areas: [{ kind, label, rect, closed }], ups: [[areas] per floor above] },
 *     doors: [{ at: [u, v], out: [u, v], kind, w }], flipped, waste, sig, problems: [] }
 * W x D the lot (u along the street, v back from it); `lot` tiles it all but the building. inside: its own frame, the wall
 * with the big doors at the bottom (y 0), x along it; `areas` tile the floor. side: which wall of the building that is.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.tradeRules, K = MB.docks, L = (MB.tradeCarve = {});
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], area = (r) => wide(r) * deep(r), sum = (l) => l.reduce((a, b) => a + b, 0);
  const over = (a, b, e = 0.03) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  const mixed = (l, rnd) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const pick = (o, r) => { const k = Object.keys(o); let s = sum(k.map((q) => o[q])) * r; for (const q of k) { s -= o[q]; if (s <= 0) return q; } return k[k.length - 1]; };
  // the length two rects share along an edge, and its middle
  const share = (a, b) => { const x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return Math.abs(x) < 0.05 ? y : Math.abs(y) < 0.05 ? x : 0; };
  // cut a length into parts near the sizes asked for, all of it used
  const cut = (len, parts) => { const s = sum(parts), l = parts.map((p) => (p * len) / s); return l; };
  const between = (a, b, r) => a + (b - a) * r, LAND = 1.3;

  // ---- the floor -------------------------------------------------------------------------------------------------
  // K0: the kind; w along the wall with the big doors, d back from it. turned: people come in at the far
  // side from the big doors, so the counter is there. null if it does not fit
  const floor = (kind, w, d, T, floors, rnd, turned) => {
    const S = Q.KINDS[kind], out = [], doors = [], jp = !!T.jp, add = (k, label, rect, closed) => { out.push({ kind: k, label, rect: rect.map(r2), closed: !!closed }); return out[out.length - 1]; };
    let sw = 0, stair = null, walk = null, end = null;
    if (S.cars === 'row') { const n = Math.floor(w / between(2.8, 3.5, rnd())), b = w / n; for (let i = 0; i < n; i++) { add('bay', 'Garage', [i * b, 0, (i + 1) * b, d], true); doors.push({ x: (i + 0.5) * b, w: 2.5, kind: 'bay' }); } return { areas: out, doors, stair, walk }; }
    // the rooms down the left side
    sw = jp || w < 9.5 ? between(2.1, 2.6, rnd()) : between(2.7, Math.min(4.3, w * 0.3), rnd());
    // (a stair people can walk up: a shaft doubling back on itself, with a small open hall at its door, in a wide shop)
    const big = floors > 1 && !jp && T.up !== 'home' && w >= 9.5 && MB.stairShape ? MB.stairShape.shaftSize('stairwell', T.fh || 4, 1) : null, way = big && d >= big[1] + 8.6; if (way) sw = Math.max(sw, big[0] + 0.32);
    const need = [], F = S.rooms.front; need.push({ label: F[0], kind: 'counter', d: between(F[1], F[2], rnd()), closed: true });
    if (floors > 1) need.push({ label: 'Stairs', kind: 'stair', d: way ? big[1] + 0.32 + LAND : sw >= 2.6 ? 2.8 : 3.2 });
    need.push({ label: 'Restroom', kind: 'restrooms', d: between(1.4, 1.9, rnd()), closed: true });
    for (const [label, lo, hi] of mixed(S.rooms.more, rnd)) if (sum(need.map((q) => q.d)) + lo <= d) need.push({ label, kind: /Paint|Chemical|Oil|Compressor|Resin|resin|Ink|Dust/.test(label) ? 'cage' : /Office|office|Crew|Break/.test(label) ? 'office' : 'gear', d: between(lo, hi, rnd()), closed: true });
    let tot = sum(need.map((q) => q.d)); if (tot - 1.6 > d) return null;
    const inner = mixed(need.slice(1), rnd), order = turned ? [...inner, need[0]] : [need[0], ...inner], fixed = sum(order.filter((q) => /stair|restrooms/.test(q.kind)).map((q) => q.d)), flex = order.filter((q) => !/stair|restrooms/.test(q.kind)), k = (d - fixed) / sum(flex.map((q) => q.d));
    let y = 0; for (const q of order) { const h = /stair|restrooms/.test(q.kind) ? q.d : q.d * k; if (way && q.kind === 'stair') { const up = y + h / 2 < d / 2, m = up ? y + h - LAND : y + LAND; end = add('aisle', 'Stair hall', up ? [0, m, sw, y + h] : [0, y, sw, m]).rect; stair = add('stair', q.label, up ? [0, y, sw, m] : [0, m, sw, y + h]).rect; y += h; continue; } const a = add(q.kind, q.label, [0, y, sw, y + h], q.closed); if (q.kind === 'stair') stair = a.rect; y += h; }
    if (deep(out.filter((a) => a.kind === 'counter')[0].rect) < 1.9) return null; walk = sw / 2;
    const mw = w - sw;
    if (S.cars) return cars(S, sw, mw, w, d, jp, rnd, add, doors) ? { areas: out, doors, stair, walk, end } : null;
    return shop(S, kind, sw, mw, w, d, jp, rnd, add, doors) ? { areas: out, doors, stair, walk, end } : null;
  };

  const benches = (S, x0, x1, y0, y1, add, rnd, half) => { // a band at the back, shared out
    const all = half == null ? S.back : S.back.filter((_, i) => i % 2 === half), n = Math.max(x1 - x0 >= 4.6 && all.length > 1 ? 2 : 1, Math.min(all.length, Math.round((x1 - x0) / between(3, 5, rnd())))), l = mixed(all, rnd), ws = cut(x1 - x0, Array.from({ length: n }, () => between(0.8, 1.3, rnd()))); let x = x0;
    for (let i = 0; i < n; i++) { add('repair', l[i], [x, y0, x + ws[i], y1]); x += ws[i]; }
  };
  const cars = (S, x0, mw, w, d, jp, rnd, add, doors) => {
    const big = S.cars === 'big', B = big ? Q.BIG : Q.BAY, lo = jp && !big ? 3.1 : big ? B.w[0] - 0.4 : 3.3, name = big ? 'Service bay' : S.booth ? 'Body bay' : 'Lift bay';
    // down the middle: one door, a way in, bays to one side or both
    const two = mw >= Q.AISLE + 2 * 5.2, one = mw >= Q.AISLE + 5.2;
    if (!big && one && d >= (S.booth ? 16.5 : 11) && rnd() < 0.5) {
      const sides = two && rnd() < 0.7 ? 2 : 1, extra = mw - Q.AISLE - sides * 5.2, dep = 5.2 + Math.min(1.4, (extra * 0.6) / sides), way = mw - sides * dep; if (way > 8.4) return false;
      const left = sides === 2 || rnd() < 0.5, back = !S.booth && d >= 13 && rnd() < 0.7 ? between(2, Math.min(4, d - 10.5), rnd()) : 0, y1 = d - back, xs = left ? x0 + dep : x0;
      const yb = S.booth ? d - Q.BOOTH.d : y1; add('truck way', 'Way in', [xs, 0, xs + way, yb]); if (S.booth) { const bx = xs + 4.5; add('booth', 'Paint booth', [xs, yb, bx, d], true); add('repair', 'Masking and drying', [bx, yb, xs + way, d]); } doors.push({ x: xs + way / 2, w: 4, kind: 'bay' });
      const cols = []; if (left) cols.push([x0, x0 + dep]); if (sides === 2 || !left) cols.push([xs + way, w]);
      cols.forEach(([a, b], c) => { const n = Math.max(1, Math.floor(yb / between(3.3, 3.9, rnd()))), bw = yb / n; for (let i = 0; i < n; i++) add('bay', name, [a, i * bw, b, (i + 1) * bw]); if (S.booth) { add('repair', S.back[c * 2], [a, yb, b, yb + 4]); add('repair', S.back[c * 2 + 1], [a, yb + 4, b, d]); } });
      if (back) benches(S, x0, w, y1, d, add, rnd); return true;
    }
    // doors across the front; where it is deep, a second car behind the first
    let bc = S.booth ? Math.max(4, Math.min(4.6, mw * 0.5)) : 0; const rest = mw - bc, can = []; for (let n = 1; n < 12; n++) { const b = rest / n; if (b >= lo && b <= (n === 1 ? 6.4 : B.w[1] + 0.5)) can.push(n); } if (!can.length) return false;
    const n = can[Math.floor(rnd() * can.length)], bw = rest / n; let bd = between(jp ? 5.4 : B.d[0], B.d[1], rnd()), rem = d - bd, ranks = 1; if (d < bd - 0.01 || rem < 1.7) { if (d < (jp ? 5.4 : 5.8) || d > B.d[1] + 2) return false; bd = d; rem = 0; }
    while (ranks < 2 && (rem >= bd + 1.8 || (rem >= bd && rem < bd + 0.6)) && (rnd() < 0.8 || rem > 6.5)) { ranks++; rem -= bd; } if (rem < 1.7) { bd += rem / ranks; rem = 0; if (bd > B.d[1] + 1.2) return false; } const flat = d - rem;
    for (let i = 0; i < n; i++) { for (let j = 0; j < ranks; j++) add('bay', j ? (big ? 'Second machine' : 'Second car') : name, [x0 + i * bw, j * bd, x0 + (i + 1) * bw, (j + 1) * bd]); doors.push({ x: x0 + (i + 0.5) * bw, w: Math.min(big ? 4.4 : 3.2, bw - 0.5), kind: 'bay' }); }
    if (bc) { const a = w - bc, bb = Math.min(8.4, flat); if (flat < 7.4) return false; if (flat - bb >= 5.2) { add('bay', 'Prep bay', [a, 0, w, flat - bb]); add('booth', 'Paint booth', [a, flat - bb, w, flat], true); } else add('booth', 'Paint booth', [a, 0, w, flat], true); if (flat - bb < 5.2 && flat > 11.5) return false; doors.push({ x: a + bc / 2, w: 3.2, kind: 'bay' }); }
    if (rem > 6.5) { const h = rem * between(0.4, 0.6, rnd()); benches(S, x0, w, flat, flat + h, add, rnd, 0); benches(S, x0, w, flat + h, d, add, rnd, 1); } else if (rem) benches(S, x0, w, flat, d, add, rnd); return true;
  };
  const shop = (S, kind, x0, mw, w, d, jp, rnd, add, doors) => {
    const boats = S.boats, lw = boats ? between(4.4, 5.4, rnd()) : jp ? between(2.9, 3.4, rnd()) : between(3.4, 4.4, rnd()), ld = Math.min(boats ? between(8, 11, rnd()) : jp ? between(3, 4.6, rnd()) : between(4.8, 6.6, rnd()), d * (boats ? 1 : 0.5)), a = between(Q.PATH[0], Q.PATH[1], rnd()) - (jp ? 0.3 : 0), slots = [], bay = boats ? 'Boat bay' : 'Loading bay';
    if (mw < lw - 0.4) return false; const put = (r) => slots.push(r), door = (x0b, x1b) => doors.push({ x: (x0b + x1b) / 2, w: Math.min(boats ? 4.4 : jp ? 2.8 : 3.4, x1b - x0b - 0.4), kind: 'bay' });
    const each = (mw * d * 0.86 - lw * ld) / Math.max(2, S.floor.length - (boats ? 1 : 0)), one2 = () => Math.max(between(9, 18, rnd()), each * between(0.95, 1.3, rnd())); // (m2 for one kind of work)
    const colcut = (r) => { const h = deep(r), c = wide(r), n = Math.max(1, Math.round(h / Math.max(2.5, one2() / c))); let y = r[1]; for (const q of cut(h, Array.from({ length: n }, () => between(0.8, 1.3, rnd())))) { put([r[0], y, r[2], y + q]); y += q; } };
    const rowcut = (r) => { const h = deep(r), c = wide(r), n = Math.max(1, Math.round(c / Math.max(2.5, one2() / h))); let x = r[0]; for (const q of cut(c, Array.from({ length: n }, () => between(0.8, 1.3, rnd())))) { put([x, r[1], x + q, r[3]]); x += q; } };
    if (mw >= 5.6 && rnd() < 0.5) { // bands across
      let front = ld, rest = d - front - a; if (rest < 1.8) return false; const more = rest > 7.2, x1 = mw - lw < 2.4 ? w : x0 + lw + (boats && mw > lw * 2 + 2.4 && rnd() < 0.5 ? lw : 0), right = rnd() < 0.5 && x1 < w, L0 = right ? w - (x1 - x0) : x0, L1 = right ? w : x1;
      const nb = Math.round((L1 - L0) / lw) || 1; for (let i = 0; i < nb; i++) { const q = (L1 - L0) / nb; add('bay', bay, [L0 + i * q, 0, L0 + (i + 1) * q, front]); door(L0 + i * q, L0 + (i + 1) * q); }
      if (x1 < w) rowcut(right ? [x0, 0, L0, front] : [L1, 0, w, front]);
      add('aisle', 'Way through', [x0, front, w, front + a]);
      if (!more) rowcut([x0, front + a, w, d]); else { const b = (rest - a) / 3; if (rest - a > 10.5 || b >= 2.1) { const m = [b, b, b]; let y = front + a; rowcut([x0, y, w, y + m[0]]); y += m[0]; rowcut([x0, y, w, y + b]); add('aisle', 'Way through', [x0, y + b, w, y + b + a]); rowcut([x0, y + b + a, w, d]); } else { const h = (rest - a) / 2; rowcut([x0, front + a, w, front + a + h]); add('aisle', 'Way through', [x0, front + a + h, w, front + 2 * a + h]); rowcut([x0, front + 2 * a + h, w, d]); } }
      // (three bands, two paths: the middle two share neither, so each of them opens on one)
    } else { // columns, with ways between them running back
      const pats = [['a', 'c'], ['c', 'a', 'c'], ['a', 'c', 'c', 'a', 'c'], ['c', 'a', 'c', 'c', 'a', 'c'], ['a', 'c', 'c', 'a', 'c', 'c', 'a']].filter((p) => { const n = p.filter((q) => q === 'c').length, c = (mw - (p.length - n) * a) / n; return c >= (jp ? 1.9 : 2.2) && c <= 6.8; }); if (!pats.length) return false;
      const p = pats[Math.floor(rnd() * pats.length)], n = p.filter((q) => q === 'c').length, c = (mw - (p.length - n) * a) / n, xs = [x0]; for (const q of p) xs.push(xs[xs.length - 1] + (q === 'a' ? a : c));
      // the loading bay takes the front of as many of them as it needs, one of them a way through
      const can = []; for (let i = 0; i < p.length; i++) for (let j = i; j < p.length; j++) { const wd = xs[j + 1] - xs[i]; if (wd >= lw - 0.3 && wd <= lw * 2 && p.slice(i, j + 1).includes('a')) can.push([i, j, wd]); } if (!can.length) return false; can.sort((q, s) => q[2] - s[2]);
      const [i0, j0] = can[Math.floor(rnd() * Math.min(can.length, 3))]; add('bay', bay, [xs[i0], 0, xs[j0 + 1], ld]); door(xs[i0], Math.min(xs[j0 + 1], xs[i0] + lw * 1.4));
      p.forEach((q, i) => { const r = [xs[i], i >= i0 && i <= j0 ? ld : 0, xs[i + 1], d]; if (deep(r) < 0.5) return; if (q === 'a') add('aisle', 'Way through', r); else colcut(r); });
    }
    // which work goes where: the two it must have, then the rest by chance; big work in the big places
    let list = S.floor.filter((q) => !(boats && q.label === 'Boat bay')); const must = list.slice(0, 2), more = mixed(list.slice(2), rnd).filter((q) => rnd() < q.odds + 0.25); list = [...must, ...more]; while (list.length < slots.length) list.push(...mixed(S.floor.filter((q) => !q.closed && !(boats && q.label === 'Boat bay')), rnd)); if (slots.length < 2) return false;
    list = list.slice(0, slots.length).sort((p, q) => q.least - p.least); const by = slots.slice().sort((p, q) => area(q) - area(p));
    by.forEach((r, i) => { const q = list[i]; add(q.closed ? 'workroom' : /rack|stack|Stack|stock|store|Finished|bins/i.test(q.label) ? 'floorstock' : 'repair', q.label, r, q.closed); }); return true;
  };

  // ---- the floors above ------------------------------------------------------------------------------------------
  // rooms deeper than a room is: closed ones keep to the hall, what is behind them belongs to the open floor beside them
  const deepRooms = (l, sw, h0, h1, d, OPEN, how) => {
    for (const [y0, y1] of [[0, h0], [h1, d]]) { const row = l.filter((a) => a.rect[0] > sw - 0.03 && a.rect[1] > y0 - 0.03 && a.rect[3] < y1 + 0.03 && a.kind !== 'aisle').sort((a, b) => a.rect[0] - b.rect[0]), up = y0 === 0; if (!row.length) continue; const open = (a) => { a.closed = false; if (/office|break/.test(a.kind) || /^Small/.test(a.label)) [a.kind, a.label] = OPEN; };
      for (const a of row) if (!a.closed) open(a); if (y1 - y0 < 7) continue; if (!row.some((a) => !a.closed)) open(row[0]);
      const back = new Set(); for (let more = true; more; ) { more = false; row.forEach((a, i) => { if (!a.closed || back.has(a) || ![row[i - 1], row[i + 1]].some((b) => b && (!b.closed || back.has(b)))) return; back.add(a); more = true; const D = r2(Math.min(5.4, (y1 - y0) * 0.55)), r = a.rect, m = r2(up ? y1 - D : y0 + D); l.push({ kind: 'floorstock', label: how === 'studio' ? 'Materials' : 'Long-term store', rect: up ? [r[0], r[1], r[2], m] : [r[0], m, r[2], r[3]], closed: false }); a.rect = up ? [r[0], m, r[2], r[3]] : [r[0], r[1], r[2], m]; }); } }
  };
  // (end: the small hall at the stair's door, before or behind it)
  const above = (w, d, stair, how, floors, jp, rnd, end) => {
    const out = []; for (let f = 1; f < floors; f++) {
      const l = [], add = (kind, label, r, closed) => l.push({ kind, label, rect: r.map(r2), closed: !!closed }), H = end ? LAND : Q.HALL, sw = stair[2], s0 = end ? Math.min(stair[1], end[1]) : stair[1], s1 = end ? Math.max(stair[3], end[3]) : stair[3]; add('stair', 'Stairs', stair); if (end) add('aisle', 'Stair hall', end);
      const rooms = how === 'home' ? (f === 1 ? [['Living and kitchen', 'break', 0], ['Bedroom', 'office', 1], [jp ? 'Tatami room' : 'Second bedroom', 'office', 1]] : [['Bedroom', 'office', 1], [jp ? 'Tatami room' : 'Bedroom', 'office', 1], ['Study', 'office', 1]]) : how === 'studio' ? [['Studio', 'workroom', 0], ['Office', 'office', 1], ['Small studio', 'workroom', 1]] : [['Stock', 'floorstock', 0], ['Office', 'office', 1], ['Second workroom', 'workroom', 0], ['Break room', 'break', 1], ['Sorting and packing', 'repair', 0], ['Design office', 'office', 1], ['Meeting room', 'office', 1], ['Long-term store', 'floorstock', 0]];
      if (how === 'home' && w - sw - H > 6.8) rooms.splice(1, 9, ['Bedroom', 'office', 1], [jp ? 'Tatami room' : 'Family room', 'office', 1], ['Roof terrace', 'planting', 0], ['Second bedroom', 'office', 1], ['Laundry and drying', 'restrooms', 1], ['Study', 'office', 1]);
      const small = how === 'home' ? [['Bath', 'restrooms'], ['Toilet', 'restrooms'], ['Closet', 'gear']] : [['Restroom', 'restrooms'], ['Supplies', 'gear'], ['Records', 'gear']];
      let c = 0; const next = () => { const q = rooms[c < rooms.length ? c : 1 + ((c - 1) % (rooms.length - 1))]; c++; return q; }, piece = (y0, y1) => { let v = y0; if (y1 - y0 < 0.05) return true; if (y1 - y0 < 1.05) return false; while (y1 - v > 0.05) { const L1 = y1 - v; if (L1 >= 3.2 && (!small.length || L1 < 5)) { const q = how === 'home' ? [home2.shift() || 'Bedroom', 'office'] :  [home2.shift() || 'Records', 'gear']; const h = L1 > 7 ? L1 / 2 : L1; add(q[1], q[0], [0, v, sw, v + h], true); v += h; } else { const q = small.shift() || (how === 'home' ? ['Closet', 'gear'] : ['Supplies', 'gear']), h = L1 < 3.2 ? L1 : 1.8; add(q[1], q[0], [0, v, sw, v + h], true); v += h; } } return true; }, home2 = how === 'home' ? ['Small bedroom', 'Study', 'Closet'] : how === 'studio' ? ['Storage', 'Materials', 'Costumes and props'] : ['Records', 'Drafting', 'Samples'];
      const mw = w - sw - H;
      if (mw <= 6.8) { add('aisle', 'Hall', [sw, 0, sw + H, d]); if (!piece(0, s0)) return null; if (!piece(s1, d)) return null; const n = Math.max(1, Math.min(rooms.length, Math.round(d / between(3.4, 4.6, rnd())))), hs = cut(d, Array.from({ length: n }, (_, i) => (i ? 1 : 1.35) * between(0.9, 1.15, rnd()))); let y = 0; for (const h of hs) { const q = next(); add(q[1], q[0], [sw + H, y, w, y + h], q[2]); y += h; } } else {
        // a wide floor: the hall runs across from the stairs, rooms before and behind it
        const e0 = end ? end[1] : s0, row = (x0, x1, y0, y1) => { if (y1 - y0 < 0.05) return true; if (y1 - y0 < 2.3) return false; const n = Math.max(1, Math.round((x1 - x0) / between(4, 6.5, rnd()))); let x = x0; for (const q of cut(x1 - x0, Array.from({ length: n }, () => between(0.85, 1.2, rnd())))) { const m = next(); add(m[1], m[0], [x, y0, x + q, y1], m[2]); x += q; } return true; };
        add('aisle', 'Hall', [sw, e0, w, e0 + H]); if (e0 > 0.05 && !row(sw, w, 0, e0)) return null; const beside = (y) => { l.find((q) => !/aisle|stair/.test(q.kind) && Math.abs(q.rect[0] - r2(sw)) < 0.03 && q.rect[1] < y && q.rect[3] > y).closed = false; }, OPEN = how === 'studio' ? ['workroom', 'Second studio'] : ['floorstock', 'Stock'];
        if (end && s0 > 0.05) { if (s0 < 1.2) return null; if (end[1] > stair[1]) { add('gear', how === 'home' ? 'Dressing room' : 'Records', [0, 0, sw, s0], true); beside(s0 / 2); } else { const h = s0 > 4 ? 2.2 : s0; if (h < s0) { add('gear', how === 'home' ? 'Dressing room' : 'Records', [0, 0, sw, s0 - h], true); beside((s0 - h) / 2); } add('restrooms', how === 'home' ? 'Bath' : 'Restroom', [0, s0 - h, sw, s0], true); } } else if (s0 > 0.05) { if (s0 < 2.3) return null; const h = s0 > 4 ? 2.2 : s0; if (h < s0) add('gear', how === 'home' ? 'Dressing room' : 'Records', [0, 0, sw, s0 - h], true); add('restrooms', how === 'home' ? 'Bath' : 'Restroom', [0, s0 - h, sw, s0], true); l.find((q) => Math.abs(q.rect[0] - sw) < 0.03 && q.rect[1] === 0).closed = false; }
        if (d - e0 - H < 2.3 || !row(sw, w, e0 + H, d)) return null; if (end && d - s1 > 0.05) { const L1 = d - s1; if (L1 < 1.2) return null; if (end[1] < stair[1]) { add('gear', how === 'home' ? 'Closet' : 'Supplies', [0, s1, sw, d], true); beside(d - L1 / 2); } else { const h = L1 > 4 ? 2.2 : L1; add('restrooms', how === 'home' ? 'Bath' : 'Restroom', [0, s1, sw, s1 + h], true); if (h < L1) { add('gear', how === 'home' ? 'Closet' : 'Supplies', [0, s1 + h, sw, d], true); beside(d - (L1 - h) / 2); } } }
        if (end) deepRooms(l, sw, e0, e0 + H, d, OPEN, how); else if (d - s1 > 0.05) { if (d - s1 < 0.8) return null; add('gear', how === 'home' ? 'Closet' : 'Supplies', [0, s1, sw, d], true); l.filter((q) => Math.abs(q.rect[0] - sw) < 0.03 && Math.abs(q.rect[3] - r2(d)) < 0.03)[0].closed = false; }
      }
      out.push(l);
    } return out;
  };
  // every closed room on the open floor, and all the open floor one place. from: the areas you come in by
  // (a room with a door wants 1.15 m of wall for it; nothing opens off the stairs but a hall or open floor)
  const shut = (a) => a.closed || a.kind === 'stair', joined = (l, from) => { const seen = new Set(from), q = [...from]; for (let i = 0; i < q.length; i++) for (const b of l) if (!seen.has(b) && share(q[i].rect, b.rect) >= (shut(q[i]) || shut(b) ? 1.15 : 0.85) && !(shut(q[i]) && shut(b)) && !(q[i].closed && !from.includes(q[i]))) { seen.add(b); q.push(b); } return l.filter((b) => !seen.has(b)); };

  // ---- the lot ---------------------------------------------------------------------------------------------------
  const lay = (o, T, way, rnd) => {
    const { W, D } = o, S = Q.KINDS[T.kind], lot = [], marks = [], items = [], jp = !!T.jp, big = S.cars === 'big' || S.boats, add = (kind, label, rect, x) => { if (wide(rect) < 0.02 || deep(rect) < 0.02) return null; const a = Object.assign({ kind, label, rect: rect.map(r2) }, x); lot.push(a); return a; };
    const turn = big ? 8 : S.cars ? 6.4 : jp ? 5.6 : 6.4, [w0, w1] = T.w, [d0, d1] = T.d, stalls = (rect, along, label) => { const s = K.stalls(rect, along); return add('stalls', label || (S.cars && S.cars !== 'row' ? 'Cars waiting' : 'Parking'), rect, { n: s.n, along }); };
    const behind = (r, way2) => { // way2: 'u' a drive beside it, 'v' a court along its side, '' on foot only
      if (deep(r) < 0.3) return; const y = (S.yard || []).filter((q) => way2 || !/Cars|cars|Tow|Machines|Trailers|Boats/.test(q)); if (area(r) < 7 || deep(r) < 1.5 || !y.length) return add(deep(r) < 1.5 ? 'side way' : 'back yard', deep(r) < 1.5 ? 'Way behind' : 'Back yard', r);
      const up = way2 === 'v', len = up ? deep(r) : wide(r), n = Math.min(y.length, Math.max(1, Math.round(len / 6))), l = mixed(y, rnd), c = cut(len, Array.from({ length: n }, () => between(0.8, 1.3, rnd()))); let p = up ? r[1] : r[0]; for (let i = 0; i < n; i++) { const q = up ? [r[0], p, r[2], p + c[i]] : [p, r[1], p + c[i], r[3]]; p += c[i]; if (/Cars waiting|Tow pound|Finished cars/.test(l[i]) && up) stalls(q, 'v', l[i]); else add('yard', l[i], q); } };
    let B, side = 'front', gate, front = 0, truck = jp ? 'jp' : 'box', yards = null;
    if (way === 'wall') {
      let bw = Math.min(W, w1); if (W - bw < 0.9) bw = W; if (bw < w0 || bw > w1 + 1 || W - bw > 5) return null; const rm = rnd() < 0.3 ? 1 : 1.6, most = Math.min(d1 + 1, D - rm); if (most < d0) return null;
      front = D - most > 6.4 && rnd() < 0.7 ? Math.min(D - d0 - rm, between(5.4, 6.6, rnd())) : rnd() < 0.5 ? 0 : Math.min(1, Math.max(0, D - d0 - rm)); let bd = Math.min(most, D - rm - front); bd = Math.max(d0, bd - (rnd() < 0.4 ? rnd() * 3 : 0)); B = [0, front, bw, front + bd];
      if (front > 0.02) add(front > 4 ? 'court' : 'walk', front > 4 ? 'Forecourt' : 'Doorstep', [0, 0, bw, front]); const sideW = W - bw; if (sideW > 0.02) { add(sideW >= 2.6 ? 'drive' : 'side way', sideW >= 2.6 ? 'Way to the yard' : 'Side way', [bw, 0, W, D]); } behind([0, B[3], bw, D]); gate = { a: 0, b: bw };
    } else if (way === 'court') {
      const sy = W >= 14 && rnd() < 0.5 ? 1.1 : 0; let bw = Math.min(W - sy, w1); if (bw < w0) return null; if (W - bw < 0.9) bw = W; const rear = rnd() < 0.4 ? 0 : between(1, 3.5, rnd()), e = jp ? 0.6 : 1, least = e + turn + (jp ? 2.7 : 5.4); let bd = Math.min(d1, D - rear - least); if (bd < d0) return null; bd = Math.max(d0, bd - (rnd() < 0.5 ? rnd() * 3 : 0)); const fy = Math.min(D - rear - bd, 18); bd = Math.min(d1 + 1, D - rear - fy); B = [0, fy, bw, fy + bd]; if (W < 5.5 + 5.4) return null;
      add('planting', 'Planting', [0, 0, 5.5, e]); const both = W >= 5.5 * 2 + (jp ? 5.6 : 6.4), gR = both ? W - 5.5 : W; if (both) { add('planting', 'Planting', [gR, 0, W, e]); if (S.boats && jp) add('yard', 'Boats on stands', [gR, e, W, fy - turn]); else stalls([gR, e, W, fy - turn], 'v'); add('court', 'Court', [gR, fy - turn, W, fy]); }
      stalls([0, e, 5.5, fy - turn], 'v'); add('court', 'Court', [0, fy - turn, 5.5, fy]); add('court', 'Court', [5.5, 0, gR, fy]); gate = { a: 5.5, b: gR }; if (gR - 5.5 > 13) return null;
      if (W - bw > 0.02) add(W - bw >= 2.6 ? 'drive' : 'side way', W - bw >= 2.6 ? 'Way to the yard' : 'Side way', [bw, fy, W, D]); behind([0, B[3], bw, D]);
    } else if (way === 'side') {
      side = 'right'; const e = rnd() < 0.5 ? 0 : between(0.8, 2.4, rnd()), rear = S.cars === 'row' ? pick({ 0: 1, 3: 1, 5.5: 1, 8: 1 }, rnd()) * 1 : rnd() < 0.5 ? 0 : between(1, 3, rnd()), nose = rnd() < 0.5 ? 5.5 : 2.4, tight = W - turn < d0 ? 0 : 1; if (!tight) return null; let bd = Math.min(d1, W - turn), c = W - bd; if (c - nose >= turn - 0.6 && rnd() < 0.8) c = W - bd; else if (W - turn - nose >= d0) { bd = Math.min(bd, W - turn - nose); c = W - bd; }
      const row = c - turn >= nose - 0.01 ? nose : c - turn >= 2.4 ? 2.4 : 0; if (c - row > 10) return null; let bl = Math.min(S.cars === 'row' ? w1 : w1 * 1.35, D - e - rear); if (bl < w0) return null; B = [0, e, bd, e + bl];
      if (e) add('planting', 'Planting', [0, 0, bd, e]); behind([0, B[3], bd, D], 'v'); const xe = W - row, end = D >= 24 && c - row >= 5.4 && rnd() < 0.6 && S.cars !== 'row' ? 5.5 : 0;
      if (row) { add('planting', 'Planting', [xe, 0, W, 1]); if (row === 2.4) { const n = Math.floor((D - 1) / 6); add('stalls', 'Cars along the fence', [xe, 1, W, D], { n, along: 'v' }); } else if (S.boats && jp) { const m = r2(1 + (D - 1) * 0.6); add('yard', 'Boats on stands', [xe, 1, W, m]); stalls([xe, m, W, D], 'v'); } else stalls([xe, 1, W, D], 'v'); }
      if (end) stalls([bd, D - end, xe, D], 'u'); add('court', 'Court', [bd, 0, xe, D - end]); gate = { a: bd, b: xe }; if (end && B[3] > D - end + 2.2 && S.cars) return null;
    } else { // a yard
      const Y = Q.YARDS[T.yard]; if (D >= 58 && W >= 38) truck = 'rig'; const La = truck === 'rig' ? Q.LANE.rig : jp ? Q.LANE.jp : W < 19 ? Q.LANE.small : Q.LANE.box, e = W < 16 ? 0.6 : 1.2, cl = truck === 'rig' ? 5 : Q.ROW[0], ch = Q.ROW[1];
      const stallsFront = D >= 40 && rnd() < (big || S.cars ? 1 : 0.6), c0 = W - La - w0 > cl && (rnd() < 0.7 || W - La > w1) ? between(cl, Math.min(ch, W - La - w0), rnd()) : 0, xL = W - La - c0; if (xL < w0) return null;
      let bw = Math.min(xL, w1), left = xL - bw; if (left < 0.9) { bw = xL; left = 0; } else if (left < cl) { left = Math.min(xL - w0, rnd() < 0.5 ? 1 : cl); if (left < 0.9) return null; bw = xL - left; } else if (left > 32) return null; if (bw > w1 + 1) return null;
      const v0 = stallsFront ? e + 5.5 + turn : e + (rnd() < 0.5 ? 0 : 1.5), room = D - v0 - La - cl; let bd = Math.min(d1, room); if (bd < d0) return null; bd = between(d0, bd, rnd()); const v1 = v0 + bd; B = [left, v0, xL, v1];
      add('planting', 'Planting', [0, 0, xL, e]); if (stallsFront) { stalls([0, e, xL, e + 5.5], 'u', T.yard === 'road' ? 'Crew cars' : 'Customers'); add('court', 'Front court', [0, e + 5.5, xL, v0]); } else if (v0 > e) add('planting', 'Planting', [0, e, xL, v0]);
      side = (S.cars || S.floor) && (!stallsFront || rnd() < 0.5) ? 'back' : 'front'; const rows = [];
      if (left > 2) rows.push([[0, v0, left, v1], 'u', 1]); else if (left) add('side way', 'Side way', [0, v0, left, v1]); if (c0) { add('planting', 'Planting', [W - c0, 0, W, e]); rows.push([[W - c0, e, W, D], 'v', 0]); }
      // behind the shop: rows across, or rows running back
      const R = D - v1, ways = []; for (let n = 0; n < 5; n++) { const c = (R - (n + 1) * La) / (2 * n + 1); if (c >= cl && c <= ch) ways.push(['across', n, c]); }
      for (let n = 0; n < 5; n++) for (const x of [0, 1]) { const c = (xL - n * La) / (2 * n + x); if (n + x && c >= cl && c <= ch && R - La >= 7) ways.push(['along', n, c, x]); } if (!ways.length) return null;
      const m = ways[Math.floor(rnd() * ways.length)], c = m[2]; add('drive', 'Yard lane', [0, v1, xL, v1 + La]);
      if (m[0] === 'across') { let v = v1 + La; const top = D - c; rows.push([[0, top, xL + La, D], 'u', 1]); add('drive', 'Yard lane', [xL, 0, xL + La, top]); for (let i = 0; i < m[1]; i++) { rows.push([[0, v, xL, v + c], 'u', 1], [[0, v + c, xL, v + 2 * c], 'u', 1]); v += 2 * c; add('drive', 'Yard lane', [0, v, xL, v + La]); v += La; } } else {
        add('drive', 'Yard lane', [xL, 0, xL + La, D]); let x = xL; const y = v1 + La; for (let i = 0; i < m[1]; i++) { rows.push([[x - c, y, x, D], 'v', 1], [[x - 2 * c, y, x - c, D], 'v', 1]); x -= 2 * c; add('drive', 'Yard lane', [x - La, y, x, D]); x -= La; } if (m[3]) rows.push([[x - c, y, x, D], 'v', 1]); }
      gate = { a: xL, b: xL + La }; if (!fill(rows, Y, T, W, D, stallsFront, add, items, rnd)) return null; yards = m[0] + m[1] + (m[3] || 0) + (c0 ? 'c' : '') + (left > 2 ? 'l' : '') + (stallsFront ? 's' : '');
      if (Y.scale && La >= 5) { const len = Math.min(Q.SCALE.l[1], v1 - 2); if (len >= Q.SCALE.l[0]) marks.push({ kind: 'scale', label: 'Truck scale', rect: [xL + (La - Q.SCALE.w) / 2, 2, xL + (La + Q.SCALE.w) / 2, 2 + len].map(r2) }); }
    }
    return { B: B.map(r2), side, gate, lot, marks, items, truck, front, sub: yards || (side + (front > 4 ? 'f' : '') + lot.filter((a) => a.kind === 'stalls').length) };
  };
  // share out the rows of a yard: the must-haves first, in the row that suits them, then by chance; every row filled end to end
  const fill = (rows, Y, T, W, D, hasStalls, add, items, rnd) => {
    const of = Object.fromEntries(Y.items.map((q) => [q.label, q])), must = mixed(Y.must, rnd), slots = [], used = {}, grow = Math.max(1, Math.min(2, Math.sqrt((W * D) / 1800))), ONCE = /Fuel|Wash|Saw|silo|oil tank/, hut = (q) => !must.includes(q.label) && /shed|closed/.test(q.how), size = (q) => q.l[1] * (ONCE.test(q.label) || hut(q) ? 1 : grow), most = (q) => (ONCE.test(q.label) ? 0 : hut(q) ? Math.floor((W * D) / 5000) : (W * D) / 1200); // (a large yard has longer rows of the same, not more small ones)
    rows.forEach((r, i) => { const len = r[1] === 'u' ? wide(r[0]) : deep(r[0]); slots.push({ r: r[0], along: r[1], len, dep: r[1] === 'u' ? deep(r[0]) : wide(r[0]), left: len, l: [] }); });
    const cars = T.yard !== 'cars' && !hasStalls; if (cars) { const q = slots.filter((s) => s.dep >= 5 && s.left >= 5.4).sort((a, b) => a.dep - b.dep)[0]; if (!q) return false; const n = Math.min(4, Math.max(2, Math.floor((W * D) / 500))), l = Math.min(q.left, n * 2.7); if (l < 5.3) return false; q.l.push({ label: T.yard === 'road' ? 'Crew cars' : 'Customers', how: 'cars', len: l, fix: true }); q.left -= l; }
    for (const m of must) { const q = of[m], c = mixed(slots, rnd).filter((s) => s.left >= q.l[0] && s.dep >= q.dep)[0]; if (!c) return false; used[m] = 1; const l = Math.min(c.left, between(q.l[0], size(q), rnd())); c.l.push(Object.assign({}, q, { len: l })); c.left -= l; }
    for (const s of slots) for (let n = 0; s.left > 0.05 && n < 20; n++) {
      const can = Y.items.filter((q) => s.left >= q.l[0] && s.dep >= q.dep && !(used[q.label] > most(q)) && !(s.l.length && s.l[s.l.length - 1].label === q.label)); if (!can.length) { const flex = s.l.filter((q) => !q.fix); if (!flex.length) return false; const k = 1 + s.left / sum(flex.map((q) => q.len)); if (k > 1.7 * grow) return false; for (const q of flex) q.len *= k; s.left = 0; break; }
      const q = of[pick(Object.fromEntries(can.map((x) => [x.label, x.odds / (1 + 2 * (used[x.label] || 0))])), rnd())], l = Math.min(s.left, between(q.l[0], size(q), rnd())); s.l.push(Object.assign({}, q, { len: l })); used[q.label] = (used[q.label] || 0) + 1; s.left -= l;
    }
    for (const s of slots) { let p = s.along === 'u' ? s.r[0] : s.r[1]; const l = mixed(s.l, rnd); for (const q of l) { const r = s.along === 'u' ? [p, s.r[1], p + q.len, s.r[3]] : [s.r[0], p, s.r[2], p + q.len]; p += q.len; const cars2 = q.how === 'cars'; const a = add(cars2 ? 'stalls' : { shed: 'shed', rack: 'rack', stack: 'stack', bin: 'bins', pad: 'pad', closed: 'shedroom' }[q.how], q.label, r, cars2 ? { n: K.stalls(r, s.along).n, along: s.along } : {}); if (a) items.push(a); } }
    return true;
  };

  const place = (B, side, flip) => ({ front: (x, y) => [flip ? B[2] - x : B[0] + x, B[1] + y], back: (x, y) => [flip ? B[2] - x : B[0] + x, B[3] - y], right: (x, y) => [flip ? B[0] + y : B[2] - y, B[1] + x] })[side];
  L.toLot = (p, r) => { const f = place(p.building, p.inside.side, p.flipped), a = f(r[0], r[1]), b = f(r[2], r[3]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };

  const one = (o, T, id, rnd) => {
    const can = Object.fromEntries(Object.entries(T.ways).filter(([k]) => (k === 'yard' ? o.W >= 14 && o.D >= 24 : k === 'side' ? o.W >= 13 : true))); if (!Object.keys(can).length) return null; const way = pick(can, rnd()), q = lay(o, T, way, rnd); if (!q) return null; const B = q.B, w = q.side === 'right' ? deep(B) : wide(B), d = q.side === 'right' ? wide(B) : deep(B);
    const fl = T.floors ? T.floors[0] + Math.floor(rnd() * (T.floors[1] - T.floors[0] + 1)) : 1, f = floor(T.kind, w, d, T, fl, rnd, q.side === 'back'); if (!f) return null; if (fl > 1 && !f.stair) return null;
    const flip = rnd() < 0.5, ups = fl > 1 ? above(w, d, f.stair, T.up, fl, T.jp, rnd, f.end) : []; if (!ups) return null;
    const F = (r) => (flip ? [r2(o.W - r[2]), r[1], r2(o.W - r[0]), r[3]] : r), p = { kind: T.kind, yard: way === 'yard' ? T.yard : null, way, truck: q.truck, lot: q.lot.map((a) => Object.assign({}, a, { rect: F(a.rect) })), marks: q.marks.map((a) => Object.assign({}, a, { rect: F(a.rect) })), building: F(B), gate: flip ? { a: r2(o.W - q.gate.b), b: r2(o.W - q.gate.a) } : { a: r2(q.gate.a), b: r2(q.gate.b) }, inside: { w: r2(w), d: r2(d), side: q.side, areas: f.areas, ups }, flipped: flip, stands: [], doors: [] };
    const at = place(p.building, q.side, flip), n0 = at(0, 0), n1 = at(0, -1), out = [n1[0] - n0[0], n1[1] - n0[1]], door = (x, y, o2, kind, wd) => p.doors.push({ at: at(x, y).map(r2), out: o2, kind, w: r2(wd) });
    for (const b of f.doors) door(b.x, 0, out, 'bay', b.w); 
    // people come in at the counter, off the street side: from the front wall, or the end of the shop nearest the street
    if (f.walk != null) { if (q.side === 'front') door(f.walk, 0, out, 'front', 1); else if (q.side === 'right') door(0, 1, [0, -1], 'front', 1); }
    p.sig = [way, q.sub, Math.round(wide(B)), f.areas.filter((a) => a.kind === 'bay').length, f.areas.length, f.areas.map((a) => a.label[0] + a.label.length).join('')].join('|'); ends(p, o, f, at, out);
    p.waste = r2(sum(p.lot.filter((a) => /planting|side way/.test(a.kind) || a.label === 'Back yard').map((a) => area(a.rect))) / (o.W * o.D)); p.problems = L.check(p, o); return p;
  };
  // the doors that depend on what is outside: a steel one to the back, and a front one when the big doors face the yard
  const ends = (p, o, f, at, out) => {
    const { w, d, side, areas } = p.inside, free = (q) => p.lot.some((a) => a.rect[0] - 0.05 <= q[0] && a.rect[2] + 0.05 >= q[0] && a.rect[1] - 0.05 <= q[1] && a.rect[3] + 0.05 >= q[1] && !/planting/.test(a.kind)), put = (x, y, dx, dy, kind) => { const a = at(x, y), b = at(x + dx * 0.4, y + dy * 0.4); if (!free(b)) return false; p.doors.push({ at: a.map(r2), out: [Math.round((b[0] - a[0]) / 0.4), Math.round((b[1] - a[1]) / 0.4)], kind, w: 1 }); return true; };
    if (side === 'back') { // the big doors face the yard; the counter has the wall to the street
      const a = areas.filter((q) => q.kind === 'counter')[0]; if (a) p.doors.push({ at: at((a.rect[0] + a.rect[2]) / 2, d).map(r2), out: [0, -1], kind: 'front', w: 1 });
    } else for (const a of areas.filter((q) => Math.abs(q.rect[3] - d) < 0.05 && wide(q.rect) >= 1.3 && !/restrooms|stair|booth|cage/.test(q.kind)).sort((x, y) => (x.closed ? 1 : 0) - (y.closed ? 1 : 0))) if (put((a.rect[0] + a.rect[2]) / 2, d, 0, 1, 'steel')) break;
  };

  L.carve = (o, opt = {}) => {
    const T0 = Q.TYPES[o.type]; if (!T0) return null; const T = Object.assign({}, T0, { fh: o.fh }), rnd = rng((opt.seed | 0) * 7919 + 131), size = T; let best = null, got = 0;
    for (let n = 0; n < 1500 && got < 14; n++) { const p = one(o, size, o.type, rnd); if (!p || (best && p.problems.length > best.problems.length)) continue; if (!p.problems.length) got++; p.score = p.problems.length * 100 + p.waste * 60 + rnd() * 12 + (p.way === 'yard' ? (60 * sum(p.lot.filter((a) => a.kind === 'drive').map((a) => area(a.rect)))) / (o.W * o.D) : 0) + ((opt.near || []).includes(p.sig) ? 50 : 0); if (!best || p.score < best.score) best = p; }
    return best;
  };

  // ---- the hard rules ---------------------------------------------------------------------------------------------
  L.check = (p, o) => {
    const bad = [], { W, D } = o, I = p.inside, tile = (l, A, name) => { let s = 0; for (let i = 0; i < l.length; i++) { s += area(l[i]); for (let j = 0; j < i; j++) if (over(l[i], l[j])) bad.push(name + ': two areas overlap'); } if (Math.abs(s - A) > 0.02 * A) bad.push(`${name}: floor left over (${r2(A - s)} m2)`); };
    tile([...p.lot.map((a) => a.rect), p.building], W * D, 'lot'); tile(I.areas.map((a) => a.rect), I.w * I.d, 'inside'); for (const u of I.ups) tile(u.map((a) => a.rect), I.w * I.d, 'upstairs');
    for (const a of [...I.areas, ...I.ups.flat()]) if (Math.min(wide(a.rect), deep(a.rect)) < (/aisle/.test(a.kind) ? 0.9 : 1.05)) bad.push('a sliver: ' + a.label);
    if (Q.KINDS[p.kind].cars !== 'row') { const from = I.areas.filter((a) => /bay|truck way/.test(a.kind) && !a.closed); if (!from.length) bad.push('no way in'); for (const a of joined(I.areas, from)) bad.push('not reached inside: ' + a.label); for (const u of I.ups) for (const a of joined(u, u.filter((q) => q.kind === 'stair'))) bad.push('not reached upstairs: ' + a.label);
      if (!p.doors.some((q) => q.kind === 'front')) bad.push('no front door'); const c = I.areas.filter((a) => a.kind === 'counter')[0]; if (!c) bad.push('no counter'); }
    if (Q.KINDS[p.kind].booth && !I.areas.some((a) => a.kind === 'booth')) bad.push('no paint booth');
    // cars and trucks, from the street (six meters of it, in front of the lot) to every bay door, stall row and pad
    const up6 = (r) => [r[0], r[1] + 6, r[2], r[3] + 6], open = [[0, 0, W, 6], ...p.lot.filter((a) => /court|drive|^yard$|walk/.test(a.kind) && !(a.kind === 'walk' && p.way !== 'wall')).map((a) => up6(a.rect))], solid = [up6(p.building)], start = [(p.gate.a + p.gate.b) / 2, 3];
    const to = [], names = []; for (const q of p.doors.filter((x) => x.kind === 'bay')) { to.push([q.at[0] + q.out[0] * 1.6, q.at[1] + 6 + q.out[1] * 1.6]); names.push('a bay door'); }
    const ways = p.lot.filter((a) => /court|drive/.test(a.kind)); for (const a of p.lot) if (/stalls|shed|rack|stack|bins|pad|shedroom/.test(a.kind)) { let m = null; for (const b of ways) { const s = share(a.rect, b.rect); if (s >= 2.3 && (!m || s > m[1])) m = [b, s]; } if (!m) { bad.push('no way to: ' + a.label); continue; } const b = m[0].rect, r = a.rect, ix = [Math.max(r[0], b[0]), Math.min(r[2], b[2])], iy = [Math.max(r[1], b[1]), Math.min(r[3], b[3])]; to.push(ix[1] - ix[0] > 0.1 ? [(ix[0] + ix[1]) / 2, r[1] >= b[3] - 0.1 ? b[3] + 6 - 1.6 : b[1] + 6 + 1.6] : [r[0] >= b[2] - 0.1 ? b[2] - 1.6 : b[0] + 1.6, (iy[0] + iy[1]) / 2 + 6]); names.push(a.label); }
    const miss = K.reach(W, D + 6, open, solid, start, to, p.way === 'yard' ? K.TRUCKS[p.truck].w : 2.1); for (const m of miss) bad.push('cannot drive to: ' + names[to.indexOf(m)]);
    // on foot: every part of the lot, and every door
    const foot = p.lot.filter((a) => !/shed|bins|stack|rack|shedroom/.test(a.kind)).map((a) => up6(a.rect)), ft = p.doors.map((q) => [q.at[0] + q.out[0] * 0.7, q.at[1] + 6 + q.out[1] * 0.7]); for (const m of K.reach(W, D + 6, [[0, 0, W, 6], ...foot], solid, start, ft, 0.9)) bad.push('cannot walk to a door (' + p.doors[ft.indexOf(m)].kind + ')');
    for (const a of p.lot) if (a.kind === 'stalls' && !a.n) bad.push('no room for a car: ' + a.label); if (p.waste > 0.17) bad.push('too much spare ground');
    return bad;
  };
})(typeof window !== 'undefined' ? window : globalThis);
