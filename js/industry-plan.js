/* A warehouse, a trucking place, a repair or trade shop, a material yard or a factory on its lot in the app: the plan
 * js/ware-carve.js, js/truck-carve.js, js/trade-carve.js or js/factory-carve.js lays out for the lot it stands on, all in one form. Only one made since (b.industryPlan, js/buildings.js B.create) has it, kept in
 * b.resolved.industry with all its rooms, so what stands on a saved map keeps its building, its yard and its floors.
 *   industryPlan.takes(type)            a type laid out this way (OFF: the ones that wait)
 *   industryPlan.make(b, lot, type, o)  { fp, industry } for js/buildings.js, or null. o.floors: a count set by hand
 *   industryPlan.of(b)                  the plan, or null for a building without one:
 *     { family: 'ware' | 'truck' | 'trade' | 'factory', kind, way, truck, jp, lift, building: rect, room: [u0, u1, depth],
 *       shell: [{ rect, from, to }]     the walled parts, by floor (a deck for trucks under the floors above is left out)
 *       floors: [{ from, to, h, rect,
 *         rooms:  [{ id, kind, label, rect, open, along, goods }]  open: floor you walk straight on to from the next open one
 *         docks:  [{ at, face, w, use, level, spot }]   use: in, out, both, van, trash, ramp door, drive-in, bay, rail, quay
 *         doors:  [{ at, face, w, kind, leads: [id, id | 'out'] }]   kind: front, staff, steel, bay, room, lift, stair, cold
 *         stairs: [rect], lifts: [rect] }],
 *       lot: [{ kind, rect, n, along }], gates: [{ u, v, w, cars, house }], fences: [rect], stands: [rect] }
 * A trade place has more: yard (which kind of yard, or null), lot areas of kind 'plot' ({ how, label, face: the side its
 * things are reached from }), fence: [{ a, b }] in place of the rings, marks: [{ kind: 'scale', rect }], and d.h, how high a
 * bay door is.
 * A factory (kind: its flow, js/factory-rules.js Q.FLOWS) has more too:
 *   line, city, big (it has a door for large pieces), and lot areas of kind 'plot' ({ how: 'plant', label, m, fit, face })
 *   floors: ground, then upper ones; from and to are inclusive, and several floors laid out alike are one entry
 *     rooms of kind 'step', in the order of the work: { step: its row in Q.STEPS, m: its machine's row in Q.MACHINES, fit: a
 *       rect for each machine (or rack), cold, open: false for a step with walls of its own }
 *     rooms of kind 'dock floor': goes: 'in' | 'out' when they are apart; back: the goods come in from the quay or the siding
 *     the other rooms' kinds are Q.ROOMS; strip: 1 or 2, which side of the building it stands in; front: 'tasting' for an office that is one
 *     docks: use 'big' (the door large pieces leave by, at the ground; h: how high) and pit: true (a truck tips its grain under this one)
 *   escape: { at, face, from, to } or null: a steel stair outside, reached by a steel door on each floor from..to
 * A machine's front is on its rect's side toward the way it is worked from; machines stand in pairs, back to back.
 * A utility, a depot or a dock (js/utility-rules.js) comes in the factories' form: kind 'depot' | 'yard' | 'dock' | 'ferry' or its
 * flow, veh: what it is for; its lot areas may have as, places, pits, rail, lines, m and fit (see utility() below).
 * js/industry-live.js furnishes the families it names; the others have no rooms to walk into yet.
 * All in the lot's frame (B.frontFrame: u along the street, v back from it), meters. lift: how far the floor stands over
 * the court (a dock's height); a dock's level is how high its sill stands over the ground outside, flush with the floor
 * inside; ramp: a ramp outside runs up to it (a door lift trucks drive through). face: the way a door looks, from the
 * room leads[0] out of it. spot: where the truck stands. h: from this floor to the next.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), P = (MB.industryPlan = {}), W = MB.wareRules, T = MB.truckRules, Q = MB.tradeRules, FR = MB.factoryRules, UR = MB.utilityRules, memo = new Map(), r2 = (v) => Math.round(v * 100) / 100;
  const wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  P.OFF = new Set();
  P.family = (id) => (W.TYPES[id] ? 'ware' : T.TYPES[id] ? 'truck' : Q && Q.TYPES[id] ? 'trade' : FR && FR.TYPES[id] ? 'factory' : UR && UR.TYPES[id] ? 'utility' : null);
  P.takes = (type) => !!(type && !P.OFF.has(type.id) && P.family(type.id));
  P.of = (b) => (b && b.industryPlan && b.resolved && b.resolved.industry) || null;

  // the wall two rooms share: where its middle is and how long, looking from a into b
  const shared = (a, b) => {
    const u0 = Math.max(a[0], b[0]), u1 = Math.min(a[2], b[2]), v0 = Math.max(a[1], b[1]), v1 = Math.min(a[3], b[3]), e = 0.06;
    if (v1 - v0 > 0.9) { if (Math.abs(a[2] - b[0]) < e) return { at: [a[2], (v0 + v1) / 2], face: [1, 0], len: v1 - v0 }; if (Math.abs(a[0] - b[2]) < e) return { at: [a[0], (v0 + v1) / 2], face: [-1, 0], len: v1 - v0 }; }
    if (u1 - u0 > 0.9) { if (Math.abs(a[3] - b[1]) < e) return { at: [(u0 + u1) / 2, a[3]], face: [0, 1], len: u1 - u0 }; if (Math.abs(a[1] - b[3]) < e) return { at: [(u0 + u1) / 2, a[1]], face: [0, -1], len: u1 - u0 }; }
    return null;
  };
  // the way out through the wall of rect r nearest to a point on it
  const outOf = (r, at) => { const l = [[at[1] - r[1], [0, -1]], [r[3] - at[1], [0, 1]], [at[0] - r[0], [-1, 0]], [r[2] - at[0], [1, 0]]].map((q) => [Math.abs(q[0]), q[1]]).sort((a, b) => a[0] - b[0]); return l[0][1].slice(); };
  const holds = (r, at, e = 0.07) => at[0] > r[0] - e && at[0] < r[2] + e && at[1] > r[1] - e && at[1] < r[3] + e;
  const behind = (l, at, face) => l.find((a) => holds(a.rect, [at[0] - face[0] * 0.3, at[1] - face[1] * 0.3], 0.001)) || null; // (the room a door in an outside wall opens from)
  const ids = (l) => { const n = {}; return l.map((a) => { const k = a.kind.replace(/ /g, '-'); n[k] = (n[k] || 0) + 1; return Object.assign({ id: k + n[k] }, a); }); };
  const core = (rooms) => ({ stairs: rooms.filter((a) => a.kind === 'stair' || a.kind === 'stairs').map((a) => a.rect), lifts: rooms.filter((a) => a.kind === 'lift').map((a) => a.rect) });
  const doorKind = (a) => (a.kind === 'lift' ? 'lift' : /^stairs?$/.test(a.kind) ? 'stair' : a.cold ? 'cold' : 'room'), doorW = { lift: 2.2, stair: 1, cold: 2.4, room: 0.95 };

  // ---- a warehouse: its floor is drawn in its docks' own frame, turned here to lie on the lot
  function ware(b, type, o) {
    const w = o.hi - o.lo, t = W.TYPES[type.id], K = W.KINDS[t.kind], tall = !!(t.floors || K.floors), dry = /^(wharf|pier)$/.test(t.kind) && !o.water;
    const p = MB.wareCarve.carve({ W: w, D: o.deep, type: type.id, water: o.water, dry }, { seed: b.seed }); if (!p || p.problems.length) return null;
    const L = (r) => [r2(o.lo + r[0]), r2(r[1]), r2(o.lo + r[2]), r2(r[3])], X = (q) => [r2(o.lo + q[0]), r2(q[1])], lift = p.inside && !['wall', 'pier'].includes(p.way) ? MB.docks.SILL : 0, box = p.building, I = p.inside;
    const F = p.flipped ? (r) => [w - r[2], r[1], w - r[0], r[3]] : (r) => r, B0 = F(box), side = I && I.side, to = (x, y) => { const q = side === 'back' ? [B0[0] + x, B0[3] - y] : side === 'right' ? [B0[2] - y, B0[1] + x] : [B0[0] + x, B0[1] + y]; return p.flipped ? [w - q[0], q[1]] : q; };
    const R = (r) => { const a = to(r[0], r[1]), c = to(r[2], r[3]); return L([Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[0], c[0]), Math.max(a[1], c[1])]); }, turned = side === 'right', way = (v) => { const a = to(0, 0), c = to(v[0], v[1]); return [Math.round(c[0] - a[0]), Math.round(c[1] - a[1])]; }, B = L(box), floors = [];
    const n = tall ? Math.max(2, o.floors) : 1, room = (a) => { const q = W.AREAS[a.kind], out = { kind: a.kind, label: q.label, rect: R(a.rect), open: !!(q.way || q.truck || (q.stock && !q.cold)) }; if (q.cold) out.cold = true; if (q.truck || a.kind === 'truck way') out.trucks = true; if (q.stock) { out.stock = q.stock; out.along = ((a.along || 'y') === 'y') !== turned ? 'v' : 'u'; if (a.hand) out.hand = true; if (t.goods) out.goods = t.goods; } return out; };
    const inner = (rooms, doors) => { for (const a of rooms) if (!a.open) { const l = rooms.filter((q) => q !== a && q.open && !(q.trucks && q.kind === 'bay')).map((q) => [q, shared(a.rect, q.rect)]).filter((q) => q[1]).sort((x, y) => !!W.AREAS[y[0].kind].way - !!W.AREAS[x[0].kind].way || y[1].len - x[1].len); if (!l.length) continue; const k = doorKind(a), s = l[0][1]; doors.push({ at: s.at.map(r2), face: s.face, w: Math.min(doorW[k], r2(s.len - 0.3)), kind: k, leads: [a.id, l[0][0].id] }); } };
    if (!I) { const at = X(p.doors[0].at), rooms = ids([{ kind: 'counter', label: 'Rental counter', rect: B, open: false }]); floors.push({ from: 1, to: 1, h: 3.4, rect: B, rooms, docks: [], doors: [{ at, face: outOf(B, at), w: 1, kind: 'front', leads: [rooms[0].id, 'out'] }], stairs: [], lifts: [] }); }
    else {
      const rooms = ids(I.areas.map(room)), docks = [], doors = [], N = { near: [0, -1], far: [0, 1], left: [-1, 0], right: [1, 0] }; let j = 0;
      for (const d of I.doors) { const at = X(to(d.x, d.y)), face = way(N[d.side]), a = behind(rooms, at, face), id = a ? a.id : rooms[0].id; if (d.kind === 'dock' || d.kind === 'drive-in') docks.push(Object.assign({ at, face, w: d.w, use: d.kind === 'dock' ? 'both' : 'drive-in', level: lift, spot: L(p.stands[j++]) }, d.kind !== 'dock' && lift ? { ramp: true } : {})); else if (d.kind === 'cargo') docks.push({ at, face, w: d.w, use: K.through === 'quay' && o.water ? 'quay' : p.way === 'pier' ? 'quay' : 'rail', level: 0 }); else doors.push({ at, face, w: d.w, kind: d.kind, leads: [id, 'out'] }); }
      if (p.trucksIn) for (const s of p.stands) { const r = L(s), a = rooms.find((q) => q.trucks && holds(q.rect, mid(r))); if (a) docks.push({ at: [mid(r)[0], a.kind === 'bay' ? a.rect[3] : r[3]].map(r2), face: [0, -1], w: 2.6, use: 'bay', level: 0, spot: r }); }
      inner(rooms, doors); floors.push(Object.assign({ from: 1, to: 1, h: o.h, rect: B, rooms, docks, doors }, core(rooms)));
      if (n > 1) { const up = ids(I.up.map(room)), ds = []; inner(up, ds); floors.push(Object.assign({ from: 2, to: n, h: o.h, rect: B, rooms: up, docks: [], doors: ds }, core(up))); }
    }
    const NAME = { planting: 'green', grass: 'green', gate: 'lane', drive: 'lane', trailers: 'trailer row' }, lot = p.lot.map((a) => { const q = { kind: NAME[a.kind] || a.kind, rect: L(a.rect) }; if (a.n) q.n = a.n; if (a.along) q.along = a.along; if (a.back) q.back = true; return q; }), gates = p.gate ? [{ u: r2(o.lo + (p.gate.a + p.gate.b) / 2), v: 0, w: r2(p.gate.b - p.gate.a), cars: false, house: !!p.gate.house }] : [];
    const E = 0.25, fences = !p.gate ? [] : I ? (p.gate.house || p.way === 'back' ? [L([E, p.way === 'back' ? box[1] : E, w - E, o.deep - E])] : []) : [L([E, E, w - E, o.deep - E])];
    return { family: 'ware', kind: t.kind, way: p.way, truck: p.truck, lift, building: B, shell: [{ rect: B, from: 1, to: n }], floors, lot, gates, fences, stands: p.trucksIn ? [] : p.stands.map(L), n };
  }

  // ---- a trucking place: on the lot already
  function truck(b, type, o) {
    const kind = T.kindOf(type.id, o.jp), w = o.hi - o.lo, yard = !!T.YARDS[kind], n = yard ? 1 : o.floors, p = MB.truckCarve.carve({ W: w, D: o.deep, kind, floors: n, alley: o.alley }, { seed: b.seed }); if (!p || p.problems.length) return null;
    const L = (r) => [r2(o.lo + r[0]), r2(r[1]), r2(o.lo + r[2]), r2(r[3])], X = (q) => [r2(o.lo + q[0]), r2(q[1])], lift = yard ? T.SILL : 0, B = L(p.building), top = Math.max(...p.floors.map((f) => f.to || 1));
    const floors = p.floors.map((f) => {
      const rect = L(f.rect), rooms = ids(f.rooms.map((a) => { const q = T.IN[a.kind], c = { kind: a.kind, label: a.label || q.label, rect: L(a.rect), open: !!q.open }; if (q.trucks) c.trucks = true; if (a.round) c.round = true; return c; })), doors = [];
      for (const d of f.doors) { const at = X(d.at);
        if (d.out) { const face = outOf(rect, at), room = behind(rooms, at, face); if (room) doors.push({ at, face, w: d.out === 'visitors' ? 1.8 : 1, kind: d.out === 'visitors' ? 'front' : d.out === 'drivers' || d.out === 'staff' ? 'staff' : 'steel', leads: [room.id, 'out'] }); continue; }
        const on = rooms.filter((a) => holds(a.rect, at)), a = on.find((q) => q.kind === d.from), c = on.find((q) => q !== a && q.kind === d.to), s = a && c && shared(a.rect, c.rect); if (s) { const k = doorKind(a); doors.push({ at, face: s.face, w: Math.min(doorW[k], r2(s.len - 0.3)), kind: k, leads: [a.id, c.id] }); } }
      for (const a of rooms) if (/^(lift|stairs)$/.test(a.kind) && !doors.some((d) => d.leads[0] === a.id && d.leads[1] !== 'out')) { const s = rooms.filter((q) => q.open).map((q) => [q, shared(a.rect, q.rect)]).filter((q) => q[1]).sort((x, y) => !!x[0].trucks - !!y[0].trucks || y[1].len - x[1].len)[0], k = doorKind(a); if (s) doors.push({ at: s[1].at.map(r2), face: s[1].face, w: Math.min(doorW[k], r2(s[1].len - 0.3)), kind: k, leads: [a.id, s[0].id] }); }
      // (a truck bay's own door in the street wall)
      for (const a of rooms) if (a.trucks && /^truck (bay|way)$/.test(a.kind)) for (const face of [[0, -1], [0, 1]]) { const v = face[1] < 0 ? 1 : 3; if (Math.abs(a.rect[v] - rect[v]) > 0.05 || (a.kind === 'truck bay' && f.docks.some((d) => holds(a.rect, d.at) && d.face[1] !== face[1])) ) continue; doors.push({ at: [r2(mid(a.rect)[0]), a.rect[v]], face, w: Math.min(3.4, r2(wide(a.rect) - 0.5)), kind: 'bay', leads: [a.id, 'out'] }); }
      const docks = f.docks.map((d) => ({ at: X(d.at), face: d.face.map((q) => q || 0), w: T.DOCK, use: d.use, level: lift, spot: L(d.spot) })); for (const [i, d] of f.docks.entries()) { if (d.use === 'ramp door' && lift) docks[i].ramp = true; if (d.beside) docks[i].beside = true; if (d.curb) docks[i].curb = true; }
      return Object.assign({ from: f.from || 1, to: f.to || 1, h: o.h, rect, rooms, docks, doors }, core(rooms));
    });
    const deck = (f) => f.rooms.filter((a) => a.kind === 'truck deck' || a.kind === 'rampwell'), shell = [];
    for (const f of floors) for (const r of deck(f).length ? rest(f) : [f.rect]) shell.push({ rect: r, from: f.from, to: f.to });
    const lot = p.lot.map((a) => { const q = { kind: a.kind, rect: L(a.rect) }; if (a.n) q.n = a.n; if (/stalls|row/.test(a.kind)) q.along = a.down ? 'v' : a.along || 'u'; if (a.label) q.label = a.label; return q; });
    return { family: 'truck', kind, way: p.way, truck: p.truck, lift, building: B, shell, floors, lot, gates: p.gates.map((q) => ({ u: r2(o.lo + q.u), v: r2(q.v), w: r2(q.w), cars: !!q.cars })), fences: p.fences.map(L), stands: floors[0].docks.filter((d) => !holds(B, mid(d.spot), -0.1)).map((d) => d.spot), n: top };
  }
  // ---- a repair or trade shop, or a material yard: its floor is drawn from its big doors in, turned here to lie on the lot
  const BAYDOOR = (k, q, jp) => (q.boats ? 4.7 : q.cars === 'big' ? 4.3 : q.cars === 'row' ? 2.15 : jp ? 2.7 : q.cars ? 3.05 : 3.4);
  const LANES = /^(court|lane)$/;
  function trade(b, type, o) {
    const w = o.hi - o.lo, t = Q.TYPES[type.id], p = MB.tradeCarve.carve({ W: w, D: o.deep, type: type.id, fh: o.h }, { seed: b.seed }); if (!p || p.problems.length) return null; const K = Q.KINDS[t.kind];
    const L = (r) => [r2(o.lo + r[0]), r2(r[1]), r2(o.lo + r[2]), r2(r[3])], X = (q) => [r2(o.lo + q[0]), r2(q[1])], B = L(p.building), I = p.inside, n = 1 + I.ups.length;
    const room = (a) => { const q = { kind: a.kind, label: a.label, rect: L(MB.tradeCarve.toLot(p, a.rect)), open: !a.closed && a.kind !== 'stair' }; if (/^(bay|truck way)$/.test(a.kind)) q.cars = true; return q; };
    const inner = (rooms, doors) => { for (const a of rooms) if (!a.open) { const l = rooms.filter((q) => q !== a && q.open).map((q) => [q, shared(a.rect, q.rect)]).filter((q) => q[1]).sort((x, y) => (a.kind === 'stair' ? (y[0].label === 'Stair hall') - (x[0].label === 'Stair hall') : 0) || (y[1].len >= 1.14) - (x[1].len >= 1.14) || (y[0].kind === 'aisle') - (x[0].kind === 'aisle') || y[1].len - x[1].len); if (!l.length) continue; const k = doorKind(a), s = l[0][1]; doors.push({ at: s.at.map(r2), face: s.face, w: Math.min(doorW[k], r2(s.len - 0.3)), kind: k, leads: [a.id, l[0][0].id] }); } };
    const rooms = ids(I.areas.map(room)), doors = p.doors.map((d) => { const at = X(d.at), face = d.out.map((q) => Math.round(q) || 0), a = behind(rooms, at, face) || rooms[0], q = { at, face, w: d.w, kind: d.kind, leads: [a.id, 'out'] }; if (d.kind === 'bay') q.h = BAYDOOR(t.kind, K, o.jp); return q; }); if (K.cars !== 'row') inner(rooms, doors);
    const floors = [Object.assign({ from: 1, to: 1, h: o.h, rect: B, rooms, docks: [], doors }, core(rooms))]; I.ups.forEach((u, i) => { const up = ids(u.map(room)), ds = []; inner(up, ds); floors.push(Object.assign({ from: i + 2, to: i + 2, h: o.h, rect: B, rooms: up, docks: [], doors: ds }, core(up))); });
    const NAME = { planting: 'green', drive: 'lane', yard: 'plot', shed: 'plot', rack: 'plot', stack: 'plot', bins: 'plot', pad: 'plot', shedroom: 'plot' }; let lot = p.lot.map((a) => { const q = { kind: NAME[a.kind] || a.kind, rect: L(a.rect) }; if (q.kind === 'plot') (q.how = a.kind), (q.label = a.label); else if (a.kind === 'stalls') (q.n = a.n), (q.along = a.along || 'u'), (q.label = a.label); return q; });
    // (a way along the wall, between the shop and what stands behind it)
    lot = lot.flatMap((a) => { if (a.kind !== 'plot' || a.how !== 'yard') return [a]; const r = a.rect, s = shared(B, r); if (!s) return [a]; const k = s.face[1] ? 1 : 0, D = r[k + 2] - r[k], g = Math.min(1.2, D - 1.25), q = r.slice(), m = r.slice(); if (D < 2.15) return [{ kind: 'back yard', rect: r }]; if (s.face[k] > 0) (q[k] = r2(r[k] + g)), (m[k + 2] = q[k]); else (q[k + 2] = r2(r[k + 2] - g)), (m[k] = q[k + 2]); return [Object.assign(a, { rect: q }), { kind: 'walk', rect: m }]; });
    // which side of a plot its things are reached from: the lane's, a way's, the shop's
    reached(lot);
    // the way in: past the shop, or as wide as the doors on the street want it
    const bays = doors.filter((d) => d.kind === 'bay' && d.face[1] < 0), g = [r2(o.lo + p.gate.a), r2(o.lo + p.gate.b)], gate = p.way !== 'wall' ? g : B[1] > 4 && bays.length ? [Math.max(g[0], r2(Math.min(...bays.map((d) => d.at[0] - d.w / 2)) - 0.5)), Math.min(g[1], r2(Math.max(...bays.map((d) => d.at[0] + d.w / 2)) + 0.5))] : null, gates = gate ? [{ u: r2((gate[0] + gate[1]) / 2), v: 0, w: r2(gate[1] - gate[0]), cars: true }] : [];
    for (const a of lot) if (p.way === 'wall' && a.kind === 'lane') gates.push({ u: r2(mid(a.rect)[0]), v: 0, w: r2(wide(a.rect)), cars: true });
    return { family: 'trade', kind: t.kind, yard: p.yard, way: p.way, truck: p.truck, lift: 0, building: B, shell: [{ rect: B, from: 1, to: n }], floors, lot, gates, fences: [], fence: fenced(lot, B, [r2(o.lo), r2(o.hi), r2(o.deep)]), marks: p.marks.map((a) => ({ kind: a.kind, rect: L(a.rect) })), stands: [], up: n > 1 ? t.up : null, n };
  }
  const reached = (lot) => { for (const a of lot) if (a.kind === 'plot') { const l = lot.filter((q) => q !== a && /^(court|lane|walk|side way|back yard)$/.test(q.kind)).map((q) => [LANES.test(q.kind) ? 2 : 1, shared(a.rect, q.rect)]).filter((q) => q[1]).sort((x, y) => y[0] - x[0] || y[1].len - x[1].len), f = l.length ? l[0][1].face : [0, -1]; a.face = f[1] ? (f[1] > 0 ? 'back' : 'front') : f[0] > 0 ? 'right' : 'left'; } };

  // ---- a factory or a food plant: its floors are drawn in its docks' own frame, as a warehouse's are
  const WALLED = /^(cleanroom|gowning|servers|powerroom|gasroom|airroom|koji|syrup|prepress|smoke|plate|batch)$/; // (steps with walls of their own; so has every cold one)
  function factory(b, type, o) {
    const t = FR.TYPES[type.id], w0 = o.hi - o.lo, w = t.use ? Math.min(w0, t.use[0]) : w0, dp = t.use ? Math.min(o.deep, t.use[1]) : o.deep, lo = r2(o.lo + (w0 - w) / 2);
    const p = MB.factoryCarve.carve({ W: w, D: dp, type: type.id, water: o.water }, { seed: b.seed, levels: o.set }); if (!p || p.problems.length || (o.set && p.levels !== o.set)) return null;
    const I = p.inside, L = (r) => [r2(lo + r[0]), r2(r[1]), r2(lo + r[2]), r2(r[3])], X = (q) => [r2(lo + q[0]), r2(q[1])], box = p.building, B = L(box), n = p.levels, lift = ['wall', 'pier'].includes(p.way) || p.big ? 0 : MB.docks.SILL;
    const B0 = p.flipped ? [w - box[2], box[1], w - box[0], box[3]] : box, side = I.side, to = (x, y) => { const q = side === 'back' ? [B0[0] + x, B0[3] - y] : side === 'right' ? [B0[2] - y, B0[1] + x] : [B0[0] + x, B0[1] + y]; return p.flipped ? [w - q[0], q[1]] : q; };
    const R = (r) => { const a = to(r[0], r[1]), c = to(r[2], r[3]); return L([Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[0], c[0]), Math.max(a[1], c[1])]); }, way = (v) => { const a = to(0, 0), c = to(v[0], v[1]); return [Math.round(c[0] - a[0]) || 0, Math.round(c[1] - a[1]) || 0]; };
    // (work that needs a large floor under one roof stands high; the others as high as their pack has them)
    const h = n === 1 && t.fl[1] > 1 && t.fh < 7.5 ? Math.round((7.4 + B0x(b) * 2.4) * 10) / 10 : t.fh;
    const room = (a) => { const q = { kind: a.kind, label: MB.factoryCarve.nameOf(a, t), rect: R(a.rect), open: a.kind === 'aisle' || a.kind === 'dock floor' || (a.kind === 'step' && !a.cold && !WALLED.test(a.step)) }; if (a.kind === 'step') { q.step = a.step; q.m = a.m; q.fit = a.fit.map(R); } for (const k of ['cold', 'goes', 'back', 'strip', 'front']) if (a[k]) q[k] = a[k]; return q; };
    const inner = (rooms, doors) => { for (const a of rooms) if (!a.open) { const l = rooms.filter((q) => q !== a && q.open).map((q) => [q, shared(a.rect, q.rect)]).filter((q) => q[1]).sort((x, y) => (y[1].len >= 1.14) - (x[1].len >= 1.14) || (y[0].kind !== 'step') - (x[0].kind !== 'step') || y[1].len - x[1].len); if (!l.length) continue; const k = doorKind(a), s = l[0][1]; doors.push({ at: s.at.map(r2), face: s.face, w: Math.min(a.kind === 'step' && k === 'room' ? 1.8 : doorW[k], r2(s.len - 0.3)), kind: k, leads: [a.id, l[0][0].id] }); }
      const st = rooms.filter((a) => a.kind === 'step' && !a.open && !a.cold); for (let i = 1; i < st.length; i++) { const s = shared(st[i - 1].rect, st[i].rect); if (s && s.len > 1.4) doors.push({ at: s.at.map(r2), face: s.face, w: 1, kind: 'room', leads: [st[i - 1].id, st[i].id] }); } }; // (from one room with walls straight on into the next: changed, then into the clean room)
    const N = { near: [0, -1], far: [0, 1], left: [-1, 0], right: [1, 0] }, water = t.quay && o.water; let j = 0, escape = null;
    const floors = I.floors.map((F) => {
      const rooms = ids(F.areas.map(room)), docks = [], doors = [], ground = !F.from;
      if (ground) for (const d of I.doors) {
        const at = X(to(d.x, d.y)), face = way(N[d.side]), a = behind(rooms, at, face), id = a ? a.id : rooms[0].id;
        if (d.kind === 'dock' || d.kind === 'drive-in') { const q = { at, face, w: d.w, use: d.kind === 'drive-in' ? 'drive-in' : (a && a.goes) || 'both', level: lift, spot: L(p.stands[j++]) }; if (d.kind === 'drive-in') { if (FR.FLOWS[t.flow].pit && !t.nopit) q.pit = true; if (lift) q.ramp = true; } docks.push(q); }
        else if (d.kind === 'big') docks.push({ at, face, w: d.w, use: 'big', level: 0, h: r2(Math.min(h - 1.2, Math.max(4.4, h * 0.74))) });
        else if (d.kind === 'cargo') docks.push({ at, face, w: d.w, use: water ? 'quay' : 'rail', level: 0 });
        else { doors.push({ at, face, w: d.w, kind: d.kind, leads: [id, 'out'] }); if (d.kind === 'steel' && I.escape && !escape) escape = { at, face, from: 2, to: n }; }
      }
      else if (escape) { const a = behind(rooms, escape.at, escape.face); if (a) doors.push({ at: escape.at.slice(), face: escape.face.slice(), w: 1, kind: 'steel', leads: [a.id, 'out'] }); }
      inner(rooms, doors); return Object.assign({ from: F.from + 1, to: F.to + 1, h, rect: B, rooms, docks, doors }, core(rooms));
    });
    const NAME = { planting: 'green', grass: 'green', gate: 'lane', drive: 'lane', trailers: 'trailer row' }, lot = p.lot.map((a) => { const q = { kind: NAME[a.kind] || a.kind, rect: L(a.rect) }; if (a.n) q.n = a.n; if (a.along) q.along = a.along; if (a.back) q.back = true; if (a.kind === 'plot') Object.assign(q, { how: 'plant', label: a.label, m: a.m, fit: a.fit.map(L) }); return q; });
    for (const r of [[o.lo, 0, lo, dp], [lo + w, 0, o.hi, dp], [o.lo, dp, o.hi, o.deep]]) if (r[2] - r[0] > 0.02 && r[3] - r[1] > 0.02) lot.push({ kind: 'green', rect: r.map(r2), rest: true }); // (the part of a large parcel it leaves alone)
    reached(lot);
    const gates = p.gate ? [{ u: r2(lo + (p.gate.a + p.gate.b) / 2), v: 0, w: r2(p.gate.b - p.gate.a), cars: false, house: !!p.gate.house }] : [], E = 0.25, fences = p.gate && (p.gate.house || p.way === 'back') ? [L([E, p.way === 'back' ? box[1] : E, w - E, dp - E])] : [];
    return { family: 'factory', kind: t.flow, line: t.line, city: !!t.city, big: !!p.big, way: p.way, truck: p.truck, lift, building: B, shell: [{ rect: B, from: 1, to: n }], floors, lot, gates, fences, stands: p.stands.map(L), escape, n };
  }

  // ---- a depot, a tank yard, a dock or a ferry (js/utility-carve.js): on the lot already. In the factories' form, so that all
  // of theirs is drawn for it too: machines as m and fit on a room or a plot. More on its lot areas: as (what the plan calls it),
  // places (where a vehicle may stand: never drawn), rail ('u' or 'v'), lines (where the tracks run), m and fit on a quay or a
  // lane (hoists, a ramp, booths). water: false on a quay that has none behind it
  const ON = { planting: 'green', gate: 'lane', stop: 'lane', apron: 'court', tracks: 'court', stands: 'court', boats: 'court', queue: 'court' };
  function utility(b, type, o) {
    const t = UR.TYPES[type.id], w0 = o.hi - o.lo, w = t.use ? Math.min(w0, t.use[0]) : w0, dp = t.use ? Math.min(o.deep, t.use[1]) : o.deep, lo = r2(o.lo + (w0 - w) / 2), v1 = t.shape === 'dock' || t.shape === 'ferry' ? r2(o.deep - dp) : 0; // (by the water: the part of a deep lot at its back)
    const p = MB.utilityCarve.carve({ W: w, D: dp, type: type.id }, { seed: b.seed }); if (!p || p.problems.length) return null;
    const L = (r) => [r2(lo + r[0]), r2(v1 + r[1]), r2(lo + r[2]), r2(v1 + r[3])], X = (q) => [r2(lo + q[0]), r2(v1 + q[1])], B = L(p.building), V = UR.VEHICLES[t.veh], n = p.floors[p.floors.length - 1].to + 1, h = r2(Math.max(type.floorHeight || 4.4, V ? V.h + 1.4 : 4));
    const more = (q, a) => { for (const k of ['fit', 'places', 'pits']) if (a[k] && a[k].length) q[k] = a[k].map(L); if (a.m) q.m = a.m; for (const k of ['cold', 'round', 'rail', 'public']) if (a[k]) q[k] = a[k]; return q; };
    const floors = p.floors.map((F) => {
      const rooms = ids(F.areas.map((a) => more({ kind: a.kind, label: a.label, rect: L(a.rect), open: !!a.way }, a))), ground = !F.from;
      const doors = ground ? p.doors.map((d) => { const at = X(d.at), face = d.out.map((q) => Math.round(q) || 0), a = behind(rooms, at, face) || rooms[0], q = { at, face, w: d.w, kind: d.kind === 'big' ? 'bay' : d.kind, leads: [a.id, 'out'] }; if (q.kind === 'bay') q.h = V ? r2(V.h) : 3; return q; }) : [];
      for (const a of rooms) if (!a.open) { const l = rooms.filter((q) => q !== a && q.open).map((q) => [q, shared(a.rect, q.rect)]).filter((q) => q[1]).sort((x, y) => (y[0].kind === 'aisle') - (x[0].kind === 'aisle') || y[1].len - x[1].len); if (!l.length) continue; const k = doorKind(a), s = l[0][1]; doors.push({ at: s.at.map(r2), face: s.face, w: Math.min(a.m && k === 'room' ? 1.8 : doorW[k], r2(s.len - 0.3)), kind: k, leads: [a.id, l[0][0].id] }); }
      return Object.assign({ from: F.from + 1, to: F.to + 1, h, rect: B, rooms, docks: [], doors }, core(rooms));
    });
    const lot = p.lot.map((a) => { const q = more({ kind: ON[a.kind] || a.kind, rect: L(a.rect), label: a.label }, a); if (ON[a.kind]) q.as = a.kind; if (a.n) (q.n = a.n), (q.along = a.along || 'u'); if (a.lines) q.lines = a.lines.map((v) => r2(v1 + v)); if (a.kind === 'plot') { if (q.fit) q.how = 'plant'; else (q.kind = 'court'), (q.as = 'trailer places'); } if (a.kind === 'quay' && !o.water) q.water = false; return q; });
    // (the part of a large parcel it leaves alone; the way in runs through it to a dock at the back)
    const ways = p.lot.filter((a) => a.kind === 'gate').map((a) => L(a.rect)); if (v1 > 0.02) { let u = o.lo; for (const g of ways.sort((x, y) => x[0] - y[0])) { if (g[0] - u > 0.02) lot.push({ kind: 'green', rect: [u, 0, g[0], v1].map(r2), rest: true }); lot.push({ kind: 'lane', rect: [g[0], 0, g[2], v1].map(r2), as: 'way in' }); u = g[2]; } if (o.hi - u > 0.02) lot.push({ kind: 'green', rect: [u, 0, o.hi, v1].map(r2), rest: true }); }
    for (const r of [[o.lo, v1, lo, v1 + dp], [lo + w, v1, o.hi, v1 + dp]].concat(v1 ? [] : [[o.lo, dp, o.hi, o.deep]])) if (r[2] - r[0] > 0.02 && r[3] - r[1] > 0.02) lot.push({ kind: 'green', rect: r.map(r2), rest: true });
    reached(lot);
    const E = 0.25, gates = ways.map((g) => ({ u: r2(mid(g)[0]), v: 0, w: r2(wide(g)), cars: t.shape === 'ferry' })), fences = t.shape === 'yard' ? [L([E, E, w - E, dp - E])] : [];
    return { family: 'factory', kind: t.shape === 'barn' ? 'depot' : t.shape, veh: t.veh, way: t.shape, truck: o.jp ? 'jp' : 'box', lift: 0, building: B, shell: [{ rect: B, from: 1, to: n }], floors, lot, gates, fences, stands: [], escape: null, n };
  }
  const B0x = (b) => MB.buildings.rng(b.seed, 'industry-high')();

  // the fence round a yard: along the lot's own edges where the yard is, and before what stands in it on the street's side
  function fenced(lot, B, [lo, hi, dp]) {
    const E = 0.07, yard = (a) => /^(plot|back yard)$/.test(a.kind), kept = lot.some((a) => yard(a)), out = []; if (!kept) return out; const v0 = Math.min(...lot.filter(yard).map((a) => a.rect[1]));
    const run = (l, mk) => { l.sort((x, y) => x[0] - y[0]); let c = null; const put = () => c && c[1] - c[0] > 1 && out.push(mk(c)); for (const s of l) { if (c && s[0] < c[1] + 0.1) c[1] = Math.max(c[1], s[1]); else { put(); c = s.slice(); } } put(); }, back = (a) => a.kind !== 'green' && a.rect[3] > v0 + 0.1;
    for (const [k, e, u] of [[0, lo, lo + E], [2, hi, hi - E]]) run(lot.filter((a) => back(a) && Math.abs(a.rect[k] - e) < 0.06).map((a) => [Math.max(v0, a.rect[1]), a.rect[3]]), (c) => ({ a: [r2(u), r2(c[0])], b: [r2(u), r2(c[1])] }));
    run(lot.filter((a) => back(a) && Math.abs(a.rect[3] - dp) < 0.06).map((a) => [a.rect[0], a.rect[2]]), (c) => ({ a: [r2(c[0]), r2(dp - E)], b: [r2(c[1]), r2(dp - E)] }));
    for (const a of lot) if (yard(a) && a.face !== 'front' && (a.rect[1] < 0.1 || lot.some((q) => /^(green|walk)$/.test(q.kind) && Math.abs(q.rect[3] - a.rect[1]) < 0.06 && q.rect[0] < a.rect[2] - 0.5 && q.rect[2] > a.rect[0] + 0.5 && q.rect[1] < B[1] + 0.1))) out.push({ a: [a.rect[0], r2(a.rect[1] + E)], b: [a.rect[2], r2(a.rect[1] + E)] });
    return out;
  }
  // what is left of a floor without its truck deck, its round ramp and its lane: rects as large as they come
  function rest(f) {
    const open = f.rooms.filter((a) => a.kind === 'truck deck' || a.kind === 'rampwell' || (a.kind === 'truck way' && f.rooms.some((q) => q.kind === 'truck deck'))).map((a) => a.rect); let l = [f.rect];
    for (const c of open) l = l.flatMap((r) => { const a = [Math.max(r[0], c[0]), Math.max(r[1], c[1]), Math.min(r[2], c[2]), Math.min(r[3], c[3])]; if (wide(a) < 0.05 || deep(a) < 0.05) return [r]; return [[r[0], r[1], a[0], r[3]], [a[2], r[1], r[2], r[3]], [a[0], r[1], a[2], a[1]], [a[0], a[3], a[2], r[3]]].filter((q) => wide(q) > 0.05 && deep(q) > 0.05); });
    for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) if (i !== j) { const a = l[i], c = l[j]; if ((Math.abs(a[1] - c[1]) < 0.05 && Math.abs(a[3] - c[3]) < 0.05 && Math.abs(a[2] - c[0]) < 0.05) || (Math.abs(a[0] - c[0]) < 0.05 && Math.abs(a[2] - c[2]) < 0.05 && Math.abs(a[3] - c[1]) < 0.05)) { l[i] = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3])]; l.splice(j, 1); i = -1; break; } }
    return l.map((r) => r.map(r2));
  }

  // from one floor to the next: what goes on inside needs the height (racks of five or six, a truck in its bay)
  const HIGH = { big: [8.4, 10], small: [6.2, 7.6], cold: [8, 9.6], rail: [6.2, 7.4], wharf: [6.2, 7.4], pier: [6.8, 8], dc: [10.4, 12], 'dc jp': [7.4, 9], logistics: [6.6, 8], terminal: [5.8, 6.8], parcel: [5.6, 6.6] };
  P.make = (b, lot, type, set = {}) => {
    const B = MB.buildings, f = lot && B.frontFrame(lot); if (!f || !P.takes(type)) return null;
    const water = !!(((W.TYPES[type.id] && ['wharf', 'pier'].includes(W.TYPES[type.id].kind)) || (P.family(type.id) === 'factory' && FR.TYPES[type.id].quay) || (P.family(type.id) === 'utility' && /dock|ferry/.test(UR.TYPES[type.id].shape))) && B.waterBehind(lot)), key = JSON.stringify([type.id, b.seed, lot.polygon, lot.front, water, set.floors || 0]); let got = memo.get(key);
    if (got === undefined) { got = work(); if (memo.size > 300) memo.clear(); memo.set(key, got); }
    return got && { fp: Object.assign({}, got.fp, { frame: f }), industry: JSON.parse(JSON.stringify(got.industry)) };
    function work() {
      const room = MB.lotPlan.roomOf(lot.polygon.map(f.local), f.len); if (!room) return null;
      const [lo, hi, dp] = room, fam = P.family(type.id), jp = /^(oki|tk|rj)/.test(B.biomeIdOf(b, lot) || '');
      if (fam === 'factory') { const p = factory(b, type, { lo, hi, deep: dp, set: set.floors || 0, jp, water }); return p && done(p, jp); }
      if (fam === 'utility') { const p = set.floors && set.floors !== UR.TYPES[type.id].fl[0] ? null : utility(b, type, { lo, hi, deep: dp, jp, water }); return p && done(p, jp); }
      const kind = fam === 'ware' ? W.TYPES[type.id].kind : fam === 'trade' ? Q.TYPES[type.id].kind : T.kindOf(type.id, jp), one = fam === 'trade' ? !(set.floors > 1 && Q.TYPES[type.id].floors) : fam === 'ware' ? !(W.TYPES[type.id].floors || W.KINDS[kind].floors) : !!T.YARDS[kind];
      if (set.floors && one && set.floors !== 1) return null; // (floors put on by hand: an ordinary building again)
      const [f0, f1] = type.floors || [1, 1], x = B.rng(b.seed, 'floors')(), floors = set.floors || (type.tallShare != null && f1 > f0 ? (x < type.tallShare ? f1 : f0) : f0 + Math.floor(x * (f1 - f0 + 1)));
      const hr = one && fam !== 'trade' && HIGH[kind], h = Math.round((fam === 'trade' ? Math.max(3, type.floorHeight || 4) : hr ? hr[0] + B.rng(b.seed, 'industry-high')() * (hr[1] - hr[0]) : Math.max(4.4, type.floorHeight || 4.4)) * 10) / 10;
      const p = (fam === 'ware' ? ware : fam === 'trade' ? trade : truck)(b, type, { lo, hi, deep: dp, floors, h, jp, water, alley: true }); return p && done(p, jp);
      function done(p, jp) {
      // (a dock whose truck would stand in the street: loaded from the curb)
      for (const q of p.floors[0].docks) if (q.spot && q.spot[1] < -0.15) q.curb = true;
      const s = p.building, poly = [[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]].map((q) => f.world(q[0], q[1])).map((q) => [r2(q[0]), r2(q[1])]), w = wide(s), d = deep(s), n = p.n; delete p.n;
      return { fp: { polygon: poly, area: w * d, w, d, ext: { u0: s[0], u1: s[2], v0: s[1], v1: s[3] }, irregular: false }, industry: Object.assign(p, { jp, high: p.floors[0].h, storeys: n, room: [r2(lo), r2(hi), r2(dp)] }) };
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
