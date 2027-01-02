// A warehouse, a trucking place or a repair or trade shop walked into on the map: every floor of its plan (js/industry-plan.js), furnished by
// js/industry-inside.js and shown as the floors of a building whose inside was drawn are (js/inside-live.js, whose L.of
// and L.has answer for these as well).
//
// Laid out once, soon after it is placed, and saved with the building as a shop's room is (js/room-bake.js): an entry of
// b.baked, { k: what it was laid out as, fp: [], unit: 'in', cv: the furniture catalog's version, r: "media:<hash>" }. From
// then on it is that one, whatever the code becomes, until the place is made another.
//   IV.takes(b)   it has an inside of this kind, or will
//   IV.all()      every one of them laid out (a test, an export)
// Loads after js/inside-live.js and before js/interiors-live.js.
(function () {
  const MB = window.MB, D = MB.doc, LL = MB.insideLive, IV = (MB.industryLive = {}), WAIT = 2500, KEEP = 3, UNIT = 'in', NAMES = { ware: 'Warehouse', truck: 'Truck terminal', trade: 'Workshop', factory: 'Factory' }, READY = new Set(['food', 'laundry', 'tanks', 'print', 'loft', 'machine', 'hall', 'bulk', 'clean', 'power', 'heat', 'coalheat', 'substation', 'exchange', 'waste', 'transfer', 'depot', 'yard', 'dock', 'ferry']); // (READY: the factories whose rooms are done, as in js/factory-inside.js)
  IV.enabled = true; IV.OFF = new Set(); // (kinds left with the inside they had: 'family:kind')
  const failed = new Set(), bad = new Set(), loaded = new Map(), loading = new Set();
  const indOf = (b) => { const ind = IV.enabled && LL.enabled && b && !b.designId && MB.industryPlan ? MB.industryPlan.of(b) : null; return ind && NAMES[ind.family] && (ind.family !== 'factory' || READY.has(ind.kind)) && !IV.OFF.has(ind.family + ':' + ind.kind) ? ind : null; };
  // (what it is laid out as: its plan and its seed)
  const keys = new WeakMap(), hash = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const keyOf = (b, ind) => { let k = keys.get(ind); if (!k) { const { family, kind, building, floors } = ind, s = JSON.stringify([family, kind, building, floors]), t = family === 'ware' ? s.replace(/"Freight elevator"/g, '"Freight lift"') : s; /* (a warehouse's name for it when the first ones were saved: another word here would have them all laid out again) */ keys.set(ind, (k = hash(t) + t.length.toString(36))); } return 'in:' + (b.seed | 0) + ':' + k; };
  const entry = (b, k) => (Array.isArray(b.baked) ? b.baked.find((e) => e && e.unit === UNIT && e.k === k && !bad.has(e.r)) : null) || null;
  IV.takes = (b) => { const ind = indOf(b); return !!ind && !failed.has(b.id + keyOf(b, ind)); };

  // ---- where it stands -----------------------------------------------------------------------
  // the plan's meters to the map's: { to, dir, from, flip }. flip: the lot's own frame runs the other way round from a
  // room's (its u to the left looking in), so the plan is laid out mirrored and its u counted the other way
  const frameOf = (b, ind) => {
    const lot = D.get('lots', b.lot), f = lot && MB.buildings.frontFrame(lot), r = ind.building, p = b.resolved.footprint; if (!f || !p || p.length !== 4) return null;
    if (![[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].every((c) => { const w = f.world(c[0], c[1]); return p.some((q) => Math.hypot(q[0] - w[0], q[1] - w[1]) < 0.3); })) return null;
    const flip = f.u[0] * f.v[1] - f.u[1] * f.v[0] < 0, s = flip ? -1 : 1; return { flip, to: (x, y) => f.world(s * x, y), dir: (x, y) => [s * x * f.u[0] + y * f.v[0], s * x * f.u[1] + y * f.v[1]], from: (x, y) => { const q = f.local([x, y]); return [s * q[0], q[1]]; } };
  };
  const turned = (ind) => { const R = (r) => (r ? [-r[2], r[1], -r[0], r[3]] : r), P = (p) => [-p[0], p[1]]; return Object.assign({}, ind, { building: R(ind.building), floors: ind.floors.map((f) => Object.assign({}, f, { rect: R(f.rect), rooms: f.rooms.map((a) => Object.assign({}, a, { rect: R(a.rect) }, ...['fit', 'places', 'pits'].map((k) => (a[k] ? { [k]: a[k].map(R) } : {})))), docks: f.docks.map((d) => Object.assign({}, d, { at: P(d.at), face: P(d.face) }, d.spot ? { spot: R(d.spot) } : {})), doors: f.doors.map((d) => Object.assign({}, d, { at: P(d.at), face: P(d.face) })), stairs: (f.stairs || []).map(R), lifts: (f.lifts || []).map(R) })) }); };
  // how high its first floor lies: the foot of its lowest door
  const footOf = (wins) => Math.min(...wins.filter((w) => w.h >= 1.9).map((w) => w.z - w.h / 2));

  // ---- laid out and saved --------------------------------------------------------------------
  let worker = null, waiting = null;
  const ask = (q) => new Promise((ok, no) => {
    if (!worker) { worker = new Worker('js/furnish-worker.js?v=546'); worker.onmessage = (e) => { const w = waiting; waiting = null; if (w) e.data.json ? w.ok(e.data.json) : w.no(new Error(e.data.error || 'nothing came back')); }; worker.onerror = (e) => { const w = waiting; waiting = null; worker.terminate(); worker = null; if (w) w.no(new Error(e.message || 'the worker stopped')); }; }
    waiting = { ok, no }; worker.postMessage({ industry: q, id: 1 });
  });
  async function bake(b) {
    const ind = indOf(b), k = keyOf(b, ind), id = b.id, X = frameOf(b, ind), got = X && MB.view3d.openingsOf(b), z0 = got ? footOf(got.wins) : NaN, t0 = performance.now(); if (!Number.isFinite(z0)) { failed.add(id + k); return; }
    const wins = got.wins.map((w) => { const p = X.from(w.x, w.y), o = X.from(0, 0), n = X.from(w.nx, w.ny); return { u: p[0], v: p[1], nu: n[0] - o[0], nv: n[1] - o[1], w: w.w, h: w.h, z: w.z - z0 }; });
    const q = X.flip ? turned(ind) : ind, json = await ask({ ind: { family: q.family, kind: q.kind, jp: q.jp, building: q.building, floors: q.floors, line: q.line }, seed: b.seed | 0, wins }), rec = JSON.parse(json); IV.took = Math.round(performance.now() - t0);
    if (!rec.zones.length) { failed.add(id + k); return; } const ref = await MB.media.put(await MB.roomBake.packed(json), 'application/octet-stream');
    if (D.get('buildings', id) !== b || !indOf(b) || keyOf(b, indOf(b)) !== k) return; // (made another meanwhile)
    // (outside the undo history, as a shop's room is)
    bad.delete(ref); keep(ref, rec); const l = b.baked || []; b.baked = [{ k, fp: [], unit: UNIT, cv: MB.catalogs.now, r: ref }, ...l.filter((e) => e.unit === UNIT && e.k !== k).slice(0, KEEP - 1), ...l.filter((e) => e.unit !== UNIT)]; D.poke('bake');
  }
  const missing = () => ((D.world && D.world.buildings) || []).filter((b) => b.resolved && IV.takes(b) && !entry(b, keyOf(b, indOf(b))));
  let timer = 0, run = null;
  IV.busy = () => !!run; IV.missing = missing;
  IV.all = () => run || (run = (async () => {
    await null; try { let l; while (IV.enabled && D.world && (l = missing()).length) { if (!(await MB.interiorsLive.load())) return; await MB.view3d.cookbookReady(); if (D.inTx()) { await new Promise((r) => setTimeout(r, 200)); continue; } const b = l[0], k = b.id + keyOf(b, indOf(b)); try { await bake(b); if (!entry(b, keyOf(b, indOf(b))) && D.get('buildings', b.id) === b && b.id + keyOf(b, indOf(b)) === k) failed.add(k); } catch (e) { console.warn('the inside of', b.id, e); failed.add(k); } await new Promise((r) => setTimeout(r, 0)); } } finally { run = null; if (worker && !waiting) { worker.terminate(); worker = null; } }
  })());
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (D.world && IV.enabled) IV.all(); }, WAIT); };
  D.on('load', () => { failed.clear(); bad.clear(); loaded.clear(); later(); }); D.on('change', (c) => { if (!c || c.kind !== 'bake') later(); });

  const keep = (ref, o) => { loaded.delete(ref); loaded.set(ref, o); while (loaded.size > 6) loaded.delete(loaded.keys().next().value); };
  const lost = (ref) => { bad.add(ref); later(); };
  // (one laid out before the walls were open before its stairs and elevators: open them in what is drawn, the saved map stays as it is)
  const opened = (o) => { for (const z of o.zones || []) try { const p = MB.roomFlat.unflat(z.plan); if (MB.roomFlat.openShafts(p).length) z.plan = MB.roomFlat.flat(p); } catch (e) { console.warn('the stairs of', z.id, e); } };
  async function load(ref) {
    if (loading.has(ref)) return; loading.add(ref);
    try { const rec = await MB.media.get(ref); if (!rec) { lost(ref); return; } const o = JSON.parse(new TextDecoder().decode(await new Response(new Blob([rec.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); if (o.format > 1) { lost(ref); return; } opened(o); keep(ref, o); } catch (e) { console.warn('the inside of a warehouse', e); lost(ref); } finally { loading.delete(ref); }
  }

  // ---- on the map ----------------------------------------------------------------------------
  const places = new WeakMap(), drawn = { of: LL.of, has: LL.has }, WAITS = { rooms: [], wait: true };
  const nameOf = (b, floor) => { const t = MB.buildings.type(b.buildingType) || {}; return (t.name || t.label || NAMES[indOf(b).family]) + (floor ? ', floor ' + (floor + 1) : ''); };
  LL.of = (b) => {
    if (!b || !b.resolved || !IV.takes(b)) return drawn.of(b); const ind = indOf(b), e = entry(b, keyOf(b, ind)); if (!e) return WAITS;
    const wins = MB.view3d.buildingWins(b.id) || [], had = places.get(b.resolved); if (had && had.ref === e.r && had.wins === wins) return had.of; // (its doors are found again when the ground under it moves)
    const rec = wins.length ? loaded.get(e.r) : null; if (!rec) { if (wins.length) load(e.r); return WAITS; } keep(e.r, rec);
    const X = frameOf(b, ind), z0 = footOf(wins); if (!X || !Number.isFinite(z0)) { places.set(b.resolved, { ref: e.r, wins, of: null }); return null; }
    const of = { ref: e.r, made: e.r + '@' + z0.toFixed(2), cv: e.cv || 1, X, z0, fh: rec.fh, style: null, dug: null, beside: [], rooms: rec.zones.map((g) => ({ unit: 'in:' + g.id, g, fh: rec.fh, tall: 1, floor: g.floor, name: nameOf(b, g.floor), frame: { o: X.to(...g.o), u: X.dir(1, 0), n: X.dir(0, 1), z: z0 + g.floor * rec.fh } })) };
    places.set(b.resolved, { ref: e.r, wins, of }); return of;
  };
  LL.has = (b) => { if (!b || !b.resolved || !IV.takes(b)) return drawn.has(b); const had = places.get(b.resolved), e = entry(b, keyOf(b, indOf(b))); return !(e && had && had.ref === e.r && !had.of); };
})();
