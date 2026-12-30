// Elevators that work, walking around inside a building whose rooms are drawn (js/inside-live.js): E at the doors calls
// the car, its doors open, you step in, choose a floor on a small panel, and ride. The saved rooms are left as they are:
// each floor's elevator is a piece of its plan (family `shaft`, kind lift or service, js/furnish-shafts.js), drawn with
// its car at the bottom and its doors still. Here that piece is taken apart as the room is put up: the walls, rails
// and weight stay the room's; the hall's doors are hung to slide; the car, one to a shaft however many floors, is a group
// of its own in the scene, lit by its own ceiling, so it is the same car whatever floor it stands at.
// The ride: with the doors shut you see only the car, so car and passenger are at the new floor at once, and its
// rooms are got ready round them while it "moves". The car has its own collision (js/walk.js W.setCar), no room's.
// Nobody is trapped: a car with someone in it and no floor chosen stands open; doors open again for whoever is in them.
// Loads after js/interiors-live.js.
(function () {
  const MB = window.MB, S = MB.stairShape, LL = MB.insideLive, IL = MB.interiorsLive, h = MB.util.h;
  const EL = (MB.elevators = {});
  const LIFT = /^(lift|service)$/, CALL = 1.9, WAIT = 4, SPEED = 1 / 0.9, OPEN = 0.6, SPEC = 'moving'; // (seconds the doors stand open; their speed; how open to walk through)
  const DOOR = { lift: 1.07, service: 1.22 }, DH = 2.13, SW = S.WALL; // (js/furnish-shafts.js)
  EL.enabled = true;

  // ---- which there are ---------------------------------------------------------------------------
  // A building's elevators: { key, kind, spec, stops: [{ floor, unit, frame, p }] }, a stop where its doors let out into a
  // room. One with fewer than two has nowhere to go: its doors stay shut, as they are drawn.
  const found = new WeakMap(); // (by js/inside-live.js L.of's answer, a new one when the building or its rooms change)
  const lifts = (p) => p.family === 'shaft' && LIFT.test(p.spec.kind);
  const spot = (r, p, x, y) => { const c = Math.cos(p.a), s = Math.sin(p.a); return MB.interiors.toMap(r.frame, p.x + c * x - s * y, p.y + s * x + c * y, 0); };
  const local = (r, m) => { const f = r.frame, x = m[0] - f.o[0], y = m[1] - f.o[1]; return [x * f.u[0] + y * f.u[1], x * f.n[0] + y * f.n[1]]; };
  // from a (the doors) to b (before them) in room q: nothing between, or a way through its wall
  const clear = (q, a, b) => {
    const { W, D } = q.g, [x, y] = local(q, a), [u, v] = local(q, b); if (x > 0.05 && x < W - 0.05 && y > 0.05 && y < D - 0.05) return true;
    const side = v - y > 0.5 ? 'front' : y - v > 0.5 ? 'back' : u > x ? 'left' : 'right', m = side === 'front' || side === 'back' ? x : y;
    return MB.roomFlat.unflat(q.g.plan).doors.some((d) => d.wall === side && Math.abs(d.x - m) < d.w / 2 - 0.2);
  };
  function of(o) {
    if (!o || o.wait || !EL.enabled) return null;
    let by = found.get(o); if (by) return by; by = new Map();
    for (const r of o.rooms) for (const p of MB.roomFlat.unflat(r.g.plan).pieces) {
      if (!lifts(p)) continue;
      let e = by.get(p.key); if (!e) by.set(p.key, (e = { key: p.key, kind: p.spec.kind, spec: p.spec, stops: [], shut: [] }));
      const [x, y] = spot(r, p, 0, -p.spec.d / 2 - 0.7), on = o.rooms.some((q) => q.floor === r.floor && LL.far(q, x, y, null, true) < 0.05);
      const s = { floor: r.floor, unit: r.unit, frame: r.frame, p, room: r.name }; (on ? e.stops : e.shut).push(s);
      // (which of its cars you can walk into here: elevators side by side in an older saved hall may have its wall across their doors)
      s.cars = Array.from({ length: p.spec.cars || 1 }, (_, i) => { const um = midOf(p.spec, i), a = spot(r, p, um, -p.spec.d / 2), b = spot(r, p, um, -p.spec.d / 2 - 0.7), q = o.rooms.find((c) => c.floor === r.floor && LL.far(c, b[0], b[1], null, true) < 0.05); return on && !!q && clear(q, a, b); });
    }
    for (const e of by.values()) { e.stops.sort((a, b) => a.floor - b.floor); e.can = Array.from({ length: e.spec.cars || 1 }, (_, i) => [...new Set(e.stops.filter((q) => q.cars[i]).map((q) => q.floor))]); e.works = e.can.some((l) => l.length > 1); }
    found.set(o, by); return by;
  }
  const building = (id) => { const b = MB.doc.get('buildings', id); return b && b.resolved ? of(LL.of(b)) : null; };
  // building b's (for tests, and for whoever asks which work)
  EL.of = (b) => { const by = of(LL.of(b)); return by ? [...by.values()].map((e) => ({ key: e.key, kind: e.kind, works: e.works, cars: e.spec.cars || 1, can: e.can, floors: e.stops.map((q) => q.floor), shut: e.shut.map((q) => q.floor) })) : []; };
  // (1: the floor at the ground, as an American building's; B, or B1, B2: under it)
  const label = (k, low) => (k >= 0 ? String(k + 1) : low < -1 ? 'B' + -k : 'B');

  // ---- its shapes --------------------------------------------------------------------------------
  const kept = new Map(); // (the pieces taken apart: by catalog, spec and what of it)
  const SAME = 30;
  function cut(C, spec, lod, name, test) {
    const k = C.cv + ':' + lod + ':' + name + ':' + JSON.stringify(spec); let g = kept.get(k); if (g) return g;
    const { mesh: m, meta } = C.F.build(spec, lod), ids = []; for (let t = 0; t < m.count; t++) if (test(m.parts[t])) ids.push(t);
    const pick = (a, n) => { const o = new Array(ids.length * n); ids.forEach((t, i) => { for (let j = 0; j < n; j++) o[i * n + j] = a[t * n + j]; }); return o; };
    g = C.F.grouped(spec, lod, { mesh: { count: ids.length, pos: pick(m.pos, 9), nrm: pick(m.nrm, 9), col: pick(m.col, 9), uv: pick(m.uv, 6), mats: pick(m.mats, 1) }, meta });
    if (lod === 0 && name === 'still' && MB.roomLight && C.F.shaded) g = MB.roomLight.shadePiece(g);
    kept.set(k, g); while (kept.size > SAME) kept.delete(kept.keys().next().value); return g;
  }
  // (an elevator of car i alone: the names of its parts end in its number)
  const mine = (i) => (n) => n.endsWith('.' + i);
  // a door leaf: closed, from its side to the middle of the doorway
  function leaf(C, THREE, spec, lod, set, host, part, i, k, um) {
    const dw = DOOR[spec.kind], own = mine(i), end = `.${i}.${k}`, car = part === 'car';
    const g = cut(C, Object.assign({}, spec, { span: car ? 'bottom' : 'middle' }), lod, part + end, car ? (n) => n === `car.door.${k}.${i}` && own(n) : (n) => n === 'hall.door' + end || n === 'hall.door.panel' + end);
    if (!g.tris) return null;
    const m = C.F.three(THREE, spec, lod, host.renderer, g, set), q = m.geometry; q.computeBoundingBox(); const { min, max } = q.boundingBox, e = car ? -0.003 : 0.0005, a = k ? um - e : um - dw / 2 - 0.012, b = k ? um + dw / 2 + 0.012 : um + e, s = (b - a) / (max.x - min.x);
    // (the car's are drawn slid back, some of one behind the car's side: put to their closed place and full width)
    q.translate(-min.x, 0, 0); q.scale(s, 1, 1); q.translate(a, 0, 0); m.castShadow = false; m.receiveShadow = true; m.userData.interior = true; m.userData.slide = (k ? 1 : -1) * (dw / 2 - 0.03);
    // (the dark rubber edge the car's two meet by, seen from inside as they shut)
    if (car) { const e9 = q.clone(), c9 = e9.attributes.color; e9.translate(-(k ? a : b), 0, 0); e9.scale(0.009 / (b - a), 1, 1); e9.translate(um, 0, -0.002); for (let j = 0; j < c9.count; j++) c9.setXYZ(j, 0.02, 0.02, 0.022); const r = new THREE.Mesh(e9, m.material); r.receiveShadow = true; m.add(r); }
    return m;
  }
  const midOf = (spec, i) => { const r = S.climb(spec.kind, spec.w, spec.d, spec.h).cars[i]; return (r[0] + r[2]) / 2 - spec.w / 2; };

  // A room being put up (js/interiors-live.js build): its pieces, those that move taken apart (built: its shapes by spec)
  EL.split = (C, b, list, built, lod) => {
    const by = of(LL.of(b)); if (!by) return list;
    return list.map((p) => {
      const e = lifts(p) && by.get(p.key); if (!e || !e.works) return p;
      const spec = Object.assign({}, p.spec, { [SPEC]: 1 }), g = cut(C, p.spec, lod, 'still', (n) => !/^(car\.|cable|hall\.door)/.test(n));
      built.set(JSON.stringify(spec), g); return Object.assign({}, p, { spec });
    });
  };
  // and its hall doors, hung in the room's group to slide
  EL.hang = (C, THREE, grp, list, set, lod) => {
    const host = MB.view3d.walkHost(), out = (grp.userData.lifts = []);
    for (const p of list) if (p.spec[SPEC]) for (let i = 0; i < (p.spec.cars || 1); i++) {
      const spec = Object.assign({}, p.spec); delete spec[SPEC]; const g = new THREE.Group(), leaves = [0, 1].map((k) => leaf(C, THREE, spec, lod, set, host, 'hall', i, k, midOf(spec, i))).filter(Boolean);
      g.position.set(p.x, p.z || 0, -p.y); g.rotation.y = p.a; leaves.forEach((m) => g.add(m)); grp.add(g); out.push({ key: p.key, i, leaves });
    }
  };

  // ---- what is bumped into -------------------------------------------------------------------------
  const quad = (out, at, A, B, z0, z1) => { const p = (q, z) => { const m = at(q[0], q[1]); out.push(m[0], m[1], z); }; p(A, z0); p(B, z0); p(B, z1); p(A, z0); p(B, z1); p(A, z1); };
  // the room's plan without them (its floor whole again under a car), and their walls, a gap where the doors stand open
  EL.plan = (room) => {
    const by = room.at.laid ? building(room.id) : null; if (!by || !room.grp.userData.lifts || !room.grp.userData.lifts.length) return room.plan;
    const on = new Set(room.grp.userData.lifts.map((q) => q.key)); return Object.assign({}, room.plan, { pieces: room.plan.pieces.filter((p) => !on.has(p.key)) });
  };
  EL.walls = (room, out) => {
    const l = room.grp.userData.lifts; if (!l || !l.length) return;
    for (const p of room.plan.pieces) {
      if (!lifts(p) || !l.some((q) => q.key === p.key)) continue; const { w: W, d: D } = p.spec, c = Math.cos(p.a), s = Math.sin(p.a), H = p.z1 || p.spec.h;
      const at = (u, v) => { const x = u - W / 2, y = v - D / 2; return [p.x + c * x - s * y, p.y + s * x + c * y]; }, dw = DOOR[p.spec.kind], gaps = l.filter((q) => q.key === p.key).map((q) => { const m = midOf(p.spec, q.i) + W / 2; return { a: m - dw / 2, b: m + dw / 2, open: EL.open(room.id, p.key, q.i, room.at.laid.floor) }; }).sort((q, r) => q.a - r.a);
      let u = 0; for (const g of [...gaps, { a: W, b: W }]) { for (const v of [0, SW]) if (g.a - u > 0.01) quad(out, at, [u, v], [g.a, v], 0, H); if (g.b > g.a) { quad(out, at, [g.a, 0], [g.a, SW], 0, H); quad(out, at, [g.b, 0], [g.b, SW], 0, H); quad(out, at, [g.a, 0], [g.b, 0], DH, H); if (!g.open) quad(out, at, [g.a, SW / 2], [g.b, SW / 2], 0, DH); } u = g.b; }
      quad(out, at, [0, 0], [0, D], 0, H); quad(out, at, [W, 0], [W, D], 0, H); quad(out, at, [0, D], [W, D], 0, H);
    }
  };

  // ---- the cars --------------------------------------------------------------------------------------
  // One called at least once: { id, key, i, e, at: its floor, t: how open, phase, group, ... }, let go when it is shut and
  // you are well away. phase: shut, coming, opening, open, closing, riding
  const cars = new Map(), name = (id, key, i) => id + '|' + key + '|' + i, park = new Map(); // (park: where each was left)
  EL.open = (id, key, i, floor) => { const c = cars.get(name(id, key, i)); return !!c && c.at === floor && c.t >= OPEN; };
  EL.cars = () => [...cars.values()].map((c) => ({ id: c.id, key: c.key, i: c.i, at: c.at, to: c.to, t: +c.t.toFixed(2), phase: c.phase, ready: !!c.grp, inside: inside(c, MB.walk.where()) })); // (for tests)
  const stop = (c, floor) => c.e.stops.find((q) => q.floor === floor);
  // a stop's place on the map: the doorway's middle and which way is in
  function place(e, i, q) {
    const p = q.p, um = midOf(p.spec, i), m = spot(q, p, um, -p.spec.d / 2), d = spot(q, p, um, -p.spec.d / 2 + 1), v = [d[0] - m[0], d[1] - m[1]];
    return { x: m[0], y: m[1], v, u: [v[1], -v[0]], z: q.frame.z, turn: Math.atan2(q.frame.u[1], q.frame.u[0]) + p.a, mid: spot(q, p, 0, 0) };
  }
  // (u along the doors from their middle, v in from the hall's face of them)
  const rel = (P, me) => { const x = me.x - P.x, y = me.y - P.y; return [x * P.u[0] + y * P.u[1], x * P.v[0] + y * P.v[1]]; };
  const inner = (e) => { const r = S.climb(e.kind, e.spec.w, e.spec.d, e.spec.h).cars[0], w = r[2] - r[0]; return { hu: w / 2 - 0.18, v0: SW + 0.075, v1: r[3] - 0.34 }; };
  // (where to stand before a car's doors on a floor: for tests)
  EL.door = (b, key, i, floor) => { const by = of(LL.of(b)), e = by && by.get(key), q = e && e.stops.find((s) => s.floor === floor); return q ? place(e, i, q) : null; };
  const level = (P, me) => Math.abs(me.z - P.z) < 1.6;
  const inside = (c, me) => { if (!c.P || !level(c.P, me)) return false; const [u, v] = rel(c.P, me), n = inner(c.e); return Math.abs(u) < n.hu + 0.2 && v > n.v0 - 0.05 && v < n.v1 + 0.2; };
  const doorway = (c, me) => { if (!c.P || !level(c.P, me)) return false; const [u, v] = rel(c.P, me); return Math.abs(u) < DOOR[c.e.kind] / 2 + 0.3 && v > -0.45 && v < inner(c.e).v0 + 0.3; };

  function carTris(c) {
    const out = [], P = c.P, n = inner(c.e), at = (u, v) => [P.x + P.u[0] * u + P.v[0] * v, P.y + P.u[1] * u + P.v[1] * v], g = DOOR[c.e.kind] / 2, z = P.z, H = z + 2.4, v0 = n.v0, vb = n.v0 + 0.05;
    quad(out, at, [-n.hu, v0], [-n.hu, n.v1], z, H); quad(out, at, [n.hu, v0], [n.hu, n.v1], z, H); quad(out, at, [-n.hu, n.v1], [n.hu, n.v1], z, H);
    for (const v of [v0, vb]) { quad(out, at, [-n.hu, v], [-g, v], z, H); quad(out, at, [g, v], [n.hu, v], z, H); quad(out, at, [-g, v], [g, v], z + DH, H); }
    if (c.t < OPEN) quad(out, at, [-g, v0], [g, v0], z, z + DH);
    for (const k of [z, H]) { const [a, b, d, e] = [[-n.hu, k === z ? -0.2 : v0], [n.hu, k === z ? -0.2 : v0], [n.hu, n.v1], [-n.hu, n.v1]].map((q) => at(...q)); out.push(a[0], a[1], k, b[0], b[1], k, d[0], d[1], k, a[0], a[1], k, d[0], d[1], k, e[0], e[1], k); }
    return out;
  }
  // (its floor runs out over the sill to the hall's: between the two is a hand's breadth that belongs to no room)
  // (told to the walker again when a car comes to a floor, or its doors open or shut)
  function solid() {
    const on = [...cars.values()].filter((c) => c.P && c.grp && c.phase !== 'coming' && c.phase !== 'shut'), t = on.flatMap(carTris);
    MB.walk.setCar(t.length ? t : null, on.map((c) => { const n = inner(c.e), a = -0.2, v = (a + n.v1) / 2, P = c.P; return { cx: P.x + P.v[0] * v, cy: P.y + P.v[1] * v, ux: P.u[0], uy: P.u[1], hu: n.hu + 0.1, hd: (n.v1 - a) / 2, z: P.z }; }));
  }

  async function make(c) {
    const room = IL.inner.standing.get(c.id + '/' + (stop(c, c.at) || c.e.stops[0]).unit) || [...IL.inner.standing.values()].find((q) => q.id === c.id && q.at.laid), C = room && room.C; if (!C) return;
    const host = MB.view3d.walkHost(), THREE = host.THREE, spec = Object.assign({}, c.e.spec, { span: 'bottom' }), set = IL.inner.takeSet(C), grp = new THREE.Group(), own = mine(c.i);
    const body = C.F.three(THREE, spec, 0, host.renderer, cut(C, spec, 0, 'car' + c.i, (n) => n.startsWith('car.') && !n.startsWith('car.door.') && own(n)), set); body.castShadow = false; body.userData.interior = true; grp.add(body);
    const um = midOf(spec, c.i); c.leaves = [0, 1].map((k) => leaf(C, THREE, spec, 0, set, host, 'car', c.i, k, um)).filter(Boolean); c.leaves.forEach((m) => grp.add(m));
    // (its ceiling's lamps: they light the car, and a little of the floor before it)
    const n = inner(c.e), y0 = -spec.d / 2, vm = y0 + (n.v0 + n.v1) / 2; c.lamps = [-0.6, 0.6].map((u) => ({ at: [um + u, 2.1, -vm], color: 0xffedd0, power: 1.9, range: 5, box: [um - n.hu - 0.2, -(y0 + n.v1 + 0.1), um + n.hu + 0.2, -(y0 - 0.3)] }));
    grp.name = 'elevator:' + c.id + '/' + c.key; grp.traverse((o) => { if (o.isMesh) o.userData.interior = true; }); c.grp0 = grp; c.set = set; c.C = C; put(c); slide(c);
    if (host.renderer.compileAsync) { try { await Promise.race([host.renderer.compileAsync(grp, host.camera, host.scene), new Promise((q) => setTimeout(q, 3000))]); } catch (e) { /* compiled on sight */ } }
    if (cars.get(name(c.id, c.key, c.i)) !== c) { gone(c); return; }
    grp.visible = false; host.scene.add(grp); c.grp = grp;
  }
  const gone = (c) => { const g = c.grp0; if (g) { if (g.parent) g.parent.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); IL.inner.giveSet(c.C, c.set); } c.grp0 = c.grp = null; };
  function put(c) {
    const q = stop(c, c.at); if (!q) return; c.P = place(c.e, c.i, q); const g = c.grp0; if (!g) return;
    g.position.set(c.P.mid[0], c.P.z, -c.P.mid[1]); g.rotation.y = c.P.turn; g.updateMatrixWorld(true); c.C.F.setRoomLights(MB.view3d.walkHost().THREE, c.lamps, g.matrixWorld, { bounce: 0.3, wall: 0.1 }, c.set);
  }
  // the doors to where they are: the car's, and the hall's of the floor it is at
  const ease = (t) => t * t * (3 - 2 * t);
  function slide(c) {
    const k = ease(c.t); for (const m of c.leaves || []) m.position.x = m.userData.slide * k;
    for (const room of IL.inner.standing.values()) if (room.id === c.id && room.at.laid) for (const l of room.grp.userData.lifts || []) if (l.key === c.key && l.i === c.i) for (const m of l.leaves) m.position.x = room.at.laid.floor === c.at ? m.userData.slide * k : 0;
  }
  // (a room's way through the doors made or closed: only when it changes)
  function through(c) {
    const now = c.at + (c.t >= OPEN ? 'open' : 'shut'); if (now === c.way) return; c.way = now;
    for (const room of IL.inner.standing.values()) if (room.id === c.id && (room.grp.userData.lifts || []).some((l) => l.key === c.key)) room.tris = null;
    const cur = IL.inner.cur(); if (cur && cur.id === c.id) IL.inner.solids(cur);
    solid();
  }
  const stands = (c, floor) => { const q = stop(c, floor), room = q && IL.inner.standing.get(c.id + '/' + q.unit), cur = IL.inner.cur(); return !!room && room.lod === 0 && !!cur && !!cur.solid && cur.solid.has(room.key); };

  // ---- called, stepped into, ridden -----------------------------------------------------------------
  // the elevator you stand before (or in): { c?, id, e, i, floor, d }
  function here(me) {
    if (!EL.enabled || MB.walk.state !== 'walking' || (MB.ride && MB.ride.riding && MB.ride.riding())) return null;
    for (const c of cars.values()) if (inside(c, me)) return { c, id: c.id, e: c.e, i: c.i, floor: c.at, d: 0, in: true };
    const cur = IL.inner.cur(); if (!cur || !cur.at.laid) return null; const by = building(cur.id); if (!by) return null; let best = null;
    for (const e of by.values()) { if (!e.works) continue; for (const q of e.stops) { if (Math.abs(me.z - q.frame.z) > 1.5) continue; for (let i = 0; i < (e.spec.cars || 1); i++) { if (e.can[i].length < 2 || !e.can[i].includes(q.floor)) continue; const P = place(e, i, q), [, v] = rel(P, me), d = Math.hypot(P.x - me.x, P.y - me.y); if (v < 0.1 && d < CALL && (!best || d < best.d)) best = { c: cars.get(name(cur.id, e.key, i)), id: cur.id, e, i, floor: q.floor, d }; } } }
    return best;
  }
  EL.near = () => { const q = here(MB.walk.where()); return q ? q.d : null; };
  EL.prompt = () => {
    const q = here(MB.walk.where()); if (!q) return ''; const c = q.c;
    if (q.in) return c.phase === 'riding' || c.pick != null ? '' : c.panel ? '' : 'E: choose a floor';
    if (!c || c.phase === 'shut') return 'E: call the elevator'; if (c.phase === 'coming') return c.to === q.floor ? 'The elevator is on its way' : 'E: call the elevator';
    return c.at === q.floor ? (c.phase === 'closing' ? 'E: hold the doors' : '') : 'E: call the elevator';
  };
  EL.use = () => {
    const q = here(MB.walk.where()); if (!q) return false; let c = q.c;
    if (q.in) { if (c.phase === 'riding') return true; if (c.pick != null) { c.pick = null; return true; } if (c.panel && c.hot != null) return EL.pick(c.hot); c.panel = !c.panel; c.hot = null; draw(c); return true; }
    if (!c) { const k = name(q.id, q.e.key, q.i); c = { id: q.id, key: q.e.key, i: q.i, e: q.e, at: park.has(k) ? park.get(k) : q.e.can[q.i][0], t: 0, phase: 'shut', wait: 0, pick: null, to: null }; if (!q.e.can[q.i].includes(c.at)) c.at = q.e.can[q.i][0]; cars.set(k, c); }
    call(c, q.floor); run(); return true;
  };
  function call(c, floor) {
    if (c.phase === 'riding') return; c.wait = 0;
    if (c.at === floor && c.phase !== 'coming') { c.phase = c.t < 1 ? 'opening' : 'open'; c.to = null; if (!c.grp0) { c.phase = 'coming'; c.to = floor; c.left = 0.5; } return; }
    c.to = floor; if (c.phase === 'shut' || c.phase === 'coming') { c.phase = 'coming'; c.left = Math.min(3.5, 0.6 + 0.6 * Math.abs(c.at - floor)); } else c.phase = 'closing';
  }
  // the floor chosen: the doors shut once you are clear of them
  EL.pick = (floor) => {
    const c = [...cars.values()].find((q) => inside(q, MB.walk.where())); if (!c || c.phase === 'riding' || !c.e.can[c.i].includes(floor)) return false;
    c.panel = false; c.hot = null; c.typed = ''; if (floor !== c.at) c.pick = floor; draw(c); return true;
  };

  let raf = 0, lastT = 0, held = null;
  const run = () => { if (!raf) { lastT = 0; raf = requestAnimationFrame(tick); } };
  function tick(now) {
    raf = 0; if (MB.walk.state !== 'walking') { EL.reset(); return; }
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000), me = MB.walk.where(); lastT = now;
    for (const [k, c] of [...cars]) {
      // (its building changed: the same elevator again in the new rooms; none there now: let go)
      const b = MB.doc.get('buildings', c.id), o = b && b.resolved ? LL.of(b) : null, by = o && of(o), e = by && by.get(c.key);
      if (!o || (!o.wait && !(e && e.can[c.i] && e.can[c.i].length > 1 && e.can[c.i].includes(c.at)))) { gone(c); cars.delete(k); solid(); continue; }
      if (e && e !== c.e) { c.e = e; put(c); c.way = ''; }
      const was = c.phase, inn = inside(c, me); step(c, dt, me, inn);
      if (c.grp) { c.grp.visible = c.phase !== 'shut' && c.phase !== 'coming'; const cur = IL.inner.cur(); if (cur && cur.set) c.set.env.value = cur.set.env.value; }
      if (was !== c.phase && (was === 'shut' || was === 'coming' || c.phase === 'shut')) c.way = '';
      slide(c); through(c);
      if (inn && !c.was && c.phase !== 'riding') { c.panel = true; c.hot = null; } // (stepped in: the panel)
      if (!inn) c.panel = false; c.was = inn; c.block = c.pick != null && doorway(c, me); draw(c);
      if (c.phase === 'shut' && c.P && (Math.hypot(me.x - c.P.x, me.y - c.P.y) > 25 || Math.abs(me.z - c.P.z) > 12)) { park.set(k, c.at); gone(c); cars.delete(k); solid(); }
    }
    if (cars.size) raf = requestAnimationFrame(tick); else show(null);
  }
  function step(c, dt, me, inn) {
    if (c.phase === 'coming') {
      if (!c.grp && !c.making) { c.making = true; make(c).catch((e) => console.warn('elevator', e)).finally(() => { c.making = false; }); }
      c.left -= dt; if (c.left > 0 || !c.grp) return; c.at = c.to; c.to = null; put(c); c.phase = 'opening'; c.wait = 0; return;
    }
    if (c.phase === 'opening') { c.t = Math.min(1, c.t + dt * SPEED); if (c.t >= 1) { c.phase = 'open'; c.wait = 0; } return; }
    if (c.phase === 'open') {
      if (c.pick != null) { if (!inn) c.pick = null; else if (!doorway(c, me)) c.phase = 'closing'; return; }
      if (inn || doorway(c, me)) { c.wait = 0; return; }
      c.wait += dt; if (c.wait > WAIT) c.phase = 'closing'; return;
    }
    if (c.phase === 'closing') {
      // (someone in the doors, or in the car with no floor chosen, or stepped out of it again: they open)
      if (doorway(c, me) || (inn && c.pick == null) || (!inn && c.pick != null)) { if (!inn) c.pick = null; c.to = null; c.phase = 'opening'; return; }
      c.t = Math.max(0, c.t - dt * SPEED); if (c.t > 0) return;
      if (c.pick != null) { c.phase = 'riding'; c.from = c.at; c.to = c.pick; c.pick = null; c.went = 0; c.took = Math.min(6, 1.6 + 0.7 * Math.abs(c.to - c.from)); c.moved = false; }
      else if (c.to != null) { const f = c.to; c.phase = 'shut'; call(c, f); } else c.phase = 'shut';
      return;
    }
    if (c.phase === 'riding') {
      c.went += dt;
      if (!c.moved && c.went > 0.3) { const z = c.P.z; c.at = c.to; put(c); solid(); if (inn) MB.walk.lift(c.P.z - z); c.moved = true; IL.check(); return; }
      // (its rooms there and stood on; one that will not come is not waited for longer than this)
      if (c.moved && c.went >= c.took && (stands(c, c.at) || c.went > c.took + 12)) { c.phase = 'opening'; c.to = null; c.was = true; c.panel = false; }
    }
  }

  // ---- the panel --------------------------------------------------------------------------------------
  let el = null, sig = '';
  const floorsOf = (c) => [...c.e.can[c.i]].sort((a, b) => b - a);
  function draw(c) {
    if (c.panel || c.phase === 'riding' || c.pick != null) { held = c; show(c); } else if (held === c) { held = null; show(null); }
  }
  function show(c) {
    if (!c) { sig = ''; if (el) { el.remove(); el = null; } return; }
    const fl = floorsOf(c), low = fl[fl.length - 1], ride = c.phase === 'riding', k = Math.min(1, Math.max(0, (c.went - 0.3) / Math.max(0.1, c.took - 0.6))), at = ride ? Math.round(c.from + (c.to - c.from) * k) : c.at, goal = ride ? c.to : c.pick;
    const s = [name(c.id, c.key, c.i), ride, at, goal, c.hot, c.typed, fl.join(), c.block].join('/'), home = MB.view3d.walkHost().renderer.domElement.parentElement; if (s === sig && el && el.isConnected) return; sig = s;
    const up = goal != null && goal > c.at ? '▲' : goal != null && (goal < c.at || goal < c.from) ? '▼' : ride && c.to > c.from ? '▲' : '';
    const box = h('div', { class: 'walk-lift', role: 'dialog', 'aria-label': 'Choose a floor' },
      h('div', { class: 'walk-lift-now' }, label(at, low) + (ride || goal != null ? ' ' + (c.from != null && ride ? (c.to > c.from ? '▲' : '▼') : up) : '')),
      h('div', { class: 'walk-lift-floors' + (fl.length > 6 ? ' many' : '') }, fl.map((f) => h('button', { class: 'chip' + (f === goal || f === c.hot ? ' on' : '') + (f === c.at && !ride ? ' here' : ''), disabled: ride ? true : null, 'data-floor': f, onclick: () => EL.pick(f) }, label(f, low)))),
      ride || (goal != null && !c.block) ? null : h('div', { class: 'walk-lift-help' }, goal != null ? 'Step in, clear of the doors' : 'Type a floor, or turn the wheel and press E'));
    if (el) el.replaceWith(box); else home.appendChild(box); el = box; if (!el.isConnected) home.appendChild(el);
  }
  // (js/walk.js asks first) keys in the car: a floor's number typed, B for the basement, Esc puts the panel away or stops the doors shutting
  EL.key = (k) => {
    const c = held; if (!c || c.phase === 'riding' || !inside(c, MB.walk.where())) return false;
    if (k === 'escape') { if (c.pick != null) c.pick = null; else if (!c.panel) return false; c.panel = false; c.hot = null; c.typed = ''; draw(c); return true; }
    if (!c.panel || !/^[0-9b]$/.test(k)) return false; const fl = floorsOf(c), low = fl[fl.length - 1], all = fl.map((f) => [label(f, low), f]);
    let t = (c.typed || '') + k.toUpperCase(); if (!all.some(([l]) => l.startsWith(t))) t = k.toUpperCase(); const may = all.filter(([l]) => l.startsWith(t)), is = may.find(([l]) => l === t); clearTimeout(c.timer); c.typed = may.length ? t : '';
    if (is) { c.hot = is[1]; if (may.length === 1) EL.pick(is[1]); else c.timer = setTimeout(() => { if (held === c && c.panel && c.typed === t) EL.pick(is[1]); }, 900); } draw(c); return true;
  };
  // the wheel, with the panel up: the floor over or under
  EL.wheel = (dy) => { const c = held; if (!c || !c.panel || c.phase === 'riding') return false; const fl = floorsOf(c), i = fl.indexOf(c.hot != null ? c.hot : c.at); c.hot = fl[Math.max(0, Math.min(fl.length - 1, i + (dy > 0 ? 1 : -1)))]; c.typed = ''; draw(c); return true; };

  EL.reset = () => { cancelAnimationFrame(raf); raf = 0; for (const c of cars.values()) { clearTimeout(c.timer); gone(c); } cars.clear(); held = null; show(null); if (MB.walk.setCar) MB.walk.setCar(null); };
  MB.doc.on('load', () => { EL.reset(); park.clear(); });
})();
