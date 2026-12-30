/* Lays out the outside of a place as areas (the rules: js/lot-rules.js): the building set down on its lot, a
 * drive-up lane past its window, aisles and parking, walks, loading, dumpsters, planting.
 *   lotCarve.carve({ W, D, kind, w, d, door, back, drive: { at, lanes, side? }, look, fixed? }, { seed })
 * W x D the lot; w x d the building; door: the front door from its left end; back: the back door's; drive.at:
 * the window's middle from the front (or how to find it: (d, w) => ..); fixed { u, v }: the building stands there already. Returns { building,
 * areas: [{ kind, rect, .. }], stalls, lane, cuts, layout, waiting, problems: [] } or null.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.lotCarve = {});
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const over = (a, b, e = 0.01) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, r2 = (v) => Math.round(v * 100) / 100;
  const S = Q.STALL, AR = S.aisle + S.d;

  // What can lie on each side of the building, from it outward: [name, depth, its parts]. row: stalls.
  const SIDES = {
    front: [['none', 0, []], ['aisle', S.aisle, ['aisle']], ['door row', AR, ['row', 'aisle']], ['street row', AR, ['aisle', 'row']], ['two rows', AR + S.d, ['row', 'aisle', 'row']]],
    side: [['none', 0, []], ['one way', Q.ONEWAY, ['oneway']], ['aisle', S.aisle, ['aisle']], ['row', AR, ['aisle', 'row']], ['two rows', AR + S.d + Q.WALK.side, ['walk', 'row', 'aisle', 'row']]],
    back: [['none', 0, []], ['one way', Q.ONEWAY, ['oneway']], ['load, one way', Q.ONEWAY + Q.LOAD.w, ['load', 'oneway']], ['aisle', S.aisle, ['aisle']], ['row', AR, ['aisle', 'row']], ['load and row', AR + Q.LOAD.w, ['load', 'aisle', 'row']], ['two rows', AR + S.d + Q.WALK.side, ['walk', 'row', 'aisle', 'row']]],
  };
  // (the side a drive-up lane is on: the lane by the wall, then what is past it)
  const PAST = [['none', 0, []], ['bypass', Q.ONEWAY - 0.4, ['bypass']], ['aisle', S.aisle, ['aisle']], ['row', AR, ['aisle', 'row']]];

  // (with tables outside, down one side of the building, by the front walk)
  const patioed = (w) => SIDES.side.concat([['patio', w, ['patio']], ['patio, aisle', w + S.aisle, ['patio', 'aisle']], ['patio, row', w + AR, ['patio', 'aisle', 'row']]]);

  // (a lot too tight for the building asked for: a smaller one, then one with no drive-up; .building says which.
  // least [w, d]: no smaller than that; a row of shops gives up length alone)
  L.carve = (o, opt = {}) => {
    const K = Q.KINDS[o.kind] || {}, sizes = o.fixed ? [1] : K.long ? [1, 0.92, 0.84, 0.76, 0.68, 0.6] : [1, 0.92, 0.84, 0.76]; let bad = null;
    for (const dr of o.drive ? (K.must ? [o.drive] : [o.drive, null]) : [null]) for (const s of sizes) {
      const sd = K.long ? 1 : s; if (o.least && s < 1 && (o.w * s < o.least[0] - 0.01 || o.d * sd < o.least[1] - 0.01)) continue;
      const p = one(Object.assign({}, o, { w: o.w * s, d: o.d * sd, door: o.door != null ? o.door * s : null, back: o.back != null ? o.back * s : null, drive: dr && Object.assign({}, dr, { at: typeof dr.at === 'function' ? dr.at(o.d * sd, o.w * s) : dr.at * sd }) }), opt);
      if (p && !p.problems.length) { p.scale = s; p.lost = !!(o.drive && !dr); return p; }
      bad = bad || p;
    }
    return opt.debug ? bad : null;
  };
  const one = (o, opt) => {
    const K = Q.KINDS[o.kind]; if (!K) return null;
    const rnd = rng((opt.seed | 0) * 7919 + 17), W = o.W, D = o.D, E = Q.EDGE, odds = Q.WHERE[o.look] || Q.WHERE.suburban, m2 = o.w * o.d, want = Math.max(K.least, Math.round(m2 / K.per));
    let x = rnd() * odds.reduce((a, b) => a + b, 0), fav = 0; for (let i = 0; i < 3; i++) { x -= odds[i]; if (x < 0) { fav = i; break; } }
    const hand = o.drive ? (o.drive.side ? [o.drive.side] : ['hi', 'lo']) : [null], tie = rnd(), all = [];
    const sides = K.patio ? patioed(K.patio) : SIDES.side, tables = (q) => q[2][0] === 'patio';
    const most = o.drive ? Math.min(K.lanes, o.drive.lanes || 1) : 0;
    for (const side of hand) for (let n = most; n >= (o.drive ? 1 : 0); n--) {
      const lw = !n ? 0 : n > 1 ? n * Q.LANE : Q.LANE1;
      for (const f of SIDES.front) for (const a of side ? PAST : sides) for (const b of sides) for (const k of SIDES.back) {
        if (tables(a) && tables(b)) continue;
        // (a: the lane's side, or the left; b: the other)
        const ga = (n ? lw + Q.CURB : 0) + a[1], gb = b[1] ? b[1] + Q.CURB : 0, needW = ga + gb + o.w + 2 * E, needD = Q.STRIP + f[1] + Q.WALK.front + o.d + (k[1] ? k[1] + Q.CURB : 0) + E;
        if (needW > W + 1e-6 || needD > D + 1e-6) continue;
        const stallsAt = (p, len) => p.filter((q) => q === 'row').length * Math.max(0, Math.floor(len / S.w)), guess = stallsAt(f[2], W - 9) + stallsAt(a[2], o.d) + stallsAt(b[2], o.d) + stallsAt(k[2], W - 9);
        if (guess < K.least) continue;
        const rows = [stallsAt(f[2], W - 9), stallsAt(a[2], o.d) + stallsAt(b[2], o.d), stallsAt(k[2], W - 9)], main = rows.indexOf(Math.max(...rows));
        all.push({ side, n, lw, f, a, b, k, ga, gb, v: -(main === fav ? 60 : 0) - Math.min(guess, want * 1.5) * 1.5 - (n - 1) * 7 - (side === (tie < 0.5 ? 'hi' : 'lo') ? 4 : 0) + rnd() * 6 - (guess < want ? -30 : 0) - (tables(a) || tables(b) ? 30 : 0) });
      }
    }
    all.sort((p, q) => p.v - q.v);
    let best = null, tried = 0;
    for (const c of all) {
      if (++tried > 260) break;
      const p = lay(o, K, c, want, rnd, best ? { score: best.score, fav } : null); if (!p) continue;
      p.layout = Q.LAYOUTS[p.main]; p.score = (p.main === fav ? 40 : 0) + Math.min(p.stalls.length, want * 1.4) * 2 + Math.min(p.waiting || 0, K.wait[0]) * 6 + (c.n || 0) * 5 + (p.areas.some((q) => q.kind === 'patio') ? 16 : 0) - p.problems.length * 1000 - (p.stalls.length < want ? 12 : 0) - (p.soft || 0) * 5 - (p.spare || 0) * 22 - Math.max(0, p.stalls.length - want * 1.8) * 2;
      // (whether cars and people get everywhere is slow to try: only for one that would be the best)
      if (best && p.score <= best.score) continue;
      const no = L.check(p); p.problems.push(...no); p.score -= no.length * 1000;
      if (!best || p.score > best.score) best = p;
      if (best && !best.problems.length && best.main === fav && tried > 60) break;
    }
    if (!best || best.problems.length) return best && opt.debug ? best : null;
    best.tried = tried; return best;
  };

  function lay(o, K, c, want, rnd, beat) {
    const { W, D } = o, E = Q.EDGE, hi = c.side !== 'lo', { f, a, b, k, n, lw } = c;
    // ---- the building set down, what is over shared out as planting
    const gHi = hi ? c.ga : c.gb, gLo = hi ? c.gb : c.ga, spareW = W - 2 * E - gHi - gLo - o.w, spareD = D - Q.STRIP - f[1] - Q.WALK.front - o.d - (k[1] ? k[1] + Q.CURB : 0) - E;
    const u0 = o.fixed ? o.fixed.u : E + gLo + spareW * (gLo && gHi ? 0.5 : gLo ? 0.65 : 0.35), v0 = o.fixed ? o.fixed.v : Q.STRIP + f[1] + Q.WALK.front + Math.min(spareD * 0.45, f[1] ? 2 : 5);
    if (o.fixed && (u0 - E < gLo - 0.02 || W - E - u0 - o.w < gHi - 0.02 || v0 - Q.STRIP - Q.WALK.front < f[1] - 0.02 || D - E - v0 - o.d < (k[1] ? k[1] + Q.CURB : 0) - 0.02)) return null;
    const B = [u0, v0, u0 + o.w, v0 + o.d], areas = [], drives = [], rows = [], add = (kind, rect, more) => { const q = Object.assign({ kind, rect: rect.map(r2) }, more); areas.push(q); return q; };
    add('building', B);
    const drive = (kind, rect, more) => { const q = add(kind, rect, more); drives.push(q); return q; }, problems = [];
    // ---- the lines each side's parts lie on: [part, from, to] outward from the wall
    const run = (parts, at, dir) => { const out = []; let p = at; for (const q of parts) { const w = { aisle: S.aisle, row: S.d, oneway: Q.ONEWAY, bypass: Q.ONEWAY - 0.4, load: Q.LOAD.w, walk: Q.WALK.side, patio: K.patio }[q]; out.push([q, Math.min(p, p + dir * w), Math.max(p, p + dir * w)]); p += dir * w; } return out; };
    const F = run(f[2], v0 - Q.WALK.front, -1), Kb = run(k[2], B[3] + Q.CURB, 1), sLane = n ? run(a[2], hi ? B[2] + Q.CURB + lw : B[0] - Q.CURB - lw, hi ? 1 : -1) : run(a[2], hi ? B[2] + Q.CURB : B[0] - Q.CURB, hi ? 1 : -1), sOther = run(b[2], hi ? B[0] - Q.CURB : B[2] + Q.CURB, hi ? -1 : 1);
    const isDrive = (q) => ['aisle', 'oneway', 'bypass'].includes(q[0]), fa = F.find(isDrive), ka = Kb.find(isDrive), la = sLane.find(isDrive), oa = sOther.find(isDrive), two = (q) => q && q[0] === 'aisle';
    const lane = n ? { side: hi ? 'hi' : 'lo', n, u0: hi ? B[2] + Q.CURB : B[0] - Q.CURB - lw, u1: hi ? B[2] + Q.CURB + lw : B[0] - Q.CURB, at: v0 + o.drive.at, dir: hi ? 1 : -1 } : null;
    // ---- round the building: a lane runs with the building on the driver's left. On the right-hand side it
    // goes in from the front and out behind, on the left in from behind and out at the front
    const backEnd = ka ? ka[2] : B[3], frontEnd = fa ? fa[1] : 0;
    if (!lane && (([la, oa].some((q) => q && q[0] === 'oneway') && !(ka && la && oa)) || (ka && ka[0] === 'oneway' && !(la && oa)))) return null; // (a one-way drive leads on, never to a dead end)
    if (lane && oa && oa[0] === 'oneway' && !ka) return null;
    if (lane) {
      const ring = ka && oa, beside = two(la) && D - E - B[3] >= S.aisle + 0.4; // (out behind it and round, or back down an aisle beside it)
      if (!ring && !beside) return null;
      if (!fa && !la && !oa) return null;
      lane.ring = !!ring;
      lane.v0 = fa ? fa[2] - 0.05 : 0; lane.v1 = ring ? ka[1] + 0.05 : B[3] + 0.4;
      if (!ring) { if (hi) drive('aisle', [lane.u0, lane.v1 - 0.05, la[2], Math.min(D - E, lane.v1 + S.aisle)], { turn: true }); else return null; }
    } else if (!(fa || la || oa || ka)) return null;
    // ---- the drives, each as long as it has to be
    const uLo = E, uHi = W - E, spanU = [], sideRow = (l) => l.some((q) => q[0] === 'row');
    const vert = (q, other) => { if (!q) return null; const one = q[0] !== 'aisle', fr = fa ? fa[1] : 0, to = ka ? ka[2] : Math.min(D - E, B[3] + (sideRow(other) ? 0 : 0)); return drive(one ? (q[0] === 'bypass' ? 'bypass' : 'one-way drive') : 'aisle', [q[1], fr, q[2], to], { way: one ? (q[1] > B[0] ? 1 : -1) : 0, vertical: true }); };
    const dl = vert(la, sLane), dr = vert(oa, sOther);
    // (a one-way drive runs round with the lane: up the right side, down the left)
    if (dl) spanU.push(dl.rect[0], dl.rect[2]); if (dr) spanU.push(dr.rect[0], dr.rect[2]); if (lane) spanU.push(lane.u0, lane.u1);
    const fr = F.some((q) => q[0] === 'row'), kr = Kb.some((q) => q[0] === 'row');
    if (fa) drive('aisle', [fr ? uLo : Math.min(B[0], ...spanU), fa[1], fr ? uHi : Math.max(B[2], ...spanU), fa[2]], { vertical: false });
    if (ka) drive(two(ka) ? 'aisle' : 'one-way drive', [kr ? uLo : Math.min(...spanU, ...(spanU.length ? [] : [B[0]])), ka[1], kr ? uHi : Math.max(...spanU, ...(spanU.length ? [] : [B[2]])), ka[2]], { vertical: false, way: two(ka) ? 0 : -1 });
    if (ka && !dl && !dr && !(lane && fa)) return null;
    // ---- where it meets the street
    const cuts = [], cut = (m, w, way, why) => { const q = { u0: r2(m - w / 2), u1: r2(m + w / 2), way, why }; cuts.push(q); return q; }, midOf = (q) => (q.rect[0] + q.rect[2]) / 2;
    if (fa) {
      const cand = [dl, dr].filter((q) => q && !q.way), w = Q.CUT.two; let m = cand.length ? midOf(cand[0]) : null;
      if (m == null) m = lane ? (hi ? E + (B[0] - E) * 0.3 + w / 2 : W - E - (W - E - B[2]) * 0.3 - w / 2) : rnd() < 0.5 ? E + w / 2 + (W - w) * 0.2 : W - E - w / 2 - (W - w) * 0.2;
      m = Math.min(W - E - w / 2, Math.max(E + w / 2, m)); cut(m, w, 0); if (W >= 44) { const o2 = m > W / 2 ? E + w / 2 + (W * 0.12) : W - E - w / 2 - W * 0.12; cut(o2, w, 0); }
    } else {
      if (lane) cut((lane.u0 + lane.u1) / 2, lw + 0.4, hi ? 1 : -1, 'lane');
      for (const q of [dl, dr]) if (q) { const near = cuts.find((z) => Math.abs((z.u0 + z.u1) / 2 - midOf(q)) < (z.u1 - z.u0) / 2 + (q.rect[2] - q.rect[0]) / 2 + 1); if (near) { near.u0 = Math.min(near.u0, r2(q.rect[0])); near.u1 = Math.max(near.u1, r2(q.rect[2])); near.way = q.way === near.way ? near.way : 0; near.joined = true; } else cut(midOf(q), q.way ? Q.CUT.one : Q.CUT.two, q.way); }
      if (!cuts.length) return null;
      if (!cuts.some((z) => z.way >= 0) || !cuts.some((z) => z.way <= 0)) return null;
    }
    if (cuts.length > Q.CUT.most) return null;
    for (const z of cuts) { if (z.u0 < Q.CUT.edge - 0.3 || z.u1 > W - Q.CUT.edge + 0.3) return null; if (fa) drive('driveway', [z.u0, 0, z.u1, fa[1] + 0.02], { cut: true, way: z.way }); }
    if (cuts.length === 2 && Math.max(cuts[0].u0, cuts[1].u0) - Math.min(cuts[0].u1, cuts[1].u1) < Q.CUT.apart) return null;
    if (lane) { const q = add('drive-up lane', [lane.u0, lane.v0, lane.u1, lane.v1], { lanes: n, way: lane.dir }); lane.rect = q.rect; }
    // (nothing it could come to beats the best one so far: with no row on the side this street likes its parking, or too few)
    const rowsIn = (l) => l.filter((q) => q[0] === 'row').length, wide = Math.ceil(W / S.w) + 2, long = Math.ceil(D / S.w) + 2, inRows = [rowsIn(F) * wide, (rowsIn(sLane) + rowsIn(sOther)) * long, rowsIn(Kb) * wide];
    if (beat) { const m = inRows[0] + inRows[1] + inRows[2], top = (inRows[beat.fav] ? 40 : 0) + Math.min(m, want * 1.4) * 2 + (lane ? Math.max(0, K.wait[0]) * 6 : 0) + (n || 0) * 5 + (K.patio ? 16 : 0) - (m < want ? 12 : 0); if (top < beat.score - 1e-6) return null; }
    // ---- walks: along the front, down a side with stalls against it, and in from the street to the door
    const door = u0 + (o.door != null ? o.door : o.w * 0.4), walk = add('front walk', [B[0] - (lane && !hi ? 0 : 0.3), v0 - Q.WALK.front, B[2] + (lane && hi ? 0 : 0.3), v0]);
    for (const [l, vertical] of [[sOther, true], [sLane, true], [Kb, false]]) for (const q of l) if (q[0] === 'walk') add('side walk', vertical ? [q[1], v0 - Q.WALK.front, q[2], B[3]] : [B[0], q[1], B[2], q[2]]);
    for (const l of [sOther, sLane]) for (const q of l) if (q[0] === 'patio') { add('patio', [q[1], B[1], q[2], B[1] + Math.min(o.d - 0.3, 9.4)]); walk.rect = [r2(Math.min(walk.rect[0], q[1])), walk.rect[1], r2(Math.max(walk.rect[2], q[2])), walk.rect[3]]; }
    const solid = drives.map((q) => q.rect).concat(lane ? [lane.rect] : []);
    let path = null; // (clear of the driveways)
    for (const dx of [0, 1.2, -1.2, 2.4, -2.4, 3.6, -3.6, 5, -5]) { const m = door + dx; if (m < B[0] + 0.8 || m > B[2] - 0.8) continue; const r = [m - Q.WALK.path / 2, 0, m + Q.WALK.path / 2, v0 - Q.WALK.front]; if (cuts.some((z) => z.u0 < r[2] + 0.4 && z.u1 > r[0] - 0.4)) continue; path = add('path', r); break; }
    if (!path) return null;
    // ---- dumpsters: at the end of a drive a truck comes straight down, else off the side of an aisle at the back
    const kept = [B, walk.rect, path.rect, ...solid, ...areas.filter((q) => q.kind === 'patio').map((q) => q.rect)];
    const free = (r, l = []) => r[0] >= 0.3 && r[1] >= Q.STRIP && r[2] <= W - 0.3 && r[3] <= D - 0.3 && !kept.some((q) => over(r, q)) && !l.some((q) => over(r, q));
    const inside = (r) => { for (let i = 0; i <= 6; i++) for (let j = 0; j <= 8; j++) { const p = [r[0] + 0.05 + ((r[2] - r[0] - 0.1) * i) / 6, r[1] + 0.05 + ((r[3] - r[1] - 0.1) * j) / 8]; if (!drives.some(({ rect: q }) => p[0] > q[0] - 0.02 && p[0] < q[2] + 0.02 && p[1] > q[1] - 0.02 && p[1] < q[3] + 0.02)) return false; } return true; };
    const { w: bw, d: bd } = Q.BINS, spots = [];
    for (const q of drives.filter((z) => !z.cut)) {
      const r = q.rect;
      if (q.vertical || q.turn) for (const m of [r[2] - bw / 2 - 0.1, (r[0] + r[2]) / 2, r[0] + bw / 2 + 0.1]) spots.push({ rect: [m - bw / 2, r[3] + 0.02, m + bw / 2, r[3] + bd], run: (l) => [m - 1.5, r[3] - l, m + 1.5, r[3]], face: [0, -1] });
      if (q.vertical && r[3] > B[3] - 5) for (const [e, dir] of [[r[2], 1], [r[0], -1]]) for (let v = r[3] - bw / 2 - 0.1; v > B[1] + o.d * 0.5; v -= 0.7) spots.push({ rect: dir > 0 ? [e + 0.02, v - bw / 2, e + bd, v + bw / 2] : [e - bd, v - bw / 2, e - 0.02, v + bw / 2], run: (l) => (dir > 0 ? [e - l, v - 1.5, e, v + 1.5] : [e, v - 1.5, e + l, v + 1.5]), face: [-dir, 0], side: true });
      if (!q.vertical && !q.turn && r[1] > B[3]) { for (const [e, dir] of [[r[2], 1], [r[0], -1]]) { const v = (r[1] + r[3]) / 2; spots.push({ rect: dir > 0 ? [e + 0.02, v - bw / 2, e + bd, v + bw / 2] : [e - bd, v - bw / 2, e - 0.02, v + bw / 2], run: (l) => (dir > 0 ? [e - l, v - 1.5, e, v + 1.5] : [e, v - 1.5, e + l, v + 1.5]), face: [-dir, 0] }); }
        for (let m = r[0] + bw / 2; m < r[2] - bw / 2 + 0.01; m += 0.8) spots.push({ rect: [m - bw / 2, r[3] + 0.02, m + bw / 2, r[3] + bd], run: (l) => [m - 1.5, r[3] - l, m + 1.5, r[3]], face: [0, -1], side: true }); }
    }
    const backAt = [u0 + (o.back != null ? o.back : o.w * 0.6), B[3]], far = (r) => Math.hypot((r[0] + r[2]) / 2 - backAt[0], (r[1] + r[3]) / 2 - backAt[1]);
    let bins = null, soft = 0;
    for (const s of spots) {
      if (s.rect[3] < B[1] + o.d * 0.6) continue;
      const at = (s.rect[0] + s.rect[2]) / 2, off = far(s.rect) * 0.6, end = s.side && s.face[1] ? Math.min(at - (kr ? uLo : 0), (kr ? uHi : W) - at) * 1.6 : 0, by = at > path.rect[0] - 4 && at < path.rect[2] + 4 ? 3 : 0, score = (l) => off + (Q.BINS.run - l) * 1.5 + end + by;
      if (bins && score(Q.BINS.run) >= bins.v) continue; // (no nearer even with the longest run)
      if (!free(s.rect)) continue; const l = [Q.BINS.run, 9, Q.BINS.least].find((v) => inside(s.run(v))); if (l && (!bins || score(l) < bins.v)) bins = { s, l, v: score(l) };
    }
    if (!bins) { problems.push('no place a truck can get straight at the dumpsters'); }
    else { add('dumpsters', bins.s.rect, { face: bins.s.face, run: bins.l }); if (bins.l < Q.BINS.run) soft += 0.5; }
    // ---- loading, by the back door
    let load = null;
    if (K.load) {
      const { w: wl, l: ll, door: dd } = Q.LOAD, taken = areas.filter((q) => q.kind === 'dumpsters').map((q) => q.rect), sp = [];
      for (const q of Kb) if (q[0] === 'load') for (let u = B[0]; u + ll <= B[2] + 0.01; u += 0.5) sp.push([u, q[1], u + ll, q[2]]);
      for (const q of drives) if (!q.cut && q.rect[3] > B[3] - ll) { const r = q.rect; if (q.vertical) for (const e of [r[2] + 0.02, r[0] - wl - 0.02]) for (let v = r[3] - ll; v > B[1] + o.d * 0.35; v -= 0.7) sp.push([e, v, e + wl, v + ll]); else for (let u = r[0]; u + ll <= r[2]; u += 0.8) sp.push([u, r[3] + 0.02, u + ll, r[3] + wl]); }
      for (const r of sp) if (far(r) <= dd && (!load || far(r) < far(load)) && free(r, taken)) load = r;
      if (load) add('loading', load); else if (K.load === true) problems.push('no loading by the back door');
    }
    // ---- stalls: along both sides of every aisle there is a row for, off the walks, the lane and the rest
    const stalls = [], bar = [B, walk.rect, path.rect, ...solid, ...areas.filter((q) => ['dumpsters', 'loading', 'side walk', 'patio'].includes(q.kind)).map((q) => q.rect)];
    const row = (r, face, where) => {
      const ax = face[1] !== 0, lo = ax ? r[0] : r[1], hi2 = ax ? r[2] : r[3], got = [];
      // (the stretches of it that are clear, cut into stalls)
      // (only what lies across the row, and the aisles it opens on: a big lot has hundreds of each)
      const i0 = ax ? 0 : 1, j0 = 1 - i0, c0 = (ax ? r[1] : r[0]) + 0.05, c1 = (ax ? r[3] : r[2]) - 0.05, cross = bar.filter((q) => c0 < q[j0 + 2] - 0.02 && c1 > q[j0] + 0.02), f = face[j0], edge = f < 0 ? r[j0] : r[j0 + 2], open = drives.filter(({ rect: q, kind }) => kind === 'aisle' && Math.abs(edge - (f < 0 ? q[j0 + 2] : q[j0])) < 0.1).map((q) => q.rect);
      // (every 0.1 m along it: 1 an aisle to open on, 0 none or something in the way)
      const ps = []; if (open.length) for (let p = lo; p < hi2 - 0.01; p += 0.1) ps.push(p);
      const ok = new Uint8Array(ps.length), from = (v) => Math.max(0, Math.min(ps.length, Math.floor((v - lo) / 0.1) - 2));
      for (const q of open) for (let k = from(q[i0]); k < ps.length && ps[k] + 0.1 < q[i0 + 2] + 0.02; k++) if (ps[k] > q[i0] - 0.02) ok[k] = 1;
      for (const q of cross) for (let k = from(q[i0]); k < ps.length && ps[k] < q[i0 + 2] - 0.02; k++) if (ps[k] + 0.1 > q[i0] + 0.02) ok[k] = 0;
      let s = null; const end = (e) => { if (s == null) return; const m = Math.floor((e - s + 0.02) / S.w), pad = 0; for (let i = 0; i < m; i++) got.push(ax ? [s + pad + i * S.w, r[1], s + pad + (i + 1) * S.w, r[3]] : [r[0], s + pad + i * S.w, r[2], s + pad + (i + 1) * S.w]); s = null; };
      for (let k = 0; k < ps.length; k++) { if (ok[k]) { if (s == null) s = ps[k]; } else end(ps[k]); }
      end(hi2);
      const others = stalls.filter((z) => z.rect[j0] < c1 + 0.05 && z.rect[j0 + 2] > c0 - 0.05); // (the row's own never lap)
      for (const q of got) if (!others.some((z) => over(z.rect, q))) { stalls.push({ rect: q, face, where }); bar.push(q); }
    };
    for (const q of F) if (q[0] === 'row') row([uLo, q[1], uHi, q[2]], [0, q[1] > fa[1] ? -1 : 1], 0);
    for (const [l, al] of [[sLane, la], [sOther, oa]]) for (const q of l) if (q[0] === 'row') row([q[1], Math.max(Q.STRIP + 1, fa ? fa[2] : 0), q[2], ka ? (kr ? ka[1] : ka[2]) : B[3]], [q[1] > al[1] ? -1 : 1, 0], 1);
    for (const q of Kb) if (q[0] === 'row') row([uLo, q[1], uHi, q[2]], [0, q[1] > ka[1] ? -1 : 1], 2);
    // (no stall by itself)
    for (let k = 0; k < stalls.length; ) {
      const z = stalls[k], i = z.face[1] ? 0 : 1, by = (q) => q !== z && q.where === z.where && Math.abs(q.rect[1 - i] - z.rect[1 - i]) < 0.05 && (Math.abs(q.rect[i] - z.rect[i + 2]) < 0.05 || Math.abs(q.rect[i + 2] - z.rect[i]) < 0.05);
      if (!(stalls[k + 1] && by(stalls[k + 1])) && !(k && by(stalls[k - 1])) && !stalls.some(by)) stalls.splice(k, 1); else k++; // (nearly always the one next to it in the list)
    }
    // (too few, or not able to beat the best one so far however the rest comes out: no need to walk it)
    if (stalls.length - 1 < K.least) return null;
    if (beat) {
      const m = stalls.length - 1, cn = [0, 1, 2].map((i) => stalls.filter((z) => z.where === i).length);
      const top = (cn[beat.fav] >= Math.max(...cn) - 1 ? 40 : 0) + Math.min(m, want * 1.4) * 2 + (lane ? Math.max(0, K.wait[0]) * 6 : 0) + (n || 0) * 5 + (areas.some((q) => q.kind === 'patio') ? 16 : 0) - problems.length * 1000 - (m < want ? 12 : 0) - soft * 5 - Math.max(0, m - want * 1.8) * 2;
      if (top < beat.score - 1e-6) return null;
      // (nobody walks it shorter than straight across and along: how far the nearest and the far ones are at least)
      const cellsOff = (z) => Math.max(0, Math.abs((z.rect[0] + z.rect[2]) / 2 - door) + Math.abs((z.rect[1] + z.rect[3]) / 2 - v0 + Q.WALK.front / 2) - 1), l = stalls.map(cellsOff), nearest = Math.min(...l), gone = l.filter((x) => x > Q.FAR).length / l.length;
      if (nearest > Q.ACCESS.walk || gone > 0.5) return null;
      const most = top - (Math.max(0, nearest - 12) / 8 + gone * 2) * 5; if (most < beat.score - 1e-6) return null;
      // (and about how much is left over for planting)
      const T = { W, D, cuts, areas: areas.concat(stalls.map((z) => ({ kind: 'parking', rect: z.rect }))) }; planting(T);
      if (most - T.areas.filter((q) => q.kind === 'planting').reduce((t, q) => t + (q.rect[2] - q.rect[0]) * (q.rect[3] - q.rect[1]), 0) / (W * D) * 22 < beat.score - 0.4) return null;
    }
    // (the accessible ones the nearest to the door, a striped way beside each: two stalls' floor and a half)
    const steps = walkFrom(areas.concat(stalls.map((z) => ({ kind: 'parking', rect: z.rect }))), W, D, [door, v0 - Q.WALK.front / 2], Math.max(Q.ACCESS.walk, Q.FAR) + 1); // (past that it is only too far)
    const far1 = new Map(stalls.map((z) => [z, steps((z.rect[0] + z.rect[2]) / 2, (z.rect[1] + z.rect[3]) / 2)])), dist = (z) => far1.get(z);
    const near = stalls.slice().sort((p, q) => dist(p) - dist(q));
    let acc = null;
    for (const z of near) { const ax = z.face[1] !== 0, i = ax ? 0 : 1, mate = stalls.find((q) => q !== z && q.where === z.where && Math.abs(q.rect[i] - z.rect[i + 2]) < 0.05 && Math.abs(q.rect[1 - i] - z.rect[1 - i]) < 0.05) || stalls.find((q) => q !== z && q.where === z.where && Math.abs(q.rect[i + 2] - z.rect[i]) < 0.05 && Math.abs(q.rect[1 - i] - z.rect[1 - i]) < 0.05); if (mate) { acc = [z, mate]; break; } }
    if (!acc) return null;
    { const s = dist(acc[0]); if (s > Q.ACCESS.walk) return null; soft += Math.max(0, s - 12) / 8; const farOff = stalls.filter((z) => dist(z) > Q.FAR).length / stalls.length; if (farOff > 0.5) return null; soft += farOff * 2; }
    { const [z, m] = acc, r = [Math.min(z.rect[0], m.rect[0]), Math.min(z.rect[1], m.rect[1]), Math.max(z.rect[2], m.rect[2]), Math.max(z.rect[3], m.rect[3])], ax = z.face[1] !== 0; stalls.splice(stalls.indexOf(m), 1); z.accessible = true; z.whole = r; z.rect = ax ? [r[0], r[1], r[0] + Q.ACCESS.w, r[3]] : [r[0], r[1], r[2], r[1] + Q.ACCESS.w]; z.stripe = ax ? [r[0] + Q.ACCESS.w, r[1], r[2], r[3]] : [r[0], r[1] + Q.ACCESS.w, r[2], r[3]]; add('accessible parking', r, { face: z.face }); }
    for (const z of stalls) if (!z.accessible) { // (side by side: one area)
      const ax = z.face[1] !== 0, i = ax ? 0 : 1, q = areas.find((p) => p.kind === 'parking' && p.face[0] === z.face[0] && p.face[1] === z.face[1] && Math.abs(p.rect[1 - i] - z.rect[1 - i]) < 0.05 && Math.abs(p.rect[i + 2] - z.rect[i]) < 0.06);
      if (q) { q.rect[i + 2] = r2(z.rect[i + 2]); q.n++; } else add('parking', z.rect, { face: z.face, n: 1 });
    }
    if (stalls.length < K.least) return null;
    if (stalls.length < want * 0.6) soft += 2;
    // ---- what has to hold
    if (lane) {
      const out = lane.at + lane.dir * 3.2; if (out > lane.v1 + 3 || out < lane.v0 - 0.5) problems.push('no room past the window to pull away');
      // (waiting: up the lane to the window from where it leaves the way everyone uses; round behind, too, one way)
      const len = hi ? lane.at + 1.6 - lane.v0 : lane.v1 - lane.at + 1.6 + (!two(ka) ? o.w * 0.75 : 0);
      lane.waiting = Math.floor(len / Q.CAR); if (lane.waiting < K.wait[1]) problems.push(`room for ${lane.waiting} waiting`);
      if (!hi && oa && oa[0] !== 'aisle' && !fa) soft += 0; // (in up the one-way drive on the other side)
    }
    const P = { W, D, building: B.map(r2), areas, stalls, lane, cuts, door: r2(door), back: backAt.map(r2), waiting: lane ? lane.waiting : null, problems, soft };
    const cnt = [0, 1, 2].map((i) => stalls.filter((z) => z.where === i).length); P.main = cnt.indexOf(Math.max(...cnt));
    // ---- the rest: planting
    planting(P);
    P.spare = areas.filter((q) => q.kind === 'planting').reduce((s, q) => s + (q.rect[2] - q.rect[0]) * (q.rect[3] - q.rect[1]), 0) / (W * D);
    return P;
  }

  // how far on foot from the front door to a point: by the walks, the aisles, the parking and the street's own
  // sidewalk, never over a drive-up lane
  let M8 = new Uint8Array(0), F32 = null, I32 = null; // (the grids kept from one call to the next: what it returns is good until then)
  function walkFrom(areas, W, D, from, most = 1e8) {
    const st = 0.5, by = 4, lo = Math.max(0, Math.floor((from[0] - most) / st) - 4), nx = Math.min(Math.ceil(W / st), Math.ceil((from[0] + most) / st) + 4) - lo, ny = Math.ceil(D / st) + by, N = nx * ny; if (M8.length < N + 1) { M8 = new Uint8Array(N * 2); F32 = new Float32Array(N * 2); I32 = new Int32Array(N * 2); }
    const m = M8.fill(0, 0, N).fill(1, 0, by * nx), dist = F32.fill(1e9, 0, N), at = (u, v) => Math.max(0, Math.min(ny - 1, Math.floor(v / st) + by)) * nx + Math.max(0, Math.min(nx - 1, Math.floor(u / st) - lo)); // (lo: only the part of a wide lot it can reach)
    const put = (i0, j0, i1, j1, v) => { i0 = Math.max(0, i0 - lo); i1 = Math.min(nx, i1 - lo); if (i1 > i0) for (let j = Math.max(0, j0); j < Math.min(j1, ny - by); j++) m.fill(v, (j + by) * nx + i0, (j + by) * nx + i1); };
    for (const a of areas) if (!['building', 'drive-up lane', 'dumpsters', 'planting', 'loading'].includes(a.kind)) put(Math.floor(a.rect[0] / st), Math.floor(a.rect[1] / st), Math.ceil(a.rect[2] / st), Math.ceil(a.rect[3] / st), 1);
    for (const a of areas) if (['building', 'drive-up lane'].includes(a.kind)) put(Math.ceil(a.rect[0] / st - 0.01), Math.ceil(a.rect[1] / st - 0.01), Math.floor(a.rect[2] / st + 0.01), Math.floor(a.rect[3] / st + 0.01), 0);
    const s = at(from[0], from[1]), q = I32; let end = 1; q[0] = s; dist[s] = 0;
    for (let h = 0; h < end; h++) { const c = q[h], i = c % nx, d = dist[c] + st; if (d > most) break; 
      if (i + 1 < nx && m[c + 1] && dist[c + 1] > 1e8) { dist[c + 1] = d; q[end++] = c + 1; } if (i > 0 && m[c - 1] && dist[c - 1] > 1e8) { dist[c - 1] = d; q[end++] = c - 1; }
      if (c + nx < nx * ny && m[c + nx] && dist[c + nx] > 1e8) { dist[c + nx] = d; q[end++] = c + nx; } if (c >= nx && m[c - nx] && dist[c - nx] > 1e8) { dist[c - nx] = d; q[end++] = c - nx; }
    }
    return (u, v) => dist[at(u, v)];
  }

  // Everything a car or somebody on foot has to be able to do, tried on a grid.
  L.check = (P) => {
    const out = [], st = 0.25, nx = Math.ceil(P.W / st), ny = Math.ceil(P.D / st), car = ['driveway', 'aisle', 'one-way drive', 'bypass'], lane = P.areas.find((a) => a.kind === 'drive-up lane');
    const mask = (rects) => { const m = new Uint8Array(nx * ny); for (const r of rects) for (let j = Math.max(0, Math.round(r[1] / st)); j < Math.min(ny, Math.round(r[3] / st)); j++) m.fill(1, j * nx + Math.max(0, Math.round(r[0] / st)), j * nx + Math.min(nx, Math.round(r[2] / st))); return m; };
    // (where the middle of something 2w wide can be; past the street's edge is street)
    // (clear k cells each way along its row and its column, and along those k off it: H and V, runs counted once)
    const thin = (m, w) => {
      const k = Math.round(w / st), H = new Uint8Array(nx * ny), V = new Uint8Array(nx * ny), o = new Uint8Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0, n = 0; i < nx; i++) { n = m[j * nx + i] ? n + 1 : 0; if (n > 2 * k) H[j * nx + i - k] = 1; }
      for (let i = 0; i < nx; i++) for (let j = 0, n = k; j < ny; j++) { n = m[j * nx + i] ? n + 1 : 0; if (n > 2 * k) V[(j - k) * nx + i] = 1; }
      for (let j = 0; j + k < ny; j++) for (let i = k; i + k < nx; i++) { const c = j * nx + i; if (H[c] && V[c] && V[c - k] && V[c + k] && H[c + k * nx] && (j < k || H[c - k * nx])) o[c] = 1; }
      return o;
    };
    const flood = (m, seeds) => { const seen = new Uint8Array(nx * ny), l = seeds.filter((s) => s >= 0 && m[s]); l.forEach((s) => (seen[s] = 1)); while (l.length) { const c = l.pop(), i = c % nx, j = (c - i) / nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, q = y * nx + x; if (x >= 0 && y >= 0 && x < nx && y < ny && m[q] && !seen[q]) { seen[q] = 1; l.push(q); } } } return seen; };
    const cell = (u, v) => Math.max(0, Math.min(ny - 1, Math.floor(v / st))) * nx + Math.max(0, Math.min(nx - 1, Math.floor(u / st))), near = (seen, u, v, r) => { for (let y = v - r; y <= v + r; y += st) for (let x = u - r; x <= u + r; x += st) if (x > 0 && y >= 0 && x < P.W && y < P.D && seen[cell(x, y)]) return true; return false; };
    const D1 = P.areas.filter((a) => car.includes(a.kind)).map((a) => a.rect), m1 = thin(mask(D1), 1.25), street = P.cuts.filter((z) => z.why !== 'lane' || z.joined).flatMap((z) => { const l = []; for (let u = z.u0; u < z.u1; u += st) l.push(cell(u, 0.1)); return l; }), seen = flood(m1, street);
    for (const s of P.stalls) { const r = s.rect, c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], p = [c[0] + s.face[0] * (Q.STALL.d / 2 + 2.6), c[1] + s.face[1] * (Q.STALL.d / 2 + 2.6)]; if (!near(seen, p[0], p[1], 0.8)) { out.push('a stall no car gets to'); break; } }
    if (lane) {
      const r = lane.rect, um = (r[0] + r[2]) / 2, ends = [[um, r[1] - 1.6], [um, r[3] + 1.6]], [a, b] = lane.way > 0 ? ends : [ends[1], ends[0]], own = P.cuts.some((z) => z.why === 'lane');
      if (!(a[1] < 0 && own) && !near(seen, a[0], a[1], (r[2] - r[0]) / 2)) out.push('no way into the drive-up lane');
      if (!(b[1] < 0 && own) && !near(seen, b[0], b[1], (r[2] - r[0]) / 2)) out.push('no way out of the drive-up lane');
    }
    const bin = P.areas.find((a) => a.kind === 'dumpsters'); if (bin) { const r = bin.rect, c = [(r[0] + r[2]) / 2 + bin.face[0] * 3.4, (r[1] + r[3]) / 2 + bin.face[1] * 3.4]; if (!near(seen, c[0], c[1], 1)) out.push('no truck gets to the dumpsters'); }
    // (on foot: the walks, the parking and the aisles, never a drive-up lane)
    const walkIn = walkFrom(P.areas, P.W, P.D, [P.door, P.building[1] - 0.8]);
    const foot = thin(mask(P.areas.filter((a) => a.kind !== 'building' && a.kind !== 'drive-up lane' && a.kind !== 'dumpsters' && a.kind !== 'planting').map((a) => a.rect)), 0.5), path = P.areas.find((a) => a.kind === 'path').rect, walked = flood(foot, [cell((path[0] + path[2]) / 2, 0.1)]);
    if (!near(walked, P.door, P.building[1] - 0.8, 0.5)) out.push('no way on foot to the front door');
    for (const s of P.stalls) if (walkIn((s.rect[0] + s.rect[2]) / 2, (s.rect[1] + s.rect[3]) / 2) > 1e8) { out.push('a stall nobody can walk in from'); break; }
    return out;
  };
  const planting = (P) => {
    // (what is left, in rectangles: columns between everything's edges, joined up)
    const R2 = P.areas.map((a) => a.rect).concat(P.cuts.map((z) => [z.u0, 0, z.u1, Q.STRIP])), us = [...new Set([0, P.W, ...R2.flatMap((r) => [r[0], r[2]])])].filter((v) => v >= 0 && v <= P.W).sort((a, b) => a - b), done = [];
    for (let i = 0; i + 1 < us.length; i++) { if (us[i + 1] - us[i] < 0.05) continue; const l = R2.filter((r) => r[0] < us[i + 1] - 0.03 && r[2] > us[i] + 0.03).map((r) => [r[1], r[3]]).sort((a, b) => a[0] - b[0]); let v = 0; for (const [a, b] of [...l, [P.D, P.D]]) { if (a - v > 0.12) { const q = done.find((z) => Math.abs(z[2] - us[i]) < 0.06 && Math.abs(z[1] - v) < 0.03 && Math.abs(z[3] - a) < 0.03); if (q) q[2] = us[i + 1]; else done.push([us[i], v, us[i + 1], a]); } v = Math.max(v, b); } }
    for (const r of done) if ((r[2] - r[0]) * (r[3] - r[1]) > 0.15) P.areas.push({ kind: 'planting', rect: r.map(r2) });
  };
})(typeof window !== 'undefined' ? window : globalThis);
