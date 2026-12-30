/* Lays out a gas station's lot as areas, from the size of the lot and of its building (the rules: js/lot-rules.js Q.FUEL):
 * the pump islands with a place for a car on each side of every pump, the canopy over them, the ways in off the street,
 * parking at the store's door, a clear apron before the garage's, the dumpsters down the side, and the tanks' fill
 * covers, the air hose and the price sign where nobody parks. A car is then driven over it: it must reach every pump
 * from the street and get back out, and every parking space, garage door and the dumpsters, with every pump taken.
 *   fuelCarve.carve(o, { seed })  { areas, islands, pumps, spots, canopy, stalls, cuts, building, store, garage, fail? }
 * o: { W, D, store: [w, d], garage: null | { w, d, doors: [u from the store's side of it..], n }, door (u in the store), pumps, canopy }
 * The street along v = 0, meters.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, F = (MB.fuelCarve = {}), r2 = (v) => Math.round(v * 100) / 100, S = 0.5;
  const hit = (a, b, e = 0) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // where a car can get to from the street round all of `solid`
  F.reach = (o, cuts, solid) => {
    const K = o.jp ? Q.FUELJP : Q.FUEL, C = K.CAR, nu = Math.round(o.W / S), nv = Math.round(o.D / S), seen = new Uint8Array(nu * nv), q = new Int32Array(nu * nv), R2 = C * C - 0.01, line = (o.strip || Q.STRIP) + C; let n = 0;
    // (seen: 1 = a car gets there, 2 = no room for one: off the lot, on the planting by the street, too near anything solid)
    for (let j = 0; j < nv; j++) { const v = (j + 0.5) * S; for (let i = 0; i < nu; i++) { const u = (i + 0.5) * S; if (u < C || u > o.W - C || v > o.D - C) seen[j * nu + i] = 2; else if (v < line) { let ok = false; for (const c of cuts) if (u > c.u0 + C && u < c.u1 - C) ok = true; if (!ok) seen[j * nu + i] = 2; } } }
    for (const r of solid) {
      const i0 = Math.max(0, Math.floor((r[0] - C) / S)), i1 = Math.min(nu - 1, Math.ceil((r[2] + C) / S)), j1 = Math.min(nv - 1, Math.ceil((r[3] + C) / S));
      for (let j = Math.max(0, Math.floor((r[1] - C) / S)); j <= j1; j++) { const v = (j + 0.5) * S, y = v < r[1] ? r[1] - v : v > r[3] ? v - r[3] : 0; for (let i = i0; i <= i1; i++) { const u = (i + 0.5) * S, x = u < r[0] ? r[0] - u : u > r[2] ? u - r[2] : 0; if (x * x + y * y < R2) seen[j * nu + i] = 2; } }
    }
    for (let i = 0; i < nu; i++) if (!seen[i]) { seen[i] = 1; q[n++] = i; }
    while (n) { const c = q[--n], i = c % nu; if (i && !seen[c - 1]) { seen[c - 1] = 1; q[n++] = c - 1; } if (i < nu - 1 && !seen[c + 1]) { seen[c + 1] = 1; q[n++] = c + 1; } if (c >= nu && !seen[c - nu]) { seen[c - nu] = 1; q[n++] = c - nu; } if (c + nu < seen.length && !seen[c + nu]) { seen[c + nu] = 1; q[n++] = c + nu; } }
    return (r) => { for (let j = Math.floor(r[1] / S); j < r[3] / S; j++) for (let i = Math.floor(r[0] / S); i < r[2] / S; i++) if (i >= 0 && j >= 0 && i < nu && j < nv && seen[j * nu + i] === 1) return true; return false; };
  };

  // one way of doing it, worked out with the dumpsters' side on the right
  const lay = (o, w) => {
    const K = Q.FUEL, A = Q.STALL, { W, D } = o, [sw, sd] = o.store, gr = o.garage, gw = gr ? gr.w : 0, bw = sw + gw, spare = W - bw - K.REST - K.YARD; if (spare < -0.01) return 'building too wide';
    const b0 = K.REST + spare * w.slide, front = D - K.REAR - Math.max(sd, gr ? gr.d : 0), su = w.left ? b0 + gw : b0, gu = w.left ? b0 : b0 + sw;
    const store = [su, front, su + sw, front + sd], garage = gr && [gu, front, gu + gw, front + gr.d], door = su + o.door, wv = front - Q.WALK.front, walk = [su, wv, su + sw, front], doors = gr ? gr.doors.map((u) => gu + (w.left ? gw - u : u)).sort((a, b) => a - b) : [];
    // ---- the pumps: islands n side by side, `per` pumps on each
    const len = (w.per - 1) * K.PITCH + K.SPOT[1], wide = (w.n - 1) * K.ROWS + K.ISLAND + 2 * K.SPOT[0], pw = w.along ? len : wide, pd = w.along ? wide : len, eu = w.along ? K.TURN : K.PASS;
    const nose = w.head ? A.d : 0, top = wv - nose - (w.head ? A.aisle : w.along ? K.PASS : K.TURN), low0 = Q.STRIP + (w.along ? K.PASS : K.TURN), room0 = top - low0 - pd, strip = Q.STRIP + Math.max(0, Math.min(K.GREEN, room0 - 0.8)), low = low0 + strip - Q.STRIP, room = top - low - pd; // (what the pumps don't need is planted along the street, not paved)
    if (room < 0) return 'too shallow for the pumps'; if (W - pw < 2 * eu + 2 * Q.EDGE) return 'too narrow for the pumps';
    const zu = Q.EDGE + eu + (W - pw - 2 * eu - 2 * Q.EDGE) * w.at, zv = low + Math.min(room, room * 0.5 + (w.along ? 0 : 0.6)), zone = [zu, zv, zu + pw, zv + pd]; if (front - (zone[3] - (w.along ? K.SPOT[0] : 1.4)) < K.BUILDING) return 'pumps too near the building';
    if (doors.length && zone[3] > front - K.APRON && zone[2] > doors[0] - 2 && zone[0] < doors[doors.length - 1] + 2) return 'pumps before the garage';
    const islands = [], pumps = [], spots = [];
    for (let i = 0; i < w.n; i++) {
      const c = K.SPOT[0] + K.ISLAND / 2 + i * K.ROWS, put = (a, x, b, y) => (w.along ? [zu + a, zv + x, zu + b, zv + y] : [zu + x, zv + a, zu + y, zv + b]);
      islands.push(put(K.SPOT[1] / 2 - 1.5, c - K.ISLAND / 2, len - K.SPOT[1] / 2 + 1.5, c + K.ISLAND / 2));
      for (let k = 0; k < w.per; k++) { const a = K.SPOT[1] / 2 + k * K.PITCH, m = put(a, c, a, c); pumps.push({ at: [m[0], m[1]], along: w.along }); for (const s of [-1, 1]) spots.push(put(a - K.SPOT[1] / 2, s < 0 ? c - K.ISLAND / 2 - K.SPOT[0] : c + K.ISLAND / 2, a + K.SPOT[1] / 2, s < 0 ? c - K.ISLAND / 2 : c + K.ISLAND / 2 + K.SPOT[0])); }
    }
    const x0 = Math.min(...islands.map((r) => r[0])), y0 = Math.min(...islands.map((r) => r[1])), x1 = Math.max(...islands.map((r) => r[2])), y1 = Math.max(...islands.map((r) => r[3])), C = K.CANOPY, cu = w.along ? C.end : C.over, cv = w.along ? C.over : C.end;
    const canopy = o.canopy === false ? null : [x0 - cu, Math.max(strip + 0.4, y0 - cv), x1 + cu, Math.min(y1 + cv, front - C.off)];
    // ---- the ways in: one toward each end of the street front
    let cuts = null; for (const c of K.CUTS) { const e = Q.CUT.edge + (W > 34 ? 1.6 : 0); if (!cuts && W - 2 * e - 2 * c >= Q.CUT.apart) cuts = [{ u0: e, u1: e + c }, { u0: W - e - c, u1: W - e }]; } if (!cuts) return 'no room for two ways in';
    if (cuts[0].u1 - cuts[0].u0 < 5) { cuts[0].way = 1; cuts[1].way = -1; }
    // ---- the dumpsters: down the side of the building, a truck straight up to them
    const bu = b0 + bw, by = Math.min(D - 0.5, front + Math.max(6.4, 0)), bins = [Math.max(bu + 0.4, W - Q.EDGE - Q.BINS.w), by - Q.BINS.d, 0, by]; bins[2] = bins[0] + Q.BINS.w; if (bins[2] > W - 0.1) return 'no side for the dumpsters';
    // ---- parking: nosed in at the store's walk, the one for those who need it nearest the door
    const stalls = [], want = Math.max(2, Math.round((sw * sd) / K.PER)), wantAll = want + (gr ? gr.n * K.BAYCARS : 0), aprons = garage ? [[doors[0] - 2, front - K.APRON, doors[doors.length - 1] + 2, front]] : [];
    const keep = [...spots, ...aprons], solid = () => [store, ...(garage ? [garage] : []), walk, ...islands, bins, ...stalls.map((s) => s.rect)];
    const good = () => { const all = F.reach({ W, D, strip }, cuts, [...solid(), ...spots]); return stalls.every((s) => all(s.mouth)) && aprons.every((a, i) => doors.every((u) => all([u - 1, front - 2.6, u + 1, front - 1.2]))) && all([bins[0] + 0.5, bins[1] - 2.2, bins[2] - 0.5, bins[1] - 1]); };
    if (!good()) return 'a car cannot get round';
    const out = F.reach({ W, D, strip }, cuts, solid()); if (!spots.every((s) => { const m = mid(s); return w.along ? out([s[0] - 2.2, m[1] - 0.6, s[0] - 0.6, m[1] + 0.6]) || out([s[2] + 0.6, m[1] - 0.6, s[2] + 2.2, m[1] + 0.6]) : out([m[0] - 0.6, s[1] - 2.2, m[0] + 0.6, s[1] - 0.6]) || out([m[0] - 0.6, s[3] + 0.6, m[0] + 0.6, s[3] + 2.2]); })) return 'a pump nobody can reach';
    const areas = [], clear = (r, e = 0.02) => r[0] >= Q.EDGE - 0.01 && r[2] <= W - Q.EDGE + 0.01 && r[1] > strip + 2 && r[3] <= D - 0.4 && ![...keep, ...solid()].some((q) => hit(r, q, e));
    const headIn = [];
    if (w.head) {
      const n = Math.floor((sw - 0.3 - Q.ACCESS.side) / A.w), s0 = su + (w.left ? sw - 0.15 : 0.15), dir = w.left ? -1 : 1, near = Math.max(0, Math.min(n - 1, Math.floor(Math.abs(door - s0) / A.w - 0.3))); if (n < 1) return 'no parking at the door';
      let u = s0; for (let i = 0; i < n && headIn.length < Math.max(want, 1); i++) { const r = dir > 0 ? [u, wv - A.d, u + A.w, wv] : [u - A.w, wv - A.d, u, wv]; u += dir * A.w; const s = { rect: r, face: [0, 1], mouth: [r[0] + 0.7, r[1] - 2, r[2] - 0.7, r[1] - 1.1] }; if (i === near || (i === n - 1 && !headIn.some((q) => q.accessible))) { s.accessible = true; s.stripe = dir > 0 ? [u, wv - A.d, u + Q.ACCESS.side, wv] : [u - Q.ACCESS.side, wv - A.d, u, wv]; u += dir * Q.ACCESS.side; } headIn.push(s); }
      if (!headIn.some((s) => s.accessible)) { const s = headIn[headIn.length - 1], r = s.rect; s.accessible = true; s.stripe = dir > 0 ? [r[2], r[1], r[2] + Q.ACCESS.side, r[3]] : [r[0] - Q.ACCESS.side, r[1], r[0], r[3]]; }
      if (headIn.some((s) => keep.some((q) => hit(s.rect, q, 0.02)))) return 'parking on the pumps or the apron'; stalls.push(...headIn); if (!good()) return 'parked cars block the way';
    }
    // (then down the edges of the lot, side on, as long as a car still gets by)
    const edge = (hi, from, to) => { for (let v = to; v - A.w >= from && stalls.length < wantAll; v -= A.w) { const r = hi ? [W - Q.EDGE - A.d, v - A.w, W - Q.EDGE, v] : [Q.EDGE, v - A.w, Q.EDGE + A.d, v]; if (!clear(r)) continue; const s = { rect: r, face: [hi ? 1 : -1, 0], mouth: hi ? [r[0] - 2, r[1] + 0.7, r[0] - 1.1, r[3] - 0.7] : [r[2] + 1.1, r[1] + 0.7, r[2] + 2, r[3] - 0.7] }, m = mid(r); if (keep.some((q) => hit([hi ? r[0] - 5 : r[2], r[1], hi ? r[0] : r[2] + 5, r[3]], q, 0.02) && !aprons.includes(q))) continue; stalls.push(s); if (!good()) stalls.pop(); } };
    // (nosed in beside the store, where the building leaves that much of the front)
    const beside = () => { for (let u = b0 - 0.5; u - A.w >= Q.EDGE && stalls.length < wantAll; u -= A.w) { const r = [u - A.w, front + 0.6 - (w.head ? 0 : 1), u, front + 0.6 - (w.head ? 0 : 1) + A.d]; if (!clear(r)) break; stalls.push({ rect: r, face: [0, 1], mouth: [r[0] + 0.7, r[1] - 2, r[2] - 0.7, r[1] - 1.1] }); if (!good()) { stalls.pop(); break; } } }; if (w.first) beside();
    const lane = strip + 6.5; for (const hi of w.first ? [true, false] : [false, true]) edge(hi, lane, hi ? front - 4.5 : front + (b0 > A.d + 6 ? sd - 1 : -0.3));
    if (!w.first) beside();
    if (!w.head) { // (at the side of the store where there is no room before it)
      const s = stalls.slice().sort((a, b) => Math.hypot(mid(a.rect)[0] - door, mid(a.rect)[1] - front) - Math.hypot(mid(b.rect)[0] - door, mid(b.rect)[1] - front))[0]; if (!s) return 'nowhere to park'; if (Math.hypot(mid(s.rect)[0] - door, mid(s.rect)[1] - front) > Q.FUEL.NEAR) return 'the accessible space too far from the door';
      const r = s.rect, st = s.face[1] ? (r[2] + Q.ACCESS.side <= b0 ? [r[2], r[1], r[2] + Q.ACCESS.side, r[3]] : [r[0] - Q.ACCESS.side, r[1], r[0], r[3]]) : [r[0], r[1] - Q.ACCESS.side, r[2], r[1]], j = stalls.findIndex((q) => q !== s && hit(q.rect, st, 0.02)); if (j >= 0) stalls.splice(j, 1); if (st[0] < Q.EDGE - 0.01 || [...keep, ...solid()].some((q) => hit(st, q, 0.02))) return 'no accessible parking'; s.accessible = true; s.stripe = st;
    }
    if (stalls.length < Math.min(want, sw * sd < 50 ? 1 : 3)) return 'too little parking';
    // ---- what stands about: nowhere a car fills up, parks or has to go
    const taken = () => [...spots, ...islands, ...aprons, ...stalls.flatMap((s) => [s.rect, ...(s.stripe ? [s.stripe] : [])]), store, ...(garage ? [garage] : []), walk, bins, ...cuts.map((c) => [c.u0, 0, c.u1, 4]), ...areas.map((a) => a.rect)], freeOf = (T) => (r) => r[0] >= 0.1 && r[2] <= W - 0.1 && r[1] >= 0.1 && r[3] <= D - 0.1 && !T.some((q) => hit(r, q, 0.02));
    const first = (kind, list, more) => { const r = list.find(freeOf(taken())); if (r) areas.push({ kind, rect: r, ...more }); return !!r; };
    const T = K.TANKS, tank = []; for (const t of [T, [T[1], T[0]]]) for (let v = strip + 0.6; v < front - t[1] - 1; v += 1) for (let u = Q.EDGE + 0.4; u < W - t[0] - 1; u += 1) tank.push([u, v, u + t[0], v + t[1]]);
    const pull = (r) => { const m = mid(r); return Math.min(Math.abs(m[0] - zone[0]), Math.abs(m[0] - zone[2])) + Math.abs(m[1] - mid(zone)[1]) * 0.7 + (canopy && hit(r, canopy) ? 30 : 0); }; const by1 = tank.map((r) => [pull(r), r]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); if (!first('tank covers', by1)) return 'nowhere for the tanks';
    const G = K.SIGN; if (!first('price sign', [[cuts[0].u1 + 0.5, 0.35, cuts[0].u1 + 0.5 + G[0], 0.35 + G[1]], [cuts[1].u0 - 0.5 - G[0], 0.35, cuts[1].u0 - 0.5, 0.35 + G[1]]][w.first ? 'slice' : 'reverse']().flatMap((r) => (strip > G[0] + 0.5 ? [[mid(r)[0] - G[1] / 2, 0.35, mid(r)[0] + G[1] / 2, 0.35 + G[0]], r] : [r])))) return 'nowhere for the price sign';
    const R = K.AIR, air = []; for (let v = front - 6; v > strip + 5; v -= 0.5) for (const hi of [true, false]) air.push(hi ? [W - Q.EDGE - R[0], v - R[1], W - Q.EDGE, v] : [Q.EDGE, v - R[1], Q.EDGE + R[0], v]);
    let aired = false; const free = freeOf(taken()); for (const r of air) if (!aired && free(r)) { const all = F.reach({ W, D, strip }, cuts, [...solid(), ...spots, r]); if (stalls.every((s) => all(s.mouth)) && all([bins[0] + 0.5, bins[1] - 2.2, bins[2] - 0.5, bins[1] - 1])) { areas.push({ kind: 'air and water', rect: r, hi: r[0] > W / 2 }); aired = true; } }
    const box = [], fits = (z, kind) => { const us = []; for (let u = su + 0.4; u + z[0] < su + sw - 0.3; u += 0.3) if (u > door + 1.3 || u + z[0] < door - 1.3) us.push([u, front - z[1] - 0.05, u + z[0], front - 0.05]); us.sort((a, b) => Math.abs(mid(a)[0] - door) - Math.abs(mid(b)[0] - door)); const r = us.find((q) => !box.some((b) => hit(q, b))); if (r) { box.push(r); areas.push({ kind, rect: r }); } }; fits(K.ICE, 'ice chest'); fits(K.CAGE, 'propane cage');
    const vent = [garage && w.left ? garage[0] - 0.7 : b0 - 0.7, front + 1.2]; if (vent[0] > 0.2) areas.push({ kind: 'vent pipes', rect: [vent[0], vent[1], vent[0] + 0.5, vent[1] + 1.4] });
    // ---- planting: along the street, the edges and the corners nobody drives in
    const pave = [Q.EDGE, strip, W - Q.EDGE, front + 0.01], P = [[0, 0, cuts[0].u0, strip], [cuts[0].u1, 0, cuts[1].u0, strip], [cuts[1].u1, 0, W, strip], [0, strip, Q.EDGE, D], [W - Q.EDGE, strip, W, D], [Q.EDGE, D - K.REAR + 0.4, W - Q.EDGE, D]];
    const ln = b0 - Q.EDGE; if (ln > 0.2 && !stalls.some((s) => s.rect[3] > front + 0.1)) P.push([Q.EDGE, front, b0, D - K.REAR + 0.4]); P.push([bins[0], bins[3], W - Q.EDGE, D - K.REAR + 0.4]);
    areas.unshift({ kind: 'forecourt', rect: [Q.EDGE, strip, W - Q.EDGE, D - K.REAR + 0.4] }, ...cuts.map((c) => ({ kind: 'driveway', rect: [c.u0, 0, c.u1, strip] })), ...P.filter((r) => r[2] - r[0] > 0.1 && r[3] - r[1] > 0.1).map((rect) => ({ kind: 'planting', rect })), ...aprons.map((rect) => ({ kind: 'garage apron', rect })));
    areas.push({ kind: 'front walk', rect: walk }, { kind: 'dumpsters', rect: bins }); for (const r of islands) areas.push({ kind: 'pump island', rect: r });
    return { W, D, areas, islands, pumps, spots, canopy, stalls, cuts, store, garage, door: [door, front], doors, want: wantAll, layout: `${w.n} island${w.n > 1 ? 's' : ''} ${w.along ? 'along' : 'end on to'} the street`, aired, score: Math.min(stalls.length, wantAll) * 1.2 + (aired ? 2 : 0) + (w.head ? 3 : 0) - Math.abs(mid(zone)[0] - W / 2) * 0.12 };
  };

  const turned = (p) => { const W = p.W, r = (q) => [r2(W - q[2]), r2(q[1]), r2(W - q[0]), r2(q[3])], c = (z) => Object.assign({}, z, { rect: r(z.rect) }); return Object.assign({}, p, { areas: p.areas.map(c), islands: p.islands.map(r), spots: p.spots.map(r), canopy: p.canopy && r(p.canopy), store: r(p.store), garage: p.garage && r(p.garage), door: [r2(W - p.door[0]), p.door[1]], doors: p.doors.map((u) => r2(W - u)).reverse(), pumps: p.pumps.map((q) => ({ ...q, at: [r2(W - q.at[0]), q.at[1]] })), cuts: p.cuts.map((q) => ({ ...q, u0: W - q.u1, u1: W - q.u0 })), stalls: p.stalls.map((s) => Object.assign(c(s), { face: [-s.face[0], s.face[1]], mouth: r(s.mouth) }, s.stripe ? { stripe: r(s.stripe) } : {})), turned: true }); };
  F.carve = (o, { seed = 1, why = null } = {}) => {
    const roll = rng(seed * 7919 + 13), flip = roll() < 0.5, q = flip ? Object.assign({}, o, { door: o.store[0] - o.door }) : o;
    for (let pumps = o.pumps; pumps > 0; pumps--) {
      const good = [], ways = []; for (let n = 1; n <= Math.min(4, pumps); n++) if (pumps % n === 0 && pumps / n <= 4) for (const along of [true, false]) for (const head of [true, false]) for (const left of o.garage ? [true, false] : [false]) for (const slide of [0, 0.5, 1]) for (const at of [0.5, 0.25, 0.75]) ways.push({ n, per: pumps / n, along, head, left, slide, at, first: roll() < 0.6 });
      // (dealt out in any order, a few of each arrangement being plenty to choose from)
      for (let i = ways.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [ways[i], ways[j]] = [ways[j], ways[i]]; } const had = {};
      for (const w of ways) { const kind = w.n + (w.along ? 'a' : 'e'); if ((had[kind] || 0) >= 5) continue;
        const p = lay(q, w); if (typeof p === 'string') { if (why) why[p] = (why[p] || 0) + 1; } else { p.score += roll() * 1.5; good.push(p); had[kind] = (had[kind] || 0) + 1; }
      }
      if (!good.length) continue; good.sort((a, b) => b.score - a.score); const near = good.filter((p) => p.score > good[0].score - 4), kinds = [...new Set(near.map((p) => p.layout))], k = kinds[Math.floor(roll() * kinds.length)], p = near.find((c) => c.layout === k), out = flip ? turned(p) : p; out.flip = flip; return out;
    }
    return { fail: true };
  };
})(typeof window !== 'undefined' ? window : globalThis);
