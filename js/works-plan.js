/* A works on its lot in the app (js/works-rules.js, js/works-carve.js): where the building stands, its big doors and
 * its yard. A building type with `works: '<place id>'` (js/defaults.js) has one, made since (b.lotPlan, js/lot-plan.js):
 * kept in b.resolved.lot ({ works: id, .. }), so a saved map keeps its yards. js/furniture.js F.yard draws on it.
 *   worksPlan.takes(type)               a type with a place of its own kind outside
 *   worksPlan.of(b, lot, type, room)    { fp, lot } like lotPlan.of's; room: [u0, u1, depth] of the lot; or null
 *   worksPlan.fill(out, b, rng)         the yard's doors, parking, vehicles and things (F.yard's lists)
 *   worksPlan.pieces(b)                 the furniture standing in the yard: [{ spec, u, v, a }]
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), WP = (MB.worksPlan = {}), Q = MB.worksRules, r2 = (v) => Math.round(v * 100) / 100;
  // (the shops js/trade-rules.js WORKS names have one too: tire shops, builders, a sign shop, a boat works)
  WP.def = (type) => { const w = type && (type.works || (MB.tradeRules && (MB.tradeRules.WORKS[type.id] || {}).venue)); return (w && (MB.venueDefs || {})[w]) || null; };
  WP.takes = (type) => { const d = WP.def(type); return !!(d && d.outside); };

  // The building's front, bw wide outside, its office at the left end or the right ('lo' | 'hi'): the same sums the
  // walls are drawn by (js/view3d.js dockWall): { doors: [{ a, b, u, w }], door: the front door's middle }
  WP.front = (def, bw, side) => {
    const X = (v) => (side === 'hi' ? bw - v : v), box = (u, w) => ({ a: r2(X(u) - w / 2), b: r2(X(u) + w / 2), u: r2(X(u)), w });
    if (def.works === true && def.id !== 'auto-garage') {
      const dw = def.id === 'boat-storage' ? Math.min(3.6, bw - 2.4) : Math.min(def.id === 'boat-repair' ? 5.6 : 4.8, bw - 3), u = bw / 2 + Math.max(0, (bw - dw) / 2 - 2.4) * 0.5;
      return { doors: [box(u, dw)], door: r2(X(u - dw / 2 - 1.1)), boat: true };
    }
    const office = Math.min(10, bw * 0.28), d0 = office + 1, d1 = bw - 1.6, pitch = (def.works && def.works.pitch) || 5, n = Math.max(1, Math.min(4, Math.floor((d1 - d0) / pitch)));
    const at = Array.from({ length: n }, (_, i) => d0 + ((d1 - d0) * (i + 0.5)) / n);
    return { doors: at.map((u) => box(u, 3.6)).sort((p, q) => p.a - q.a), door: r2(X(at[0] - 3.1 - 1.2)) };
  };

  // (the largest building that fits with a yard round it; a lot larger than that keeps its far end in grass)
  WP.of = (b, lot, type, room, f) => {
    const def = WP.def(type), [lo, hi, deep] = room, B = MB.buildings, sz = B.rng(b.seed, 'size'), k = sz(), flip = f.u[0] * f.v[1] - f.u[1] * f.v[0] < 0, side = B.rng(b.seed | 0, 'office')() < 0.5 ? 'lo' : 'hi';
    const w1 = type.maxWidth, w0 = type.minWidth, d1 = type.maxDepth, d0 = type.minDepth, start = 0.55 + 0.45 * k;
    for (let s = start; s >= -0.001; s = s > 0.001 && s < 0.14 ? 0 : s - 0.14) for (const [cw, cd] of [[1, 1], [1, 0.9], [0.9, 1], [1, 0.8], [0.88, 0.88], [0.8, 1], [0.8, 0.8], [0.7, 0.8], [0.7, 0.66]]) {
      const W = (hi - lo) * cw, D = deep * cd, w = r2(w0 + s * (w1 - w0)), d = r2(d0 + s * (d1 - d0)); if (W < w + 5 || D < d + 20) continue;
      const fr = WP.front(def, w, side), p = MB.worksCarve.carve({ W, D, w, d, doors: fr.doors, door: fr.door, back: w / 2, def }, { seed: b.seed | 0 }); if (!p || p.problems.length) continue;
      const over = hi - lo - W, u0 = lo + over / 2, U = (u) => r2(flip ? u0 + W - u : u0 + u), R = (r) => { const a = U(r[0]), c = U(r[2]); return [Math.min(a, c), r2(r[1]), Math.max(a, c), r2(r[3])]; };
      const bl = R(p.building), poly = [[bl[0], bl[1]], [bl[2], bl[1]], [bl[2], bl[3]], [bl[0], bl[3]]].map((q) => f.world(q[0], q[1])).map((q) => [r2(q[0]), r2(q[1])]), ww = bl[2] - bl[0], dd = bl[3] - bl[1], gt = p.gate.map(U).sort((x, y) => x - y);
      const turned = { left: 'right', right: 'left' };
      return {
        fp: { polygon: poly, area: ww * dd, w: ww, d: dd, ext: { u0: bl[0], u1: bl[2], v0: bl[1], v1: bl[3] }, irregular: false },
        lot: {
          works: def.id, building: bl, gate: gt, room: [r2(lo), r2(hi), r2(deep)], office: (side === 'hi') !== flip ? 'hi' : 'lo', door: r2(U(p.building[0] + fr.door)), doorAt: f.world(U(p.building[0] + fr.door), bl[1]).map(r2), boat: !!fr.boat,
          doors: fr.doors.map((q) => ({ u: U(p.building[0] + q.u), w: q.w })).sort((x, y) => x.u - y.u), drives: p.drives.map(R), walks: p.walks.map(R),
          areas: p.areas.map((a) => ({ kind: a.kind, rect: R(a.rect), face: flip ? turned[a.face] || a.face : a.face, at: a.at, ...(a.spaces.length ? { spaces: a.spaces.map(R) } : {}), ...(a.along ? { along: true } : {}) })),
        },
      };
    }
    return null;
  };

  const CARS = ['#d8d8d4', '#2a2c30', '#8e9296', '#6b1f1f', '#2f4566', '#b8b2a4', '#3f4a3e', '#c9c9c4'], VANS = ['#f0f0ec', '#e8e8e4', '#c9ccd0', '#2f4f7a', '#8a2f2a', '#3d4a3a'], BINS = ['#2f5a3a', '#2f4566', '#3a3d42', '#6b4a2a'], CANS = ['#8a3a2e', '#2f5a7a', '#5f6f4a', '#a8702f', '#6f7378', '#2f6b5f'], HULLS = ['#f2efe6', '#f2efe6', '#2a3a5a', '#1f3f38', '#7a2a24', '#dfe5e8'];
  // which way a space's vehicle looks: out to the drive
  const OUT = { front: [0, -1], back: [0, 1], left: [-1, 0], right: [1, 0], side: [1, 0] };
  WP.fill = (out, b, rng) => {
    const L = b.resolved.lot, bl = L.building, any = (l) => l[Math.floor(rng() * l.length)], company = any(VANS), full = { 'customer parking': 0.5, 'staff parking': 0.7, 'cars waiting': 0.85, 'cars done': 0.8, 'hull row': 0.92, 'trailer boats': 0.9, 'oil trucks': 0.75, 'van row': 0.75, 'pickup row': 0.75, 'tow drop': 0.6 };
    out.plan = L.works; out.gravel = L.boat || L.works === 'stone-yard' || L.works === 'construction-company'; out.office = L.office; out.gate = { u0: L.gate[0], u1: L.gate[1] };
    out.court = null; out.lane = null; out.back = null; out.paved = L.drives.map((r) => ({ u0: r[0], u1: r[2], v0: r[1], v1: r[3] })); out.greens = []; out.pads = []; out.walks = L.walks.map((r) => ({ u0: r[0], u1: r[2], v0: r[1], v1: r[3] }));
    if (L.boat) out.boatDoors.push({ u: L.doors[0].u, w: L.doors[0].w, man: L.door }); else out.bays = L.doors.map((d) => d.u);
    const put = (t, u, v, len, w, h, color, dir, more) => out.props.push(Object.assign({ t, u: r2(u), v: r2(v), along: !dir[0], len, w, h, color }, dir[0] ? { face: dir[0] } : {}, more));
    const boat = (r, dir, room, wide, small) => {
      const st = any(small ? ['power', 'power', 'skiff', 'wrap'] : ['wrap', 'wrap', 'sail', 'power', 'sail']), sail = st === 'sail' || (st === 'wrap' && !small && rng() < 0.5), beam = Math.min(wide - 0.9, (small ? 1.9 : 2.5) + rng() * 0.6), len = r2(Math.min(room - 0.6, (beam - 0.5) / 0.29)), skiff = st === 'skiff';
      put('boat', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, len, r2(beam), skiff ? 0.55 : sail ? len * 0.09 + 0.45 : len * 0.1 + 0.35, st === 'wrap' ? '#f4f6f7' : any(HULLS), dir, { style: st, keel: sail, stand: small ? 'trailer' : sail && rng() < 0.6 ? 'cradle' : 'jack', bow: rng() < 0.5 ? 1 : -1, mast: 0 });
    };
    for (const a of L.areas) {
      const K = Q.KINDS[a.kind], st = K.stands || (a.kind === 'customer parking' ? 'car' : null), r = a.rect, o = OUT[a.face], dir = a.along ? [o[1], o[0]] : o, w = r[2] - r[0], d = r[3] - r[1], c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
      if (a.kind === 'front green' || a.kind === 'spare ground') { out.greens.push({ u0: r[0], u1: r[2], v0: r[1], v1: r[3] }); continue; }
      out.pads.push({ kind: a.kind, u0: r[0], u1: r[2], v0: r[1], v1: r[3] });
      if (a.kind === 'dumpster') { const s = o[0] ? d : w, x = o[0] ? 1.7 / 2 : 0; put('dumpster', c[0], c[1], 1.9, 1.7, 1.25, any(BINS), o); void s; void x; continue; }
      if (a.kind === 'containers') { const n = a.spaces ? a.spaces : [r]; for (const q of n) { const qw = q[2] - q[0], qd = q[3] - q[1]; out.props.push({ t: 'container', u: r2((q[0] + q[2]) / 2), v: r2((q[1] + q[3]) / 2), along: qd > qw, len: 6.06, w: 2.44, h: 2.59, color: any(CANS) }); } continue; }
      for (const q of a.spaces || []) {
        const qw = q[2] - q[0], qd = q[3] - q[1], u = (q[0] + q[2]) / 2, v = (q[1] + q[3]) / 2; if (st === 'car' && !a.along) out.stalls.push({ u0: q[0], u1: q[2], v0: q[1], v1: q[3], ...(o[0] ? { across: true } : {}) });
        if (rng() > (full[a.kind] != null ? full[a.kind] : 0.8)) continue; const long = dir[0] ? qw : qd, wide = dir[0] ? qd : qw;
        if (st === 'boat' || st === 'small boat') boat(q, dir, long, wide, st === 'small boat');
        else if (st === 'car') put('car', u, v, 4.6, 1.85, 1.5, any(CARS), dir); else if (st === 'van') put('van', u, v, 5.9, 2, 2.5, company, dir);
        else if (st === 'pickup') put('pickup', u, v, 5.6, 2, 1.85, a.kind === 'pickup row' ? company : any(CARS), dir); else if (st === 'box truck') put('box-truck', u, v, 7.4, 2.4, 3.2, company, dir);
        else if (st === 'oil truck') put('box-truck', u, v, 8.6, 2.45, 2.9, company, dir, { cargo: 'oil' });
        else if (st === 'trailer') put('box-truck', u, v, 5.6, 2.1, 2.3, company, dir, { cargo: 'trailer' }); else if (st === 'machine') put('digger', u, v, 5.4, 2.2, 2.8, '#d9a21c', dir);
      }
    }
    const [lo, hi, deep] = L.room; out.lights.push({ u: (L.gate[0] + L.gate[1]) / 2 > (lo + hi) / 2 ? L.gate[0] - 0.8 : L.gate[1] + 0.8, v: 1.3 }); void deep; void bl;
  };

  // What has rolled into the room (plan.stands, js/venue-carve.js and js/venue-furnish.js), as the yard's own vehicles
  // (js/view3d.js standIns): the boats, cars and trucks of a works, the trucks in the paint of the ones outside
  WP.standIns = (b, plan) => {
    const l = plan.stands || []; if (!l.length) return []; const rng = MB.buildings.rng(b.seed | 0, 'standins'), any = (q) => q[Math.floor(rng() * q.length)];
    const y = MB.furniture.yard(b), own = y && y.props && y.props.find((p) => (p.t === 'van' || p.t === 'box-truck')), company = own ? own.color : any(VANS);
    return l.map((s) => {
      const [x0, y0, x1, y1] = s.rect, w = x1 - x0, d = y1 - y0, along = d >= w, room = Math.max(w, d), wide = Math.min(w, d), o = { u: r2((x0 + x1) / 2), v: r2((y0 + y1) / 2), along, face: rng() < 0.5 ? 1 : -1, z: s.z || 0 };
      const put = (t, len, wd, h, color, more) => Object.assign(o, { t, len: Math.min(len, room), w: Math.min(wd, wide), h, color }, more);
      if (s.what === 'boat' || s.what === 'boat on a trailer') {
        const tr = s.what !== 'boat', len = r2(room - (tr ? 0.9 : 0.5)), beam = r2(Math.min(wide - 0.15, len * 0.3 + 0.5)), sail = !tr && rng() < 0.3;
        return put('boat', len, beam, r2(len * 0.1 + 0.35), any(HULLS), { style: any(['power', 'power', 'skiff']), bow: rng() < 0.5 ? 1 : -1, mast: 0, keel: false, stand: tr ? 'trailer' : 'float', z: tr ? 0 : r2((s.z || 0) + 0.3), sail });
      }
      if (s.what === 'car') return put('car', 4.6, 1.85, 1.5, any(CARS)); if (s.what === 'van') return put('van', 5.9, 2, 2.5, company); if (s.what === 'pickup') return put('pickup', 5.6, 2, 1.85, company);
      if (s.what === 'box truck') return put('box-truck', 7.4, 2.4, 3.2, company); if (s.what === 'oil truck') return put('box-truck', 8.6, 2.45, 2.9, company, { cargo: 'oil' });
      if (s.what === 'forklift') return put('forklift', 3.4, 1.2, 2.2, any(['#d9a21c', '#c8541e'])); return put('yardtractor', 3.6, 1.8, 1.9, any(['#2f6b3a', '#8a2f2a', '#2f4f7a']));
    });
  };

  // The furniture in the yard (js/works-yard-*.js, MB.worksYard: a kind's area w x d, its face to the drive at y = d)
  const memo = new WeakMap();
  WP.pieces = (b) => {
    const L = b.resolved && b.resolved.lot, Y = MB.worksYard, F = MB.furnish; if (!L || !L.works || !Y || !F) return [];
    const had = memo.get(L); if (had) return had;
    const out = [], rnd = MB.buildings.rng(b.seed | 0, 'yardthings');
    L.areas.forEach((a, i) => {
      const fn = Y[a.kind]; if (!fn) return; const r = a.rect, w = r[2] - r[0], d = r[3] - r[1], side = a.face === 'left' || a.face === 'right' || a.face === 'side';
      // (from the area's own frame, its back left corner seen from the drive's far side, into the lot's)
      const T = { back: (x, y) => [r[0] + x, r[1] + y, 0], front: (x, y) => [r[2] - x, r[3] - y, Math.PI], right: (x, y) => [r[0] + y, r[3] - x, -Math.PI / 2], left: (x, y) => [r[2] - y, r[1] + x, Math.PI / 2] }[a.face === 'side' ? (r[2] < L.building[0] + 0.1 ? 'right' : 'left') : a.face];
      const S = { rnd, look: L.works, n: i, roll: (family, look, fix) => F.roll(family, MB.buildings.hash(`${b.seed}|yard|${i}|${k++}`), fix || F.families[family].styles[look] || look) }; let k = 0;
      for (const p of fn({ w: side ? d : w, d: side ? w : d, spaces: (a.spaces || []).length }, S)) { const [u, v, t] = T(p.x, p.y); out.push({ spec: p.spec, u: r2(u), v: r2(v), a: (p.a || 0) + t, kind: a.kind }); }
    });
    memo.set(L, out); return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
