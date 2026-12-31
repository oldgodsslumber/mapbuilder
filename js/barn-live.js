// A farm's barn walked into on the map: the whole of it one tall room, floor and loft, laid out by js/barn-inside.js in the
// worker and shown just inside the walls js/view3d.js and js/barn-3d.js draw, which stay as they are.
//
// Laid out once, soon after the farm is there, and saved with the farm's building as a warehouse's inside is
// (js/industry-live.js): an entry of b.baked, { k: what it was laid out as, fp: [], unit: 'farm:<which>', cv, r }. From then
// on it is that one, whatever the code becomes, until the building is made another.
//   BL.on         the kinds shown (js/barn-rules.js Q.LAYOUTS); empty: none, and nothing is laid out
//   BL.of(b)      its farm buildings: [{ id, kind, o, frame }]
//   BL.all()      every one of them laid out (a test, an export)
// The big doors: the leaves drawn outside are cut out while the room stands and hung again, the very same triangles, on a
// rail each, so that they slide apart as someone comes up to them.
// Loads after js/industry-live.js and before js/interiors-live.js.
(function () {
  const MB = window.MB, D = MB.doc, LL = MB.insideLive, BL = (MB.barnLive = {}), WAIT = 2600, KEEP = 3, r3 = (v) => Math.round(v * 1000) / 1000;
  BL.on = new Set(['barn', 'dairybarn', 'milkhouse', 'haybarn', 'rangehay']); const failed = new Set(), bad = new Set(), loaded = new Map(), loading = new Set();
  const hash = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }, isBarn = (r) => !!(r && r.barn);

  // ---- which of a farm's buildings have one --------------------------------------------------------------------------------------
  const facts = new WeakMap();
  BL.of = (b) => {
    const r = b && b.resolved; if (!r || !BL.on.size || !LL.enabled || b.designId || !MB.barnRules || !((r.sections || []).length || BL.on.has(MB.barnRules.ROAD[b.buildingType]))) return []; const had = facts.get(r); if (had && had.n === BL.on.size) return had.list; let wait = false;
    const list = [], type = MB.buildings.type(b.buildingType), Q = MB.barnRules, farm = (r.farm && r.farm.farm) || Q.FARMOF[b.buildingType];
    for (const s of r.sections || []) {
      if (BL.on.has(s.id) && s.id === 'milkhouse') { const g = roomOf(b, r, s, farm); if (g) list.push(g); continue; }
      if (s.id !== 'barn' || s.buried || !Array.isArray(s.footprint) || s.footprint.length !== 4 || !s.facades || !farm) continue; const kind = farm === 'dairy' ? 'dairybarn' : 'barn'; if (!BL.on.has(kind)) continue;
      const rr = Object.assign({}, r, { facades: null }, s), look = MB.barn3d.of({ seed: b.seed, _sec: true, _biome: b._biome }, rr, type), p = s.footprint; let A = 0; p.forEach((a, i) => { const q = p[(i + 1) % 4]; A += a[0] * q[1] - a[1] * q[0]; }); if (!look || A <= 0) continue;
      const wide9 = p.map((_, i) => Math.max(0, ...((s.facades[i] && s.facades[i].openings) || []).filter((q) => q.door === 'garage').map((q) => q.h))), f = wide9.indexOf(Math.max(...wide9)); if (!(wide9[f] >= 4)) continue; // (its front: the wall with the tall door)
      const a = p[f], q = p[(f + 1) % 4], e = p[(f + 2) % 4], W = r3(Math.hypot(q[0] - a[0], q[1] - a[1])), Dp = r3(Math.hypot(e[0] - q[0], e[1] - q[1])), u = [(q[0] - a[0]) / W, (q[1] - a[1]) / W]; if (W < 9 || Dp < 9) continue;
      const ridge = s.ridge && Math.abs((s.ridge[1][0] - s.ridge[0][0]) * u[0] + (s.ridge[1][1] - s.ridge[0][1]) * u[1]) > 1 ? 'x' : 'y', o = { kind, farm, W, D: Dp, fh: r3(s.height || s.floorHeight), roof: s.roof === 'gambrel' ? 'gambrel' : 'gable', ridge, look: look.look, west: look.look === 'west', jp: look.jp }; Object.assign(o, Q.outside(o));
      const lean = r.sections.filter((k) => k.name === 'Lean-to shed' && k.footprint && k.footprint.length === 4).flatMap((k) => { const L = k.footprint.map((c) => [(c[0] - a[0]) * u[0] + (c[1] - a[1]) * u[1], -(c[0] - a[0]) * u[1] + (c[1] - a[1]) * u[0]]), x0 = Math.min(...L.map((c) => c[0])), x1 = Math.max(...L.map((c) => c[0])), y0 = Math.min(...L.map((c) => c[1])), y1 = Math.max(...L.map((c) => c[1])); return Math.abs(x1) < 0.3 ? [{ side: 'left', w: r3(x1 - x0), y0: r3(Math.max(0, y0)), y1: r3(Math.min(Dp, y1)), ...slopeOf(k, a, u, W, Math.abs(x1) < 0.3) }] : Math.abs(x0 - W) < 0.3 ? [{ side: 'right', w: r3(x1 - x0), y0: r3(Math.max(0, y0)), y1: r3(Math.min(Dp, y1)), ...slopeOf(k, a, u, W, false) }] : []; }).filter((v) => v.at && v.y1 - v.y0 > 5 && v.w > 3); if (lean.length) o.lean = lean;
      if (!MB.barnCarve.loftFits(o)) continue; list.push({ id: s.id, unit: 'farm:' + s.id, kind, o, s, name: farm === 'ranch' || farm === 'duderanch' ? 'Horse barn' : 'Barn', frame: { o: a, u, n: [-u[1], u[0]] } });
    }
    { const g = roadOf(b, r, type, farm); if (g === false) wait = true; else if (g) list.push(g); }
    if (!wait) facts.set(r, { n: BL.on.size, list }); return list;
  };
  // one of the small buildings behind the house, one room each: its front the wall with the most doors in it (js/farm-plan.js P.sheds)
  const NAMES = { milkhouse: 'Milk house' };
  function roomOf(b, r, s, farm) {
    const p = s.footprint, Q = MB.barnRules, kind = s.id; if (s.buried || !farm || !Array.isArray(p) || p.length !== 4 || !s.facades) return null; let A = 0; p.forEach((a, i) => { const q = p[(i + 1) % 4]; A += a[0] * q[1] - a[1] * q[0]; }); const n = p.map((_, i) => ((s.facades[i] && s.facades[i].openings) || []).filter((q) => q.kind === 'door').length), f = n.indexOf(Math.max(...n)); if (A <= 0 || !(n[f] > 0)) return null;
    const a = p[f], q = p[(f + 1) % 4], e = p[(f + 2) % 4], W = r3(Math.hypot(q[0] - a[0], q[1] - a[1])), Dp = r3(Math.hypot(e[0] - q[0], e[1] - q[1])), u = [(q[0] - a[0]) / W, (q[1] - a[1]) / W]; if (W < 5 || Dp < 4) return null; const o = { kind, farm, W, D: Dp, fh: r3(s.height || s.floorHeight || Q.HIGH[kind]), roof: 'flat', ridge: 'x', look: 'block' }; Object.assign(o, Q.outside(o));
    return { id: s.id, unit: 'farm:' + s.id, kind, o, s, name: NAMES[kind], frame: { o: a, u, n: [-u[1], u[0]] } };
  }
  // the building by the road itself, a barn too: its doors and windows are the building's own (js/view3d.js openingsOf). false:
  // not known yet
  function roadOf(b, r, type, farm) {
    const Q = MB.barnRules, kind = Q.ROAD[b.buildingType], p = r.footprint; if (!/^(haybarn|rangehay)$/.test(kind || '') || !BL.on.has(kind) || !Array.isArray(p) || p.length !== 4 || r.structure || r.facades || (r.floors || 1) > 1) return null; const look = MB.barn3d.of(b, r, type); if (!look) return null;
    const got = MB.view3d.openingsOf(b); if (!got) return false; const fd = r.frontDir || [0, -1]; let A = 0; p.forEach((a, i) => { const q = p[(i + 1) % 4]; A += a[0] * q[1] - a[1] * q[0]; }); if (A <= 0) return null; let f = -1, m = 0.8; p.forEach((a, i) => { const q = p[(i + 1) % 4], L = Math.hypot(q[0] - a[0], q[1] - a[1]), k = ((q[1] - a[1]) * fd[0] - (q[0] - a[0]) * fd[1]) / L; if (k > m) { m = k; f = i; } }); if (f < 0) return null;
    const a = p[f], q = p[(f + 1) % 4], e = p[(f + 2) % 4], W = r3(Math.hypot(q[0] - a[0], q[1] - a[1])), Dp = r3(Math.hypot(e[0] - q[0], e[1] - q[1])), u = [(q[0] - a[0]) / W, (q[1] - a[1]) / W], n = [-u[1], u[0]], ridge = r.ridge && Math.abs((r.ridge[1][0] - r.ridge[0][0]) * u[0] + (r.ridge[1][1] - r.ridge[0][1]) * u[1]) > 1 ? 'x' : 'y'; if (W < 11 || Dp < 8 || ridge !== 'x' || !/^(gable|gambrel)$/.test(r.roof)) return null;
    const at = got.wins.map((w) => ({ w, x: (w.x - a[0]) * u[0] + (w.y - a[1]) * u[1], y: (w.x - a[0]) * n[0] + (w.y - a[1]) * n[1] })).map((t) => Object.assign(t, { wall: Math.abs(t.y) < 0.3 && t.x > 0 && t.x < W ? 'front' : Math.abs(t.y - Dp) < 0.3 && t.x > 0 && t.x < W ? 'back' : Math.abs(t.x) < 0.3 && t.y > 0 && t.y < Dp ? 'left' : Math.abs(t.x - W) < 0.3 && t.y > 0 && t.y < Dp ? 'right' : null })).filter((t) => t.wall);
    const door = at.find((t) => t.wall === 'front' && t.w.h > 1.95 && t.w.w < 1.6 && t.w.solid) || at.find((t) => t.wall === 'front' && t.w.h > 1.95 && t.w.w < 1.6); if (!door) return null; const z0 = door.w.z - door.w.h / 2, c2 = (v) => Math.round(v * 100) / 100, o = { kind, farm: farm || Q.FARMOF[b.buildingType] || 'hay', W, D: Dp, fh: r3(r.floorHeight || r.height || Q.HIGH[kind]), roof: r.roof, ridge, look: look.look, west: look.look === 'west', jp: look.jp, doors: [{ wall: 'front', x: c2(door.x), w: c2(door.w.w), h: c2(door.w.h) }] };
    o.pane = { 'double-hung-6over6': [3, 2], 'double-hung-2over2': [2, 2], 'double-hung-1over1': [1, 2] }[r.windowStyle] || [1, 1]; o.windows = at.filter((t) => t !== door && t.w.h < 1.95).map((t) => ({ wall: t.wall, x: c2(t.wall === 'front' || t.wall === 'back' ? t.x : t.y), w: c2(t.w.w), h: c2(t.w.h), z: c2(t.w.z - t.w.h / 2 - z0) })); if (!Q.leaf(o) || !MB.barnCarve.loftFits(o)) return null;
    return { id: 'road', unit: 'farm:road', kind, o, s: { footprint: p }, name: 'Hay barn', road: true, paint: door.w.k, frame: { o: a, u, n } };
  }
  // how high a lean-to's roof is where it meets the barn and at its outer wall (js/view3d.js quadRoof: which side it falls to)
  function slopeOf(k, a, u, W, left) {
    const g = k.ridge, p = k.footprint, e = k.height || k.floorHeight; if (!g || !e) return {}; const L = Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]); if (L < 0.01) return {}; const dx = (g[1][0] - g[0][0]) / L, dy = (g[1][1] - g[0][1]) / L, cx = p.reduce((s, q) => s + q[0], 0) / 4, cy = p.reduce((s, q) => s + q[1], 0) / 4, out = left ? -1 : 1, q = [cx + u[0] * out, cy + u[1] * out], low = -(q[0] - cx) * dy + (q[1] - cy) * dx > 0, w = Math.max(2, 2 * Math.max(...p.map((c) => Math.abs(-(c[0] - cx) * dy + (c[1] - cy) * dx)))), rise = r3(Math.min(w * 0.26, 3)); void a; void W; // (it must fall across, not along)
    return Math.abs(dx * u[0] + dy * u[1]) > 0.1 ? {} : { at: low ? [r3(e + rise), r3(e)] : [r3(e), r3(e + rise)] };
  }
  const keyOf = (g) => { const t = JSON.stringify(g.o); return hash(t) + t.length.toString(36); };
  const entry = (b, g) => { const k = keyOf(g); return (Array.isArray(b.baked) ? b.baked.find((e) => e && e.unit === g.unit && e.k === k && !bad.has(e.r)) : null) || null; }, lost9 = (b, g) => failed.has(b.id + g.unit + keyOf(g));

  // ---- laid out and saved --------------------------------------------------------------------------------------------------------
  let worker = null, waiting = null;
  const ask = (q) => new Promise((ok, no) => {
    if (!worker) { worker = new Worker('js/furnish-worker.js?v=543'); worker.onmessage = (e) => { const w = waiting; waiting = null; if (w) e.data.json ? w.ok(e.data.json) : w.no(new Error(e.data.error || 'nothing came back')); }; worker.onerror = (e) => { const w = waiting; waiting = null; worker.terminate(); worker = null; if (w) w.no(new Error(e.message || 'the worker stopped')); }; }
    waiting = { ok, no }; worker.postMessage({ barn: q, id: 1 });
  });
  async function bake(b, g) {
    const t0 = performance.now(), id = b.id, k = keyOf(g), json = await ask({ o: g.o, seed: ((b.seed | 0) ^ parseInt(hash(g.id), 36)) | 0 }), rec = JSON.parse(json); BL.took = Math.round(performance.now() - t0); const ref = await MB.media.put(await MB.roomBake.packed(json), 'application/octet-stream');
    if (D.get('buildings', id) !== b) return; const now = BL.of(b).find((q) => q.unit === g.unit); if (!now || keyOf(now) !== k) return; // (made another meanwhile)
    // (outside the undo history, as a shop's room is)
    bad.delete(ref); keep(ref, rec); const l = b.baked || []; b.baked = [{ k, fp: [], unit: g.unit, cv: MB.catalogs.now, r: ref }, ...l.filter((e) => e.unit === g.unit && e.k !== k).slice(0, KEEP - 1), ...l.filter((e) => e.unit !== g.unit)]; D.poke('bake');
  }
  const missing = () => ((D.world && D.world.buildings) || []).flatMap((b) => (b.resolved ? BL.of(b).filter((g) => !entry(b, g) && !lost9(b, g)).map((g) => [b, g]) : []));
  let timer = 0, run = null; BL.busy = () => !!run; BL.missing = missing;
  BL.all = () => run || (run = (async () => {
    await null; try { if (((D.world && D.world.buildings) || []).some((b) => BL.on.has(MB.barnRules.ROAD[b.buildingType]))) await MB.view3d.cookbookReady(); let l; while (LL.enabled && D.world && (l = missing()).length) { if (!(await MB.interiorsLive.load())) return; if (D.inTx()) { await new Promise((q) => setTimeout(q, 200)); continue; } const [b, g] = l[0], k = b.id + g.unit + keyOf(g); try { await bake(b, g); if (!entry(b, g) && D.get('buildings', b.id) === b) failed.add(k); } catch (e) { console.warn('the inside of a barn', e); failed.add(k); } } } finally { run = null; if (worker) { worker.terminate(); worker = null; } }
  })());
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (D.world && LL.enabled && BL.on.size) BL.all(); }, WAIT); };
  D.on('load', () => { failed.clear(); bad.clear(); loaded.clear(); later(); }); D.on('change', (c) => { if (!c || c.kind !== 'bake') later(); });
  const keep = (ref, o) => { loaded.delete(ref); loaded.set(ref, o); while (loaded.size > 6) loaded.delete(loaded.keys().next().value); }, lost = (ref) => { bad.add(ref); later(); };
  async function load(ref) {
    if (loading.has(ref)) return; loading.add(ref);
    try { const rec = await MB.media.get(ref); if (!rec) { lost(ref); return; } const o = JSON.parse(new TextDecoder().decode(await new Response(new Blob([rec.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); if (o.format > 1) { lost(ref); return; } keep(ref, o); } catch (e) { console.warn('the inside of a barn', e); lost(ref); } finally { loading.delete(ref); }
  }

  // ---- on the map ------------------------------------------------------------------------------------------------------------------
  // (part: only a part of what the building has; its shop by the road, its flats are found as ever, js/interiors-live.js)
  const places = new WeakMap(), drawn = { of: LL.of, has: LL.has, at: LL.at, join: LL.join, swing: LL.swing, shut: LL.shut };
  const footOf = (g, wins) => { const f = g.frame, own = (g.road || !g.o.doors[0].big) && wins.find((w) => { const v = (w.x - f.o[0]) * f.n[0] + (w.y - f.o[1]) * f.n[1], u = (w.x - f.o[0]) * f.u[0] + (w.y - f.o[1]) * f.u[1]; return Math.abs(v) < 0.3 && Math.abs(u - g.o.doors[0].x) < 0.05 && Math.abs(w.h - g.o.doors[0].h) < (g.road ? 0.02 : 0.2); }); if (own) return own.z - own.h / 2; const side = wins.filter((w) => { const v = (w.x - f.o[0]) * f.n[0] + (w.y - f.o[1]) * f.n[1], u = (w.x - f.o[0]) * f.u[0] + (w.y - f.o[1]) * f.u[1]; return v > 0.3 && v < g.o.D - 0.3 && (Math.abs(u) < 0.3 || Math.abs(u - g.o.W) < 0.3) && Math.abs(w.w - 0.85) < 0.02; }).map((w) => w.z); if (side.length) return Math.min(...side) - 1.8; const G = MB.view3d.walkHost().meshGroundAt; return Math.min(...g.s.footprint.map((p) => G(p[0], p[1]))) + 0.08 + (g.s.z || 0); };
  LL.of = (b) => {
    const had9 = drawn.of(b), list = had9 ? [] : BL.of(b).filter((g) => entry(b, g)); if (had9 || !list.length) return had9; const wins = MB.view3d.buildingWins(b.id) || [], key = list.map((g) => entry(b, g).r).join(), had = places.get(b.resolved); if (had && had.key === key && had.wins === wins) return had.of;
    const recs = list.map((g) => { const e = entry(b, g), rec = loaded.get(e.r); if (!rec) load(e.r); else keep(e.r, rec); return rec; }); if (!wins.length || recs.some((q) => !q)) return { rooms: [], wait: true, part: true };
    const rooms = list.map((g, i) => { const rec = recs[i], z = footOf(g, wins); return { unit: 'in:' + g.unit, barn: rec, g: { id: g.unit, floor: 0, name: g.name, hall: true, rect: [0, 0, g.o.W, g.o.D], W: g.o.W, D: g.o.D, leaves: [], plan: rec.plan }, src: g, fh: rec.H, tall: 1, floor: 0, name: g.name, frame: Object.assign({ z }, g.frame) }; });
    const of = { ref: key, made: key + '@' + rooms.map((q) => q.frame.z.toFixed(2)).join(), cv: Math.max(...list.map((g) => entry(b, g).cv || 1)), z0: rooms[0].frame.z, fh: rooms[0].fh, style: null, dug: null, beside: [], part: true, rooms }; places.set(b.resolved, { key, wins, of }); return of;
  };
  LL.has = (b) => drawn.has(b) || BL.of(b).some((g) => !!entry(b, g));

  // where it stands: its windows and big doors on the building's own
  LL.at = (b, unit, wins) => {
    if (!String(unit).startsWith('in:farm:')) return drawn.at(b, unit, wins); const o = LL.of(b), r = o && o.rooms.find((q) => q.unit === unit); if (!isBarn(r)) return null;
    const plan = MB.roomFlat.unflat(r.g.plan), fr = r.frame, { W, D: Dp } = r.g, out = r.barn.o, I = MB.interiors; plan.shell = MB.barnShell.make(r.barn); if (out.look === 'block' && plan.rooms && plan.rooms[0]) plan.rooms[0].lit = [-0.024, -0.024, W + 0.024, Dp + 0.024]; /* (its lamps stop in the thickness of the door: the outside of it is in daylight) */ const lean9 = (out.lean || []).filter((l) => MB.barnShell.passOf(r.barn, l)); if (lean9.length) { // (its lamps, and the way, go on into the lean-to)
      if (plan.rooms && plan.rooms[0]) plan.rooms[0].lit = [Math.min(-0.35, ...lean9.map((l) => (l.side === 'left' ? -l.w : 0))), -0.35, Math.max(W + 0.35, ...lean9.map((l) => (l.side === 'right' ? W + l.w : 0))), Dp + 0.35]; plan.doors = [...plan.doors, ...lean9.map((l) => { const q = MB.barnShell.passOf(r.barn, l); return { wall: l.side, kind: 'opening', x: r3((q[0] + q[1]) / 2), w: r3(q[1] - q[0]), top: MB.barnShell.PASS }; })];
    }
    const at = { laid: r, panes: [], glazing: [], fh: r.fh, style: null, plan, room: plan.room, frame: fr, cuts: [], wins: [], carves: [], exits: [], pits: [], leaves: [], outs: [], stepTops: [], slides: [] }, WALL = { front: { p: (x, d) => [x, -d], t: [1, 0], n: [0, -1] }, back: { p: (x, d) => [x, Dp + d], t: [1, 0], n: [0, 1] }, left: { p: (x, d) => [-d, x], t: [0, 1], n: [-1, 0] }, right: { p: (x, d) => [W + d, x], t: [0, 1], n: [1, 0] } };
    const dir = (v) => [v[0] * fr.u[0] + v[1] * fr.n[0], v[0] * fr.u[1] + v[1] * fr.n[1]], box = (w, x, hu, d0, d1, z0, z1) => { const c = I.toMap(fr, ...w.p(x, (d0 + d1) / 2), 0), t = dir(w.t); return { cx: c[0], cy: c[1], ux: t[0], uy: t[1], hu, hd: (d1 - d0) / 2, z0: fr.z + z0, z1: fr.z + z1 }; };
    for (const d of out.doors) {
      const w = WALL[d.wall], hole = d.w - (d.big ? (out.look === 'steel' ? 0.8 : 0.4) : 0), m = I.toMap(fr, ...w.p(d.x, 0.35), 0); at.outs.push(d.wall + d.x); at.exits.push([m[0], m[1]]);
      at.cuts.push(d.big ? box(w, d.x, hole / 2, -0.35, 0.045, -0.02, d.h - 0.06) : out.look === 'block' ? box(w, d.x, hole / 2, -0.35, 0.2, 0.037, d.h) : box(w, d.x, hole / 2 + 0.03, -0.35, 0.2, 0.037, d.h + 0.05)); at.carves.push(box(w, d.x, d.w / 2 + 0.05, -0.5, 0.6, -0.6, d.h)); const q0 = w.p(d.x - hole / 2, 1.0), q1 = w.p(d.x + hole / 2, -0.12); at.stepTops.push([Math.min(q0[0], q1[0]), Math.min(q0[1], q1[1]), Math.max(q0[0], q1[0]), Math.max(q0[1], q1[1]), 0.036]);
      if (!d.big) { const l9 = Object.assign({}, d); at.leaves.push(l9); for (const w of wins) { const u = (w.x - fr.o[0]) * fr.u[0] + (w.y - fr.o[1]) * fr.u[1], v = (w.x - fr.o[0]) * fr.n[0] + (w.y - fr.o[1]) * fr.n[1]; if (Math.abs(v) < 0.3 && Math.abs(u - d.x) < 0.1 && w.h > 1.95) { at.wins.push(w); if (w.k && w.frame) l9.on = { k: Array.from(w.k), frame: Array.from(w.frame) }; } } }
      if (d.big) { at.cuts.push(box(w, d.x, d.w / 2 + 0.001, 0.024, 0.215, 0.049, d.h + 0.001)); at.slides.push(d); }
    }
    for (const w of wins) { const u = (w.x - fr.o[0]) * fr.u[0] + (w.y - fr.o[1]) * fr.u[1], v = (w.x - fr.o[0]) * fr.n[0] + (w.y - fr.o[1]) * fr.n[1], z = w.z - fr.z; if (u < -0.4 || u > W + 0.4 || v < -0.4 || v > Dp + 0.4 || z < 0 || z > r.fh) continue; const on = MB.barnRules.usable(out).find((q) => { const [x, y] = WALL[q.wall].p(q.x, 0); return Math.hypot(x - u, y - v) < 0.35 && Math.abs(q.z + q.h / 2 - z) < 0.3; }); if (!on) continue; at.wins.push(w); const l9 = (out.lean || []).some((l) => l.side === on.wall && on.x > l.y0 && on.x < l.y1) ? 0.19 : 0; /* (its casing outside too, where that is inside the lean-to) */ at.cuts.push(box(WALL[on.wall], on.x, on.w / 2 + l9, -0.35, 0.3, on.z - l9, on.z + on.h + l9)); }
    // (the way through into the lean-to)
    for (const l of out.lean || []) { const p = MB.barnShell.passOf(r.barn, l); if (!p) continue; const w = WALL[l.side], c = (p[0] + p[1]) / 2, h = (p[1] - p[0]) / 2; at.cuts.push(box(w, c, h, -0.35, 0.3, -0.02, MB.barnShell.PASS)); at.carves.push(box(w, c, h + 0.03, -0.5, 0.6, -0.6, MB.barnShell.PASS)); }
    // (the roof of a shed leaning on it, drawn on through the wall)
    if (!r.src.road) for (const s of ['left', 'right']) at.cuts.push(box(WALL[s], Dp / 2, Dp / 2 - 0.02, -0.9, -0.012, 2.2, r.fh));
    const G = MB.view3d.walkHost().meshGroundAt, c = I.toMap(fr, W / 2, Dp / 2, 0), sunk = MB.barnShell.sunk(r.barn.P); if (sunk.length || [[0, 0], [W, 0], [W, Dp], [0, Dp], [W / 2, Dp / 2]].some(([x, y]) => { const p = I.toMap(fr, x, y, 0); return G(p[0], p[1]) > fr.z - 0.02; })) at.pits.push({ cx: c[0], cy: c[1], ux: fr.u[0], uy: fr.u[1], hu: W / 2 - 0.02, hd: Dp / 2 - 0.02, z0: fr.z - 1.5, z1: fr.z + 4 });
    // (the milkers' pit: down through the building's own floor, and stood in)
    for (const [x0, y0, x1, y1, d] of sunk) { const m = I.toMap(fr, (x0 + x1) / 2, (y0 + y1) / 2, 0), bx = { cx: m[0], cy: m[1], ux: fr.u[0], uy: fr.u[1], hu: (x1 - x0) / 2, hd: (y1 - y0) / 2 }; if (d > 0.5) at.cuts.push(Object.assign({}, bx, { z0: fr.z - d - 0.5, z1: fr.z - 0.03 })); if (d > 0.5) at.carves.push(Object.assign({}, bx, { deep: true, z0: fr.z - d - 0.6, z1: fr.z + 0.2 })); }
    for (const l of out.lean || []) { const c9 = I.toMap(fr, l.side === 'left' ? -l.w / 2 : W + l.w / 2, (l.y0 + l.y1) / 2, 0); if ([[0.1, l.y0 + 0.1], [l.w - 0.1, l.y0 + 0.1], [l.w - 0.1, l.y1 - 0.1], [0.1, l.y1 - 0.1]].some(([x, y]) => { const p = I.toMap(fr, l.side === 'left' ? -x : W + x, y, 0); return G(p[0], p[1]) > fr.z - 0.02; })) at.pits.push({ cx: c9[0], cy: c9[1], ux: fr.u[0], uy: fr.u[1], hu: l.w / 2 - 0.02, hd: (l.y1 - l.y0) / 2 - 0.02, z0: fr.z - 1.5, z1: fr.z + 3 }); }
    return at;
  };

  // ---- the big doors ---------------------------------------------------------------------------------------------------------------
  // the triangles of the buildings' own mesh inside a box over one leaf, as a mesh of its own, drawn by the same material but
  // not cut away with the rest: [mesh in the room's frame]
  const uncut = new WeakMap(), plainOf = (m) => { let q = uncut.get(m); if (!q) { q = m.clone(); q.customProgramCacheKey = m.customProgramCacheKey ? () => m.customProgramCacheKey() : q.customProgramCacheKey; const was = m.onBeforeCompile; q.onBeforeCompile = (sh, ren) => { was.call(m, sh, ren); if (sh.uniforms.uCutN) sh.uniforms.uCutN = { value: 0 }; }; uncut.set(m, q); } return q; };
  function lifted(THREE, fr, x0, x1, y0, y1, z0, z1, top) {
    const out = [], v3 = new THREE.Vector3(), A = MB.interiors.toMap(fr, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), reach = Math.hypot(x1 - x0, y1 - y0, z1 - z0), inv = new THREE.Matrix4().makeRotationY(Math.atan2(fr.u[1], fr.u[0])).setPosition(fr.o[0], fr.z, -fr.o[1]).invert();
    for (const m of MB.view3d.walkHost().buildingMeshes()) {
      const g = m.geometry, P = g && g.attributes.position; if (!P || !m.visible) continue; m.updateWorldMatrix(true, false); v3.set(A[0], A[2], -A[1]); if (g.boundingSphere && g.boundingSphere.radius > 0) { const bs = g.boundingSphere.clone().applyMatrix4(m.matrixWorld); if (bs.center.distanceTo(v3) > bs.radius + reach) continue; }
      const M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), e = M.elements, ix = g.index, n = ix ? ix.count : P.count, take = [], ok = (i) => { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), x = e[0] * a + e[4] * b + e[8] * c + e[12], z = e[1] * a + e[5] * b + e[9] * c + e[13], y = -(e[2] * a + e[6] * b + e[10] * c + e[14]); return x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1; };
      for (let i = 0; i < n; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; if (ok(a) && ok(b) && ok(c)) take.push(a, b, c); } if (!take.length) continue;
      const q = new THREE.BufferGeometry(); for (const k in g.attributes) { const s = g.attributes[k], arr = new (s.array ? s.array.constructor : s.data.array.constructor)(take.length * s.itemSize), d = new THREE.BufferAttribute(arr, s.itemSize, s.normalized); if (s.gpuType) d.gpuType = s.gpuType; const get = ['getX', 'getY', 'getZ', 'getW'], set = ['setX', 'setY', 'setZ', 'setW']; take.forEach((i, j) => { for (let c = 0; c < s.itemSize; c++) d[set[c]](j, s[get[c]](i)); }); q.setAttribute(k, d); }
      const mesh = new THREE.Mesh(q, Array.isArray(m.material) ? m.material.map(plainOf) : plainOf(m.material)); if (Array.isArray(m.material)) q.addGroup(0, take.length, 0); mesh.applyMatrix4(M); if (top != null) { mesh.updateMatrix(); q.applyMatrix4(mesh.matrix); mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1); const Q9 = q.attributes.position; for (let i = 0; i < Q9.count; i++) if (Q9.getY(i) > top) Q9.setY(i, top); } mesh.castShadow = false; mesh.receiveShadow = m.receiveShadow; mesh.customDepthMaterial = m.customDepthMaterial; out.push(mesh);
    }
    return out;
  }
  LL.join = (room, THREE, C, set) => {
    const { at, grp } = room; if (!isBarn(at.laid)) return drawn.join(room, THREE, C, set); const rec = at.laid.barn, { W, D: Dp } = rec.o, F = C.F, host = MB.view3d.walkHost(), hung = []; let dark = new THREE.MeshStandardMaterial({ color: 0x17120d, roughness: 1, envMapIntensity: 0 });
    const bar = (g, w, t, h, x, y, z, turned) => { const q = new THREE.Mesh(new THREE.BoxGeometry(turned ? t : w, h, turned ? w : t), dark); q.position.set(x, z + h / 2, -y); q.userData.interior = true; g.add(q); };
    for (const d of at.slides) {
      const flat = d.wall === 'front' || d.wall === 'back', out = { front: [0, -1], back: [0, 1], left: [-1, 0], right: [1, 0] }[d.wall], base = { front: 0, back: Dp, left: 0, right: W }[d.wall], leaves = [], turn = { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[d.wall];
      for (const s of [-1, 1]) {
        const u0 = s < 0 ? d.x - d.w / 2 - 0.006 : d.x + 0.002, u1 = s < 0 ? d.x - 0.002 : d.x + d.w / 2 + 0.006, lo = base + Math.min(out[flat ? 1 : 0] * 0.022, out[flat ? 1 : 0] * 0.222), hi = base + Math.max(out[flat ? 1 : 0] * 0.022, out[flat ? 1 : 0] * 0.222), p = new THREE.Group(); p.name = 'slide'; for (const m of flat ? lifted(THREE, at.frame, u0, u1, lo, hi, 0.04, d.h + 0.004) : lifted(THREE, at.frame, lo, hi, u0, u1, 0.04, d.h + 0.004)) p.add(m);
        // (its inner side: boards on ledges, in the room's light)
        if (F.families && F.families.barndoor) { const spec = F.roll('barndoor', (rec.seed | 0) & 0xffff, { kind: ['slide'], look: [rec.look] }); spec.w = r3(d.w / 2 - 0.039); spec.h = r3(d.h - 0.08); const m = F.three(THREE, spec, 0, host.renderer, null, set), c = d.x + s * (spec.w / 2 + 0.0002), o = 0.0155; m.position.set(flat ? c : base + out[0] * o, 0.05, -(flat ? base + out[1] * o : c)); m.rotation.y = turn + Math.PI; if (s * (d.wall === 'back' || d.wall === 'left' ? -1 : 1) < 0) m.scale.x = -1; p.add(m); }
        if (s < 0) bar(p, 0.0232, 0.006, d.h - 0.06, flat ? d.x : base + out[0] * 0.0345, flat ? base + out[1] * 0.0345 : d.x, 0.055, !flat); // (the strip on one leaf that covers the joint of the two)
        p.traverse((q) => { q.userData.interior = true; }); grp.add(p); leaves.push({ p, s, run: d.w * 0.41 });
      }
      const h = d.w / 2, c = flat ? [d.x, base] : [base, d.x]; hung.push({ at: MB.interiors.toMap(at.frame, ...c, 1), t: 0, open: false, slide: true, flat, out, leaves, line: flat ? [d.x - h, base, d.x + h, base] : [base, d.x - h, base, d.x + h], reach: h + 1.9 });
    }
    // (the everyday door in the big ones: hung where they are, it swings out)
    for (const d of at.leaves) { if (!F.families || !F.families.barndoor) continue; const steel9 = !!(MB.barnShell.WASHED || {})[rec.o.kind], spec = F.roll('barndoor', (rec.seed | 0) & 0xffff, { kind: [steel9 ? 'metal' : 'leaf'], look: [rec.look] }), p = new THREE.Group(), on = steel9 && d.on, y = on ? -0.026 : -0.088, h = d.w / 2; spec.w = r3(on ? d.w - 0.126 : d.w + 0.06); spec.h = r3(on ? d.h - 0.076 : d.h + 0.05); if (on) spec.paint = Array.from(on.k); if (at.laid.src.paint) spec.paint = Array.from(at.laid.src.paint); const m = F.three(THREE, spec, 0, host.renderer, null, set); m.position.set(spec.w / 2, 0.012, -0.017); p.add(m); const px = d.x - spec.w / 2, lf = MB.barnRules.leaf(rec.o); /* (what the big leaves' frames have across it, the length of it) */ if (lf) for (const q of lifted(THREE, at.frame, lf.x - 0.2, lf.x + 0.2, -0.16, -0.107, -0.06, lf.h + 0.01, d.h + 0.05)) { q.position.x -= px; q.position.z -= 0.105; p.add(q); } p.position.set(d.x - spec.w / 2, 0, -y + 0.017); p.traverse((q) => { q.userData.interior = true; }); grp.add(p); if (on) { // (in the painted frame the building has round it, a stop all round behind the leaf)
        const was = dark; dark = was.clone(); dark.color.setRGB(...on.frame); for (const g of [-1, 1]) { bar(grp, 0.06, 0.1, d.h, d.x + g * (h - 0.03), 0, 0); bar(grp, 0.018, 0.03, d.h - 0.06, d.x + g * (h - 0.0685), 0.014, 0); } bar(grp, d.w - 0.12, 0.1, 0.06, d.x, 0, d.h - 0.06); bar(grp, d.w - 0.12, 0.03, 0.018, d.x, 0.014, d.h - 0.0775); dark = was;
      } else /* (the stops it shuts against) */ for (const g of [-1, 1]) bar(grp, 0.05, 0.03, d.h + 0.06, d.x + g * (spec.w / 2 + 0.001), -0.05, 0.012); if (!on) bar(grp, spec.w, 0.03, 0.05, d.x, -0.05, d.h + 0.035); hung.push({ at: MB.interiors.toMap(at.frame, d.x, 0, 1), t: 0, open: false, turn: true, p, line: [d.x - h, 0, d.x + h, 0], reach: 1.9 }); }
    return hung;
  };
  LL.swing = (room, me, dt) => {
    if (!isBarn(room.at.laid)) return drawn.swing(room, me, dt); let changed = false;
    for (const d of room.hung || []) { const near = Math.hypot(d.at[0] - me.x, d.at[1] - me.y) < d.reach && Math.abs(me.z - room.at.frame.z) < 1.6, t = Math.max(0, Math.min(1, d.t + (near ? 1 : -1) * dt * 0.9)); if (t !== d.t) { d.t = t; if (d.turn) d.p.rotation.y = -t * t * (3 - 2 * t) * 1.62; else BL.slide(d); } if (t > 0.5 !== d.open) { d.open = t > 0.5; changed = true; } } return changed;
  };
  // (out a hand first, clear of the stone at the foot of the wall, then along the rail)
  BL.slide = (d) => { const o = Math.min(1, d.t / 0.15), k = Math.max(0, (d.t - 0.12) / 0.88), e = k * k * (3 - 2 * k); for (const l of d.leaves) { const a = l.s * l.run * e, c = 0.1 * o * o * (3 - 2 * o); l.p.position.set((d.flat ? a : 0) + d.out[0] * c, 0, -((d.flat ? 0 : a) + d.out[1] * c)); } };
  // what is bumped into and stood on besides: the shut doors, the loft, the walls between the rooms, what stands in the loft
  const still = new WeakMap();
  LL.shut = (room) => {
    if (!isBarn(room.at.laid)) return drawn.shut(room); const out = (room.hung || []).filter((d) => !d.open).flatMap(({ line: [a, b, c, e] }) => [a, b, 0, c, e, 0, c, e, 2.6, a, b, 0, c, e, 2.6, a, b, 2.6]), rec = room.at.laid.barn; let l = still.get(room.plan);
    if (!l) { l = MB.barnShell.solids(rec); for (const p of room.plan.pieces) if (p.z0 > 1.7 && !p.flat) { const [x0, y0, x1, y1] = p.rect, c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0 = p.z0, z1 = Math.min(p.z1, p.z0 + 2.2); c.forEach(([x, y], i) => { const [q, v] = c[(i + 1) % 4]; l.push(x, y, z0, q, v, z0, q, v, z1, x, y, z0, q, v, z1, x, y, z1); }); l.push(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y0, z1, x1, y1, z1, x0, y1, z1); } still.set(room.plan, l); }
    return out.concat(l);
  };
})();
