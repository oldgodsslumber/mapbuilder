// A building whose inside was drawn in the Building Designer (design.inside, js/designer-inside.js), walked into on the
// map: every hall and place of every floor a room of its own (js/interiors-live.js), its stairs and elevators in them.
//
// The whole inside is worked out once and saved with the design, as a shop's room is with its building
// (js/room-bake.js): design.laid, newest first, [{ k: what it was drawn as, cv: the furniture catalog's version,
// r: "media:<hash>" }]. Every copy of the design on the map has that one. Drawn differently, it is worked out again, the
// one before standing until then; never otherwise, whatever this code becomes.
//   the record: { format, fp: the design's outline then, fh, style, zones: [{ id, floor, name, hall, rect, s: the side its
//   frame's front is on, o: that frame's origin, W, D, leaves, plan }] }, all in the design's meters (x east, y north)
//   z, fh: in a design with floors of several heights (js/designer.js levels), where it stands and how high its floor is;
//   repeat: it is there on that many floors, one over the other; low: how deep the basement is, where not as a floor
//   leaves: doors hung here, not in the plan: a stairwell's, and the building's own doors on a hall:
//   { x, y (the place's meters), t: [along], n: [the way it swings], w, out: a door of the building }
(function () {
  const MB = window.MB, N = MB.inside, D = MB.doc, L = (MB.insideLive = {});
  const KEEP = 4, WAIT = 2500, T = 0.06, E = 0.15, FORMAT = 1, r3 = (v) => Math.round(v * 1000) / 1000;
  const designOf = (b) => { const d = b && b.designId ? D.get('designs', b.designId) : null; return d && d.inside && d.inside.some((z) => !z.shaft) ? d : null; };
  const kit = () => MB.designer.kit;

  // ---- worked out and saved ------------------------------------------------------------------
  const facts = (d) => { const K = kit(), n = K.topFloor(d) + 1, P = Array.from({ length: n }, (_, k) => K.outlines(d, k)), Q = P.map((_, k) => K.ways(d, k)); if (N.low(d.inside)) { P[-1] = K.outlines(d, -1); Q[-1] = K.ways(d, -1); } const { H, fh } = N.heights(d, K.fhOf(d)); return { P, Q, H, fh, own: K.levels(d), style: N.styleOf(d) || null, house: N.house(d) }; };
  // (what it was drawn as: the design's own fields, never what this code makes of them, so a saved inside stays the one
  // it is. Its name and its colors change nothing inside)
  const plain = (v) => (Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter((k) => !/^(laid|name)$|colou?r|material/i.test(k)).sort().map((k) => [k, plain(v[k])])) : v);
  let keys = new WeakMap(); D.on('op', (op) => { if (op && op.path === 'designs') keys = new WeakMap(); }); // (a design changes in place)
  const keyOf = (d) => { if (!keys.has(d)) { const t = JSON.stringify([d.inside, plain(Object.assign({}, d, { inside: 0 }))]); keys.set(d, N.hash(t) + t.length.toString(36)); } return keys.get(d); };
  const jobs = [], pool = [];
  // (a worker that stops is let go and its job given once more to another: { dead } when that stops as well)
  const pump = () => {
    while (jobs.length) {
      let w = pool.find((q) => !q.on);
      if (!w && pool.length < 3) {
        w = { on: null, w: new Worker('js/furnish-worker.js?v=545') }; const me = w, end = (p) => { const j = me.on; me.on = null; if (j) j.ok(p); pump(); };
        w.w.onmessage = (e) => end(e.data.plan || { fail: e.data.error || 'nothing came back' });
        w.w.onerror = () => { const j = me.on; me.on = null; me.w.terminate(); if (pool.includes(me)) pool.splice(pool.indexOf(me), 1); if (j && !j.again) { j.again = true; jobs.unshift(j); } else if (j) j.ok({ fail: 'the worker stopped', dead: true }); pump(); };
        pool.push(w);
      }
      if (!w) return; w.on = jobs.shift(); w.w.postMessage({ inside: w.on.q, id: 1 });
    }
  };
  // (what the designer has worked out already is not worked out twice)
  const ask = (q) => { const sound = (p) => { if (p && p.dead) throw new Error('part of it could not be worked out'); return p; }, had = !q.op && MB.designer.inside.worked && MB.designer.inside.worked(JSON.stringify(q)); return had ? Promise.resolve(had) : new Promise((ok) => { jobs.push({ q, ok }); pump(); }).then(sound); };
  const rest = () => { jobs.length = 0; for (const w of pool.splice(0)) w.w.terminate(); };

  // (the hall's paint for the shafts in it, a shade up: a piece is lit less than a wall is, and would read as another color)
  const paler = (fin) => { let c = fin && fin.wall; if (typeof c === 'string') c = parseInt(c.replace('#', ''), 16); return Number.isFinite(c) ? [16, 8, 0].reduce((n, k) => n | (Math.min(246, Math.round(((c >> k) & 255) * 1.4 + 12)) << k), 0) : null; };
  async function workOut(d, f) {
    const { P, Q, H, fh, own, style, house } = f, at = (k) => (own && own[k] ? N.level(own[k]) : { H, fh }), list = N.reach(d.inside, P.length - 1), more = { H, ...house }, F = MB.furnish, zones = [];
    const one = async (z, a, polys) => {
      const key = JSON.stringify(a.q); let p = await ask(a.q); if (!z.hall) N.settled(a, p); if (!p || !p.json) {
        // (it can't be built: a plain furnished room in its place, never a hole in the floor)
        const { W, D, door, windows, seed } = a.q, bare = !z.hall && door ? await ask({ hall: true, seed: seed || 1, W, D, keep: [], doors: [{ wall: 'front', x: door.x, w: door.w }], windows: (windows || []).filter((w) => w.wall !== 'front'), ...more, ...(own ? { H: a.q.H } : {}) }) : null;
        return Object.assign(a, { z, plan: bare && bare.json ? bare : null, json: (bare && bare.json) || null });
      }
      const { use } = N.editsOver(z, key, a.frame, N.outOfWay(z, p, a.frame, list, polys), p); let json = p.json; if (use.length) { const q = await ask({ op: 'edit', json, edits: use }); if (q && q.json) json = q.json; }
      return Object.assign(a, { z, plan: p, json });
    };
    // (stairs and elevators run only between floors with something on them: a stairwell with nowhere left to go stays locked)
    const used = (k) => list.some((z) => !z.shaft && N.on(z, k)), real = list.map((q) => { if (!q.shaft) return q; let a = q.floor, b = q.to; while (b > a && !used(b)) b--; while (a < b && !used(a)) a++; return a === q.floor && b === q.to ? q : Object.assign({}, q, { floor: a, to: b, nowhere: a === b }); }).filter((q) => !q.nowhere || !N.SHAFTS[q.shaft].open);
    const low = N.low(list), floors = await Promise.all((low ? [P[-1], ...P] : P).map(async (polys, i) => {
      const k = i + low, high = own ? Object.assign({}, more, { H: at(k).H }) : more;
      const here = list.filter((z) => z.floor === k && !z.shaft), rooms = await Promise.all(here.filter((z) => !z.hall).map((z) => one(z, N.ask(z, list, polys, Q[k], high), polys)));
      const halls = await Promise.all(here.filter((z) => z.hall).map((z) => { const ids = new Set(N.besideHall(z, list, Q[k]).map((q) => q.id)); return one(z, N.askHall(z, list, polys, Q[k], N.intoHall(z, rooms.filter((a) => ids.has(a.z.id))), high), polys); }));
      return [...halls, ...rooms];
    }));
    floors.forEach((all, i) => {
      const k = i + low;
      const mine = new Map(all.map((a) => [a.z.id, a])), shafts = real.filter((q) => q.shaft && k >= q.floor && k <= q.to), got = [];
      for (const a of all) {
        if (!a.json) continue; const z = a.z, box = a.frame.toBox, plan = MB.roomFlat.plan(JSON.parse(a.json)), g = { id: z.id, floor: k, name: z.name, hall: !!z.hall, ...(z.tall > 1 ? { tall: z.tall } : {}), ...(own ? { z: at(k).z, fh: at(k).fh } : {}), ...(z.repeat > 1 ? { repeat: z.repeat } : {}), ...(z.sees ? { sees: z.sees } : {}), rect: z.rect, s: z.hall ? 's' : a.entry.s, o: a.frame.back(0, 0), W: a.frame.W, D: a.frame.D, leaves: [], plan };
        plan.cuts = N.holes(z, real).map(box); plan.ceilCuts = shafts.filter((q) => (N.SHAFTS[q.shaft].open || q.shaft === 'stairwell') && q.to > k && Math.min(q.rect[2], z.rect[2]) > Math.max(q.rect[0], z.rect[0]) && Math.min(q.rect[3], z.rect[3]) > Math.max(q.rect[1], z.rect[1])).map((q) => box(q.rect));
        // (the building's own doors on a hall: hung here, a hall's plan has only ways through)
        // (and on a place's side walls, where its floor let one be cut: js/inside-plan.js through)
        // (in a bare room every leaf is as drawn, js/inside.js N.askBare)
        if (z.bare) for (const d of a.q.doors) { if (d.wall === 'inner' || !d.hang) continue; const flat = d.wall === 'front' || d.wall === 'back', h9 = d.hang, top = d.top || 2.1; g.leaves.push({ x: r3(flat ? d.x : d.wall === 'left' ? 0 : g.W), y: r3(flat ? (d.wall === 'front' ? 0 : g.D) : d.x), t: flat ? [1, 0] : [0, 1], n: { front: [0, 1], back: [0, -1], left: [1, 0], right: [-1, 0] }[d.wall], w: d.w, ...(h9.out ? { out: true } : {}), ...(h9.steel ? { steel: true } : {}), ...(h9.fine ? { fine: true } : {}), ...(h9.color != null ? { color: h9.color } : {}), ...(h9.roll ? { roll: top } : top > 2.15 ? { h: top } : {}) }); }
        else for (const o of Q[k]) if (o.kind === 'door') { const [x, y] = a.frame.to(o.x, o.y), e = a.frame.to(o.x + o.n[0], o.y + o.n[1]), nx = e[0] - x, ny = e[1] - y, out = 0.8, W = g.W, Dp = g.D, wall = Math.abs(ny) > 0.7 ? (ny < 0 ? 'front' : 'back') : nx < 0 ? 'left' : 'right', /* (its way out as the room is turned) */ dist = { front: Math.abs(y), back: Math.abs(y - Dp), left: Math.abs(x), right: Math.abs(x - W) }[wall], on = plan.doors.find((q) => q.wall === wall && Math.abs(q.x - (wall === 'front' || wall === 'back' ? x : y)) < q.w / 2); if (dist < out && on && (z.hall || (on.kind === 'opening' && (on.top || /left|right/.test(wall))))) g.leaves.push({ x: r3(x), y: r3(y), t: wall === 'front' || wall === 'back' ? [1, 0] : [0, 1], n: { front: [0, 1], back: [0, -1], left: [1, 0], right: [-1, 0] }[wall], w: r3(on.top ? Math.min(o.w, on.w) : o.w), out: true, ...(o.steel ? { steel: true } : {}), ...(on.top ? { roll: on.top, color: o.color } : {}) }); }
        got.push(g);
      }
      // the stairs and elevators of this floor, each a piece of the place it stands in, or lets out into
      for (const q of shafts) {
        const m = [(q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2], open = N.SHAFTS[q.shaft].open, land = N.landing(q, list, P[k], k).on, inIt = N.at(list.filter((z) => !z.shaft), k, ...m), g = got.find((z) => inIt && z.id === inIt.id) || got.find((z) => land && z.id === land.id) || got[0]; if (!g) continue;
        const a = mine.get(g.id), f9 = N.shaftFrame(q), [x, y] = a.frame.to(...m), ang = ((f9.turn - a.frame.turn) * Math.PI) / 180, span = q.nowhere ? 'top' : k === q.floor ? 'bottom' : k === q.to ? 'top' : 'middle';
        const high = at(k).fh, spec = F.shaftSpec({ kind: q.shaft, h: high, ...(q.long ? { long: q.long, split: N.splits(q, high) } : {}), cars: q.cars || 1, span, look: N.shaftLook(style), against: open ? N.against(q, list, P[k], k).join('+') : '', seed: 1, leaf: false, wall: g.hall ? paler(((g.plan.areas || [])[0] || {}).finish) : null });
        g.plan.pieces.push({ zone: 0, family: 'shaft', spec, x: r3(x), y: r3(y), z: 0, a: ang, rect: a.frame.toBox(q.rect), z0: 0, z1: high, group: null, role: 'stairs', on: null, key: 'shaft:' + q.id, seats: [], surfaces: [], fixed: true, inWall: true });
        // (over the top of open stairs, one more of the hall's own chandeliers)
        const hung = open && k === q.to && g.plan.pieces.find((p) => p.family === 'light' && p.spec.kind === 'chandelier');
        if (hung) { const dx = r3(x) - hung.x, dy = r3(y) - hung.y; g.plan.pieces.push(Object.assign({}, hung, { x: r3(x), y: r3(y), rect: [hung.rect[0] + dx, hung.rect[1] + dy, hung.rect[2] + dx, hung.rect[3] + dy].map(r3), key: 'over:' + q.id })); }
        if (q.shaft === 'stairwell') { const c = a.frame.to(...f9.back(f9.W / 2, 0.07)), e = a.frame.to(...f9.back(f9.W / 2 + 1, 0.07)), o = a.frame.to(...f9.back(f9.W / 2, -1)); g.leaves.push({ x: r3(c[0]), y: r3(c[1]), t: [Math.round(e[0] - c[0]), Math.round(e[1] - c[1])], n: [Math.round((o[0] - c[0])), Math.round((o[1] - c[1]))], w: 0.92, ...(q.nowhere ? { locked: true } : {}) }); }
      }
      for (const g of got) { g.plan = MB.roomFlat.flat(g.plan); zones.push(g); }
    });
    // dug: the ground taken out for the basement, its rooms' rects and those of the stairs down to it, joined
    // (what is buried beside the building apart from what is under it: a hall that runs on into a tunnel is cut at the wall)
    const holes = low ? [...list.filter((z) => z.floor < 0 && !z.shaft), ...real.filter((z) => z.shaft && z.floor < 0)].map((z) => z.rect) : [], apart = (d.sections || []).filter((s) => s.buried).map((s) => N.around(s.footprint));
    const part = (r, b) => [Math.max(r[0], b[0]), Math.max(r[1], b[1]), Math.min(r[2], b[2]), Math.min(r[3], b[3])], some = (r) => r[2] - r[0] > 0.1 && r[3] - r[1] > 0.1;
    const under = holes.filter((r) => !apart.some((b) => some(part(r, b)))), beside = apart.flatMap((b) => N.joined(holes.map((r) => part(r, b)).filter(some))), all = (l) => (l.length + beside.length > 8 ? N.cover(l, 8 - beside.length) : l);
    const dug = low ? (apart.length ? [...all(N.joined(under)), ...N.joined(beside)].slice(0, 8) : N.joined(holes)) : null;
    return { format: FORMAT, fp: d.footprint, fh, style, zones, ...(dug ? { dug } : {}), ...(own && dug ? { low: own[-1].fh } : {}) };
  }

  const loaded = new Map(), loading = new Set(), bad = new Set(), told = new Set(); // by ref
  // (one that cannot be read: worked out again, and that is started once)
  const lost = (ref) => { bad.add(ref); if (!told.has(ref)) { told.add(ref); later(); } };
  const keep = (ref, o) => { loaded.delete(ref); loaded.set(ref, o); while (loaded.size > 8) loaded.delete(loaded.keys().next().value); }; // (the ones not used for longest go)
  async function load(ref) {
    if (loading.has(ref)) return; loading.add(ref);
    try {
      const rec = await MB.media.get(ref); if (!rec) { lost(ref); return; }
      const o = JSON.parse(new TextDecoder().decode(await new Response(new Blob([rec.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); if (o.format > FORMAT) { lost(ref); return; }
      keep(ref, o);
    } catch (e) { console.warn('the inside of a design', e); lost(ref); } finally { loading.delete(ref); }
  }
  // the design's saved inside to show: as it is drawn now, else the one before; { ref, cv, }: its record by read(ref), null while it loads
  const saved = (d) => { const l = (Array.isArray(d.laid) ? d.laid : []).filter((e) => e && !bad.has(e.r)); if (!l.length) return null; const k = keyOf(d), e = l.find((q) => q.k === k) || l[0]; return { ref: e.r, cv: e.cv || 1, now: e.k === k }; };
  const read = (ref) => { const o = loaded.get(ref); if (o) keep(ref, o); else load(ref); return o || null; };
  const failed = new Set();
  async function bake(d) {
    const f = facts(d), k = keyOf(d), t0 = performance.now(), rec = await workOut(d, f); if (!rec.zones.length) { failed.add(k); return; }
    const ref = await MB.media.put(await MB.roomBake.packed(JSON.stringify(rec)), 'application/octet-stream'), now = D.get('designs', d.id); L.took = Math.round(performance.now() - t0);
    bad.delete(ref); if (!now || keyOf(now) !== k) return; // (changed meanwhile: worked out again)
    // (outside the undo history, as a building's room is)
    keep(ref, rec); now.laid = [{ k, cv: MB.catalogs.now, r: ref }, ...(now.laid || []).filter((e) => e.k !== k)].slice(0, KEEP); D.poke('bake');
  }
  const missing = () => { const on = new Set(D.list('buildings').map((b) => b.designId).filter(Boolean)); return D.list('designs').filter((d) => on.has(d.id) && designOf({ designId: d.id }) && !failed.has(keyOf(d)) && !(d.laid || []).some((e) => e.k === keyOf(d) && !bad.has(e.r))); };
  let timer = 0, run = null; L.enabled = true;
  L.busy = () => !!run;
  L.all = () => run || (run = (async () => {
    await null; try { let l; while (L.enabled && D.world && (l = missing()).length) { if (!(await MB.interiorsLive.load())) return; const k = keyOf(l[0]); try { await bake(l[0]); } catch (e) { console.warn('the inside of', l[0].name, e); failed.add(k); } } } finally { run = null; rest(); }
  })());
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (D.world && L.enabled) L.all(); }, WAIT); };
  D.on('load', () => { loaded.clear(); bad.clear(); told.clear(); failed.clear(); later(); }); D.on('change', (c) => { if (!c || c.kind !== 'bake') later(); });

  // ---- on the map ----------------------------------------------------------------------------
  // The design's meters to the map's, from where its outline's corners came to stand (turned and moved, never mirrored)
  const fit = (fp, R) => {
    let i = 0, best = 0; fp.forEach((p, k) => { const q = fp[(k + 1) % fp.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; i = k; } });
    const A = fp[i], B = fp[(i + 1) % fp.length], a0 = Math.atan2(B[1] - A[1], B[0] - A[0]);
    let got = null; // (a nearly square one fits turned as well: the closest, and the corners in their own order before the rest)
    for (let k = 0; k < R.length; k++) for (let j = 1; j < R.length; j++) {
      const p = R[k], q = R[(k + j) % R.length]; if (Math.abs(Math.hypot(q[0] - p[0], q[1] - p[1]) - best) > 0.06) continue;
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]) - a0, c = Math.cos(a), s = Math.sin(a), to = (x, y) => [p[0] + (x - A[0]) * c - (y - A[1]) * s, p[1] + (x - A[0]) * s + (y - A[1]) * c];
      const off = fp.map((v) => { const w = to(v[0], v[1]); return Math.min(...R.map((r) => Math.hypot(r[0] - w[0], r[1] - w[1]))); }), sum = off.reduce((m, v) => m + v, 0) / off.length + (k === i && j === 1 ? 0 : 0.03);
      if (off.every((v) => v < 0.12) && (!got || sum < got.sum)) got = { sum, to, dir: (x, y) => [x * c - y * s, x * s + y * c], from: (x, y) => { const u = x - p[0], v = y - p[1]; return [A[0] + u * c + v * s, A[1] - u * s + v * c]; } };
    }
    return got;
  };
  const places = new WeakMap(); // building's resolved -> { ref, of }
  // The rooms of building b, null when its inside was never drawn (or cannot stand in it): { ref, cv, rooms: [...] },
  // rooms [] while they are being read or worked out. A room: { unit, floor, name, rect, frame: js/interiors.js I.toMap's }
  L.of = (b) => {
    const d = L.enabled && b.resolved ? designOf(b) : null; if (!d) return null; const e = saved(d); if (!e) return failed.has(keyOf(d)) ? null : { rooms: [], wait: true }; const wins = MB.view3d.buildingWins(b.id) || [], had = places.get(b.resolved); if (had && had.ref === e.ref && had.wins === wins) return had.of; // (its windows are found again when the ground under it moves)
    const rec = wins.length ? read(e.ref) : null; if (!rec) return { rooms: [], wait: true };
    const X = fit(d.footprint, b.resolved.footprint), z0 = Math.min(...wins.filter((w) => w.h >= 1.9).map((w) => w.z - w.h / 2)); if (!X || !Number.isFinite(z0)) { places.set(b.resolved, { ref: e.ref, wins, of: null }); return null; }
    const TURN = { s: [[1, 0], [0, 1]], n: [[-1, 0], [0, -1]], e: [[0, 1], [-1, 0]], w: [[0, -1], [1, 0]] };
    const of = { ref: e.ref, made: e.ref + '@' + z0.toFixed(2), cv: e.cv, X, z0, fh: rec.fh, style: rec.style, dug: rec.dug || null, beside: (d.sections || []).filter((s) => s.buried).map((s) => s.footprint), low: rec.low || rec.fh, rooms: rec.zones.flatMap((g) => Array.from({ length: g.repeat || 1 }, (_, i) => { const fh = g.fh || rec.fh; return { unit: 'in:' + g.id + (i ? '@' + (g.floor + i) : ''), g, fh, tall: Math.max(1, g.tall || 1), floor: g.floor + i, name: g.name, frame: { o: X.to(...g.o), u: X.dir(...TURN[g.s][0]), n: X.dir(...TURN[g.s][1]), z: z0 + (g.z != null ? g.z + i * fh : (g.floor + i) * fh) } }; })) };
    places.set(b.resolved, { ref: e.ref, wins, of }); return of;
  };
  // (whether it has one, nothing read for it)
  L.has = (b) => { const d = L.enabled && b.resolved ? designOf(b) : null; if (!d) return false; const e = saved(d), had = places.get(b.resolved); return e ? !(had && had.ref === e.ref && !had.of) : !failed.has(keyOf(d)); };
  L.is = (unit) => typeof unit === 'string' && unit.startsWith('in:');
  L.room = (b, unit) => { const o = L.of(b); return (o && o.rooms.find((r) => r.unit === unit)) || null; };
  // how far a room is from (x, y, z), a floor over or under counted as well
  // (its stairs and elevators are part of it, up to the floor over it: on their far landing you are still in reach of them)
  const wells = new WeakMap(), wellsOf = (g) => { let l = wells.get(g); if (!l) wells.set(g, l = MB.roomFlat.unflat(g.plan).pieces.filter((p) => p.family === 'shaft' && p.rect).map((p) => p.rect)); return l; };
  L.far = (r, x, y, z, bare) => {
    const f = r.frame, u = (x - f.o[0]) * f.u[0] + (y - f.o[1]) * f.u[1], v = (x - f.o[0]) * f.n[0] + (y - f.o[1]) * f.n[1], k = z == null ? 0 : Math.round((z - f.z + 0.6) / (r.fh || 3.6) - 0.1);
    const to = (b, tall) => Math.hypot(Math.max(0, b[0] - u, u - b[2]), Math.max(0, b[1] - v, v - b[3])) + (k > 0 && k < tall ? 0 : Math.abs(k > 0 ? k - tall + 1 : k)) * 7;
    return Math.min(to([0, 0, r.g.W, r.g.D], r.tall), ...(bare ? [] : wellsOf(r.g).map((b) => to(b, 2))));
  };
  // is its door straight ahead of (x, y, z), at the end of a hall: seen into from far down it, however many rooms are nearer
  const ways = new WeakMap(), doorsOf = (g) => { let l = ways.get(g); if (!l) ways.set(g, l = MB.roomFlat.unflat(g.plan).doors.filter((d) => d.wall === 'front').map((d) => d.x)); return l; };
  L.ahead = (r, x, y, z) => {
    const f = r.frame, u = (x - f.o[0]) * f.u[0] + (y - f.o[1]) * f.u[1], v = (x - f.o[0]) * f.n[0] + (y - f.o[1]) * f.n[1];
    return v < -4 && Math.abs(z - f.z) < 1.5 && doorsOf(r.g).some((d) => Math.abs(d - u) < 1.6);
  };
  L.holds = (r, x, y, z, fh) => z > r.frame.z - 0.9 && z < r.frame.z + fh - 0.6 && L.far(r, x, y, null, true) < 0.15;

  // Where it stands, as js/interiors.js I.fromBuilding gives a shop's: the building's own windows and doors on it
  L.at = (b, unit, wins) => {
    const o = L.of(b), r = o && o.rooms.find((q) => q.unit === unit); if (!r) return null;
    const plan = MB.roomFlat.unflat(r.g.plan), fr = r.frame, { W, D: Dp } = r.g; plan.pieces = MB.interiorKinds.saidIn(plan.pieces, MB.interiorKinds.inJapan(b)); if (r.g.leaves.length && plan.rooms && plan.rooms[0] && !plan.rooms[0].lit) plan.rooms[0].lit = [-0.35, -0.35, W + 0.35, Dp + 0.35]; // (its lamps reach the doors hung in its walls)
    const at = { laid: r, panes: [], glazing: [b.resolved.windowStyle, b.resolved.trimColor], fh: r.fh, style: o.style, plan, room: plan.room, frame: fr, cuts: [], wins: [], carves: [], exits: [], pits: [], leaves: r.g.leaves, outs: [] };
    // (down in the basement, and at the head of its stairs: the ground out from round it, and whatever of the building is there)
    if (o.dug && (r.floor < 0 || plan.pieces.some((p) => p.role === 'stairs' && p.spec.span !== 'bottom'))) {
      const t = o.X.dir(1, 0), box = (r9, z0, z1) => { const c = o.X.to((r9[0] + r9[2]) / 2, (r9[1] + r9[3]) / 2); return { cx: c[0], cy: c[1], ux: t[0], uy: t[1], hu: (r9[2] - r9[0]) / 2, hd: (r9[3] - r9[1]) / 2, z0, z1 }; };
      // (over what is buried beside the building the ground stays, its lawn seen from up here: it lies above their ceilings)
      at.pits = o.dug.map((q) => box(q, o.z0 - o.low - 1, o.z0 + (o.beside.some((p) => N.inPolys([p], (q[0] + q[2]) / 2, (q[1] + q[3]) / 2)) ? -0.35 : 0.2))); if (r.floor < 0) for (const q of o.dug) at.cuts.push(box(q, o.z0 - o.low - 1, o.z0 - 0.03));
    }
    // (a tower or a wing may have windows of its own kind)
    const styleAt = (w) => { const q = (b.resolved.sections || []).find((e) => e.windowStyle && e.footprint && !e.buried && w.z > at.frame.z && e.z != null && w.z > o.z0 + e.z - 0.5 && w.z < o.z0 + e.z + (e.height || 0) + 0.5 && e.footprint.some((A, i) => { const B = e.footprint[(i + 1) % e.footprint.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, t = ((w.x - A[0]) * (B[0] - A[0]) + (w.y - A[1]) * (B[1] - A[1])) / l, d = Math.abs(((w.x - A[0]) * (B[1] - A[1]) - (w.y - A[1]) * (B[0] - A[0])) / l); return d < 0.3 && t > 0 && t < l; })); return q ? q.windowStyle : null; };
    const bows = plan.bows || []; if (r.tall > 1) at.fh = r.fh * r.tall;
    for (const w of wins) {
      if (w.z < fr.z || w.z > fr.z + at.fh) continue; const u = (w.x - fr.o[0]) * fr.u[0] + (w.y - fr.o[1]) * fr.u[1], v = (w.x - fr.o[0]) * fr.n[0] + (w.y - fr.o[1]) * fr.n[1], nu = w.nx * fr.u[0] + w.ny * fr.u[1], nv = w.nx * fr.n[0] + w.ny * fr.n[1];
      const out = bows.some((q) => q.wins.some((g) => { const A = q.pts[g.i], B = q.pts[g.i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], a = (u - A[0]) * t[0] + (v - A[1]) * t[1], d = Math.abs((u - A[0]) * t[1] - (v - A[1]) * t[0]); return d < 0.5 && Math.abs(a - (g.a + g.b) / 2) < 0.25 && Math.abs(w.z - fr.z - (g.z0 + g.z1) / 2) < 0.3; })); if (out) { at.cuts.push({ cx: w.x, cy: w.y, ux: -w.ny, uy: w.nx, hu: w.w / 2, hd: 0.45, z0: w.z - w.h / 2, z1: w.z + w.h / 2 }); at.wins.push(w); continue; }
      const wall = nv < -0.9 ? 'front' : nv > 0.9 ? 'back' : nu < -0.9 ? 'left' : nu > 0.9 ? 'right' : null; if (!wall) continue; const flat = wall === 'front' || wall === 'back', m = flat ? u : v, off = { front: -v, back: v - Dp, left: -u, right: u - W }[wall]; if (off < -0.1 || off > 0.75 || m < 0 || m > (flat ? W : Dp)) continue;
      const door = plan.doors.find((q) => q.wall === wall && Math.abs(q.x - m) < q.w / 2 + 0.1), win = (plan.windows || []).some((q) => q.wall === wall && m > q.a - 0.05 && m < q.b + 0.05), tall = w.z - w.h / 2 < fr.z + 0.3 && w.h > 1.7 && !(win && !door); if (tall ? !door : !win) continue;
      const cut = { cx: w.x, cy: w.y, ux: -w.ny, uy: w.nx, hu: w.w / 2, hd: 0.45, z0: w.z - w.h / 2, z1: w.z + w.h / 2 }; at.wins.push(w); if (!tall) at.panes.push({ style: styleAt(w), wall, m, hw: w.w / 2, z0: w.z - w.h / 2 - fr.z, z1: w.z + w.h / 2 - fr.z }); const mine = tall && wall === 'back' ? [door.x - m, Math.min(w.w, door.w) / 2] : [0, w.w / 2], cx = w.x + (flat ? mine[0] * fr.u[0] : 0), cy = w.y + (flat ? mine[0] * fr.u[1] : 0); // (a back door is the room's own, maybe narrower: the wall cut only as wide)
      if (tall && wall === 'back') Object.assign(cut, { cx, cy, hu: mine[1] + 0.02, z0: fr.z - 0.05, z1: fr.z + (door.top || 2.1) + 0.04 });
      if (tall) at.cuts.unshift(cut); else at.cuts.push(cut);
      if (tall) { at.outs.push(wall + door.x); at.exits.push([cx + w.nx * 0.3, cy + w.ny * 0.3]); if (wall === 'back') { door.out = true; plan.room.backAt = door.x; } at.carves.push({ cx: cx - w.nx * 0.05, cy: cy - w.ny * 0.05, ux: -w.ny, uy: w.nx, hu: mine[1] - 0.03, hd: 0.6, z0: fr.z - 0.6, z1: fr.z + Math.min(2.2, w.h) }); if (wall === 'front') at.frontY = r3(v); if (wall === 'back') at.backY = r3(v); }
    }
    // (a building of several parts: where a way from room to room runs through one's own outer wall, that is cut as well)
    const shells = [b.resolved.footprint, ...(b.resolved.sections || []).map((q) => q.footprint)].filter((q) => Array.isArray(q) && q.length > 2);
    if (shells.length > 1) for (const d of plan.doors) {
      if (at.outs.includes(d.wall + d.x)) continue; const m = { front: [d.x, 0, 0, -1], back: [d.x, Dp, 0, 1], left: [0, d.x, -1, 0], right: [W, d.x, 1, 0] }[d.wall]; if (!m) continue;
      const x = fr.o[0] + m[0] * fr.u[0] + m[1] * fr.n[0], y = fr.o[1] + m[0] * fr.u[1] + m[1] * fr.n[1], nx = m[2] * fr.u[0] + m[3] * fr.n[0], ny = m[2] * fr.u[1] + m[3] * fr.n[1], hu = d.w / 2;
      if (!shells.some((f) => f.some((p, i) => { const q = f[(i + 1) % f.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l, t = (x - p[0]) * tx + (y - p[1]) * ty; return Math.abs(tx * nx + ty * ny) < 0.05 && Math.abs((x - p[0]) * ty - (y - p[1]) * tx) < 0.6 && t > -hu && t < l + hu; }))) continue;
      at.cuts.push({ cx: x, cy: y, ux: -ny, uy: nx, hu: hu + 0.02, hd: 0.5, z0: fr.z - 0.05, z1: fr.z + (d.top || 2.1) + 0.04 }); at.carves.push({ cx: x, cy: y, ux: -ny, uy: nx, hu: hu - 0.03, hd: 0.7, z0: fr.z - 0.6, z1: fr.z + 2.2 });
    }
    return at;
  };

  // ---- what joins the rooms: the doorways' linings, and the doors hung here --------------------
  const TRIM = { baronial: 0x4a2f1e, federal: 0xf0ece0, lodge: 0x8a6038, crest: 0x2a2c2e, mahogany: 0x4a2216, navy: 0xf4f1e8, shingle: 0xefe8da, teak: 0xb88a54 };
  // draws them into the room's group; keeps at.sills (the walker's floor in the doorways) and gives the doors hung
  L.join = (room, THREE, C, set) => {
    const { at, plan, grp } = room, { W, D: Dp } = plan.room, mats = {}; at.stepTops = at.stepTops || [];
    const mat = (k, color, o = {}) => mats[k] || (mats[k] = (() => { const kept = set && set.shell, id = 'laid:' + k + color; if (kept && kept.has(id)) return kept.get(id); const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55 }, o)); m.onBeforeCompile = (s) => C.F.roomLightShader(THREE, s, { wall: false, set }); if (kept) kept.set(id, m); return m; })());
    const own = ((plan.areas || [])[0] || {}).finish, wood = mat('trim', own && own.trim && own.trim.base != null ? own.trim.base : TRIM[at.style] || 0xe8e4da), box = (to, m, x0, x1, y0, y1, z0, z1) => { const q = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), z1 - z0, Math.abs(y1 - y0)), m); q.position.set((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2); q.userData.interior = true; q.receiveShadow = true; to.add(q); return q; };
    for (const d of plan.doors) {
      if (!['front', 'back', 'left', 'right'].includes(d.wall) || (d.wall === 'back' && d.kind !== 'opening' && !d.out)) continue;
      const out = at.outs.includes(d.wall + d.x), g = out ? E + 0.06 : T + 0.005, a = d.x - d.w / 2, b = d.x + d.w / 2, top = d.wall === 'front' ? d.top || 2.2 : d.top || 2.1, flat = d.wall === 'front' || d.wall === 'back', far = { front: [-g, 0.005], back: [Dp - 0.005, Dp + g], left: [-g, 0.005], right: [W - 0.005, W + g] }[d.wall];
      const put = (m, p, q, z0, z1) => (flat ? box(grp, m, p, q, far[0], far[1], z0, z1) : box(grp, m, far[0], far[1], p, q, z0, z1)); put(wood, a - 0.02, b + 0.02, -0.06, 0.004); put(wood, a - 0.02, a + 0.012, 0, top); put(wood, b - 0.012, b + 0.02, 0, top); put(wood, a - 0.02, b + 0.02, top - 0.012, top + 0.12);
      at.stepTops.push(flat ? [a, far[0], b, far[1], 0] : [far[0], a, far[1], b, 0]);
    }
    // the building's own glazing bars, drawn again in the windows the room opens: from outside they are as the others
    const bars = { 'double-hung-6over6': [3, 2], 'double-hung-2over2': [2, 1], 'double-hung-1over1': [1, 1] }[at.glazing[0]], white = bars && mat('bars', new THREE.Color(at.glazing[1] || '#f2efe6').getHex());
    // (and the casing round it, which went with the building's own window)
    if (white || (at.panes.length && mat('bars', new THREE.Color(at.glazing[1] || '#f2efe6').getHex()))) for (const w of at.panes) { const flat = w.wall === 'front' || w.wall === 'back', m = white || mats.bars, [c0, c1] = { front: [-0.27, -0.06], back: [Dp + 0.06, Dp + 0.27], left: [-0.27, -0.06], right: [W + 0.06, W + 0.27] }[w.wall], a = w.m - w.hw, b = w.m + w.hw, put = (p, q, z0, z1) => (flat ? box(grp, m, p, q, c0, c1, z0, z1) : box(grp, m, c0, c1, p, q, z0, z1)); put(a - 0.05, a + 0.035, w.z0, w.z1); put(b - 0.035, b + 0.05, w.z0, w.z1); put(a + 0.035, b - 0.035, w.z1 - 0.035, w.z1 + 0.03); put(a + 0.035, b - 0.035, w.z0 - 0.02, w.z0 + 0.04); }
    if (bars) for (const w of at.panes) { if (w.style && !/^double-hung/.test(w.style)) continue; const flat = w.wall === 'front' || w.wall === 'back', c = { front: -0.1, back: Dp + 0.1, left: -0.1, right: W + 0.1 }[w.wall], put = (p, q, z0, z1, t) => (flat ? box(grp, white, p, q, c - t, c + t, z0, z1) : box(grp, white, c - t, c + t, p, q, z0, z1)), [nx, ny] = bars, a = w.m - w.hw, b = w.m + w.hw, mid = (w.z0 + w.z1) / 2; put(a, b, mid - 0.022, mid + 0.022, 0.02); for (let i = 1; i < nx; i++) { const x = a + ((b - a) * i) / nx; put(x - 0.011, x + 0.011, w.z0, w.z1, 0.012); } for (const [z0, z1] of [[w.z0, mid], [mid, w.z1]]) for (let j = 1; j < ny; j++) { const z = z0 + ((z1 - z0) * j) / ny; put(a, b, z - 0.011, z + 0.011, 0.012); } }
    const fused = (to, m, list) => { const P = [], N9 = [], I = []; for (const [x0, x1, y0, y1, z0, z1] of list) { const g = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0).translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2), n = P.length / 3; P.push(...g.attributes.position.array); N9.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + n); g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N9, 3)); g.setIndex(I); const q = new THREE.Mesh(g, m); q.userData.interior = true; q.receiveShadow = true; to.add(q); };
    return at.leaves.map((l) => {
      // (an engine's door or a bay's: one sectional panel in the depth of the wall, rolled up overhead)
      if (l.roll) {
        const p = new THREE.Group(), ang = Math.atan2(l.t[1], l.t[0]), k = new THREE.Color(l.color || '#9aa0a6'), m = mat('roll', k.getHex()), dark = mat('roll-line', k.clone().multiplyScalar(0.72).getHex()), n = Math.round(l.roll / 0.55), h = l.roll / n, e = l.w / 2 + 0.05;
        p.position.set(l.x - l.n[0] * 0.14, l.roll, -(l.y - l.n[1] * 0.14)); p.rotation.y = ang; for (let i = 0; i < n; i++) { box(p, m, -e, e, -0.022, 0.022, -(i + 1) * h + 0.012, -i * h); box(p, dark, -e, e, -0.016, 0.016, -(i + 1) * h, -(i + 1) * h + 0.012); }
        grp.add(p); return { at: MB.interiors.toMap(at.frame, l.x, l.y, 1), t: 0, open: false, roll: true, reach: l.w / 2 + 1.8, leaves: [{ p }], line: [l.x - l.t[0] * l.w / 2, l.y - l.t[1] * l.w / 2, l.x + l.t[0] * l.w / 2, l.y + l.t[1] * l.w / 2] };
      }
      const two = l.w >= 1.4, lw = l.w / (two ? 2 : 1), high = l.h || 2.1, steel = l.color != null ? mat('leaf-own' + l.color, l.color, { emissive: l.color, emissiveIntensity: 0.22 }) : l.out && l.steel ? mat('leaf-out', 0x848c8a, { emissive: 0x848c8a, emissiveIntensity: 0.14 }) : mat('leaf', l.out ? 0x3c3a36 : 0x6f7a78), glass = mat('glass', 0xcfe0dc, { transparent: true, opacity: 0.35, roughness: 0.1 }), bar = mat('bar', 0xb8bcc0, { metalness: 0.7, roughness: 0.35 });
      const leaves = (two ? [-1, 1] : [-1]).map((s) => {
        const p = new THREE.Group(); p.position.set(l.x + (l.t[0] * s * l.w) / 2, 0, -(l.y + (l.t[1] * s * l.w) / 2)); const ang = Math.atan2(l.t[1] * -s, l.t[0] * -s); p.rotation.y = ang; const e = lw - 0.012, g0 = l.out ? 0.12 : e - 0.29, g1 = l.out ? e - 0.12 : e - 0.17, z0 = l.out ? 0.35 : 1.0, z1 = l.out ? high - 0.15 : 1.75, z9 = high - 0.01;
        for (const [m, x0, x1, a, b] of l.steel ? [[steel, 0.006, e, 0.008, z9]] : [[steel, 0.006, g0, 0.008, z9], [steel, g1, e, 0.008, z9], [steel, g0, g1, 0.008, z0], [steel, g0, g1, z1, z9], [glass, g0, g1, z0, z1]]) box(p, m, x0, x1, m === glass ? -0.004 : -0.022, m === glass ? 0.004 : 0.022, a, b);
        // (a palace's: two panels in gilt moldings and a lever each side, all one mesh; any other: a bar across)
        if (l.fine) { const L9 = [], add9 = (x0, x1, y0, y1, a, b) => L9.push([x0, x1, y0, y1, a, b]); for (const v of [-1, 1]) { const y = (a, b) => (v > 0 ? [a, b] : [-b, -a]); for (const [a, b] of [[0.2, 0.86], [1.16, z9 - 0.16]]) { const [q0, q1] = y(0.021, 0.028), [x0, x1] = [0.13, e - 0.13]; add9(x0, x1, q0, q1, a, a + 0.018); add9(x0, x1, q0, q1, b - 0.018, b); add9(x0, x0 + 0.018, q0, q1, a + 0.018, b - 0.018); add9(x1 - 0.018, x1, q0, q1, a + 0.018, b - 0.018); } add9(e - 0.085, e - 0.045, ...y(0.021, 0.029), 0.94, 1.1); add9(e - 0.073, e - 0.057, ...y(0.028, 0.062), 1.03, 1.046); add9(e - 0.175, e - 0.057, ...y(0.05, 0.064), 1.03, 1.046); } fused(p, mat('gilt', 0xc6a24e, { metalness: 0.15, roughness: 0.42 }), L9); }
        else for (const v of [-1, 1]) { box(p, bar, e - 0.6 > 0.05 ? 0.12 : 0.05, e - 0.06, v * 0.055, v * 0.075, 0.98, 1.02); for (const x of [0.14, e - 0.08]) box(p, bar, x, x + 0.02, v * 0.021, v * 0.06, 0.985, 1.015); }
        grp.add(p); const ca = Math.cos(ang), sa = Math.sin(ang), way = l.out ? [-l.n[0], -l.n[1]] : l.n; return { p, ang, sign: ca * way[1] - sa * way[0] > 0 ? 1 : -1 }; // (the way it swings: out of the building, into the hall)
      });
      const h = l.w / 2; return { at: MB.interiors.toMap(at.frame, l.x, l.y, 1), locked: !!l.locked, t: 0, open: false, leaves, line: [l.x - l.t[0] * h, l.y - l.t[1] * h, l.x + l.t[0] * h, l.y + l.t[1] * h] };
    });
  };
  // the doors hung here swung as someone comes up to them; true when one opened or shut to the walker
  L.swing = (room, me, dt) => {
    let changed = false; for (const d of room.hung || []) { const near = !d.locked && Math.hypot(d.at[0] - me.x, d.at[1] - me.y) < (d.reach || 1.7) && Math.abs(me.z - room.at.frame.z) < 1.5, t = Math.max(0, Math.min(1, d.t + (near ? 1 : -1) * dt * 1.6)); if (t !== d.t) { d.t = t; const e = t * t * (3 - 2 * t); if (d.roll) d.leaves[0].p.scale.y = 1 - 0.95 * e; else for (const l of d.leaves) l.p.rotation.y = l.ang + l.sign * e * (Math.PI / 2); } if (t > 0.5 !== d.open) { d.open = t > 0.5; changed = true; } } return changed;
  };
  // (the shut ones, as the walker bumps into them: room frame, 9 numbers a triangle)
  L.shut = (room) => (room.hung || []).filter((d) => !d.open).flatMap(({ line: [a, b, c, e] }) => [a, b, 0, c, e, 0, c, e, 2.1, a, b, 0, c, e, 2.1, a, b, 2.1]);
})();
