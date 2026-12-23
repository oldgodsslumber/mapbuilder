// Rooms baked when placed (ROOMS_AND_FOUNDRY_PREP_PLAN.md step 0). What a shop holds is laid out once,
// soon after the building is placed, and the finished layout is saved with the map: every piece with
// its spec, place and turn, the rooms, walls, doors, stairs and services (js/interiors.js I.plan's
// whole result). From then on the room is that, whatever js/interiors.js becomes, until the building
// is bulldozed, rerolled, or made another place or shape. Edits by hand (the interior designer) are
// laid over the baked room as they were over the rolled one.
//
// Kept on the building as b.baked: up to KEEP entries, newest first,
//   {k: what it was placed as (Bk.keyOf), fp: its outline in its own frame, unit?, cv: the furniture
//    catalog's version that made it (js/catalogs.js), r: "media:<hash>"}
// the layout itself packed and deflated in the media store (js/media.js), so the world stays small,
// undo is cheap and the .mappy carries it. More than one, so an undo finds the room it had.
//
// A queue bakes what has none: new buildings, and every room of a map saved before this, when it is
// opened. The layouts are worked out in a worker (js/furnish-worker.js).
(function () {
  const MB = window.MB;
  const D = MB.doc;
  const Bk = (MB.roomBake = {});
  const KEEP = 4, WAIT = 2500; // entries kept a shop; ms of quiet before the queue starts
  const TYPE = 'application/octet-stream';
  const fhOf = (b) => b.resolved.floorHeight || (MB.buildings.type(b.buildingType) || {}).floorHeight || 3.6;

  // ---- a plan as bytes (js/room-flat.js, deflated) ---------------------------------------------
  const Fl = MB.roomFlat;
  const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  Bk.packed = (json) => through(new TextEncoder().encode(json), new CompressionStream('deflate-raw'));
  Bk.unpacked = async (bytes) => {
    const o = JSON.parse(new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw'))));
    return Fl.plan(o);
  };

  // ---- what it was placed as -----------------------------------------------------------------
  // The stored facts that make it this place: not one of them worked out by code that may change.
  Bk.keyOf = function (b, unit) {
    const r = b.resolved, iv = b.interior || {}, s = unit != null && r.shops ? r.shops[unit] : null;
    return JSON.stringify([b.id, b.seed | 0, b.buildingType || '', b.designId || '', unit == null ? null : unit, s ? [r.shops.length, s.trade || '', s.venue || ''] : [iv.recipe || '', iv.venue || '', r.trade || ''], +(+(r.floorHeight || 0)).toFixed(2), ...(r.stair ? [[r.stair.x, r.stair.w, r.stair.k]] : [])]);
  };
  // the outline in the building's own frame (its front down), so moving or turning it changes nothing
  const outline = (b) => {
    const r = b.resolved, f = r.frontDir || [0, -1], p0 = r.footprint[0];
    return r.footprint.map((p) => { const x = p[0] - p0[0], y = p[1] - p0[1]; return [+(x * -f[1] + y * f[0]).toFixed(2), +(x * f[0] + y * f[1]).toFixed(2)]; });
  };
  const sameShape = (p, q) => p.length === q.length && p.every((a, i) => Math.abs(a[0] - q[i][0]) < 0.05 && Math.abs(a[1] - q[i][1]) < 0.05);
  Bk.entry = function (b, unit) {
    if (!b || !b.resolved || !b.resolved.footprint || !Array.isArray(b.baked)) return null;
    const k = Bk.keyOf(b, unit), fp = outline(b);
    return b.baked.find((e) => e && e.k === k && sameShape(e.fp, fp)) || null;
  };
  // (set outside the undo history, like the roll itself: it is part of having placed the building)
  async function keep(b, unit, k, fp, json) {
    const r = await MB.media.put(await Bk.packed(json), TYPE);
    // (changed or gone while it was worked out: not this one's any more)
    if (D.get('buildings', b.id) !== b || Bk.keyOf(b, unit) !== k || !sameShape(outline(b), fp)) return null;
    const u = unit == null ? null : unit, e = Object.assign({ k, fp, cv: MB.catalogs.now, r }, u == null ? {} : { unit: u });
    const old = (b.baked || []).filter((q) => q.k !== k || !sameShape(q.fp, fp)), mine = old.filter((q) => (q.unit == null ? null : q.unit) === u).slice(0, KEEP - 1);
    b.baked = [e, ...mine, ...old.filter((q) => (q.unit == null ? null : q.unit) !== u)];
    return e;
  }

  // ---- a room, baked or baked now --------------------------------------------------------------
  // (the room without its hand edits: those are laid over it each time)
  const bare = (room) => { const q = Object.assign({}, room); delete q.edits; return q; };
  // the room's plan, knowing its catalog version (plan.cv), the hand edits laid over it by that version
  const dress = async (plan, cv, room) => { const C = await MB.catalogs.get(cv); plan.cv = cv; if (room && MB.interiors.fitDoors) MB.interiors.fitDoors(plan, room); return C.I.withEdits(plan, room && room.edits); };
  // building b's saved layout with its edits on it, or null when it has none (or this browser lost it)
  Bk.load = async function (b, unit, room) {
    const e = Bk.entry(b, unit);
    if (!e) return null;
    try {
      const rec = await MB.media.get(e.r);
      if (!rec) return null;
      return await dress(await Bk.unpacked(rec.bytes), e.cv || 1, room);
    } catch (err) { console.warn('the baked room of', b.id, err); return null; }
  };
  // the same, baked first when it has none. at: I.fromBuilding(b, wins, fh, unit)
  Bk.plan = async function (b, unit, at) {
    const got = await Bk.load(b, unit, at.room);
    if (got) return got;
    const k = Bk.keyOf(b, unit), fp = outline(b), json = await laidOut(bare(at.room));
    if (await keep(b, unit, k, fp, json)) changed();
    return dress(Fl.plan(JSON.parse(json)), MB.catalogs.now, at.room);
  };

  // ---- laying out, off the page's thread -------------------------------------------------------
  let worker = null, noWorker = false, n = 0;
  const waiting = new Map();
  const here = (room) => Fl.json(MB.interiors.plan(room));
  // (laid out on the page after all; one that can't be is an error for whoever asked, never a wait without end)
  const fallBack = (w) => { try { w.ok(here(w.room)); } catch (e) { w.no(e); } };
  function laidOut(room) {
    if (!worker && !noWorker) {
      try {
        worker = new Worker('js/furnish-worker.js?v=513');
        worker.onmessage = (e) => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); if (w) { if (e.data.error) { console.warn('baking a room', e.data.error); fallBack(w); } else w.ok(e.data.json); } };
        worker.onerror = () => { noWorker = true; worker = null; const all = [...waiting.values()]; waiting.clear(); all.forEach(fallBack); };
      } catch (e) { noWorker = true; }
    }
    if (noWorker) return new Promise((ok, no) => fallBack({ ok, no, room }));
    return new Promise((ok, no) => { const id = ++n; waiting.set(id, { ok, no, room }); worker.postMessage({ plan: room, id }); });
  }
  Bk.laidOut = laidOut;

  // ---- the queue ---------------------------------------------------------------------------------
  let timer = 0, running = false, again = false, poke = 0;
  Bk.stats = { left: 0, done: 0 };
  Bk.enabled = true;
  // (told to the autosave now and then, not for every room)
  const changed = () => { if (!poke) poke = setTimeout(() => { poke = 0; D.poke('bake'); }, 1500); };
  const unitsOf = (b) => { const s = b.resolved && b.resolved.shops; return s && s.length > 1 ? s.map((x, i) => i) : [null]; };
  // the rooms still without a baked layout
  const missing = () => {
    const out = [];
    for (const b of (D.world && D.world.buildings) || []) {
      if (!b.interior || !b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) continue;
      for (const u of unitsOf(b)) if (!Bk.entry(b, u) && !none.has(Bk.keyOf(b, u) + JSON.stringify(outline(b)))) out.push([b, u]);
    }
    return out;
  };
  const none = new Set(); // (places with no room to walk into after all: not asked again)
  Bk.missing = missing;
  const quiet = () => new Promise((r) => setTimeout(r, 0));
  Bk.run = async function () {
    if (running) { again = true; return; }
    running = true;
    try {
      let list = missing();
      if (!list.length || !(await MB.interiorsLive.load())) return;
      await MB.view3d.cookbookReady();
      do {
        again = false;
        const world = D.world;
        Bk.stats = { left: list.length, done: 0 };
        for (const [b, u] of list) {
          if (D.world !== world || !Bk.enabled) break;
          if (D.inTx() || D.get('buildings', b.id) !== b || !b.resolved || Bk.entry(b, u)) { Bk.stats.left--; continue; }
          try {
            const k = Bk.keyOf(b, u), fp = outline(b), got = MB.view3d.openingsOf(b), at = got && MB.interiors.fromBuilding(b, got.wins, fhOf(b), u);
            if (!at) none.add(k + JSON.stringify(fp));
            else if (await keep(b, u, k, fp, await laidOut(bare(at.room)))) { Bk.stats.done++; changed(); }
          } catch (e) { console.warn('baking', b.id, e); none.add(Bk.keyOf(b, u) + JSON.stringify(outline(b))); }
          Bk.stats.left--;
          await quiet();
        }
        list = missing();
      } while (again && list.length);
    } finally { running = false; Bk.stats.left = 0; }
  };
  // every room baked (a save, an export or a test that must have them all)
  Bk.all = async function () {
    while (running) await new Promise((r) => setTimeout(r, 50));
    await Bk.run();
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (D.world && Bk.enabled) Bk.run().catch((e) => console.warn('baking rooms', e)); }, WAIT); };
  D.on('load', () => { none.clear(); later(); });
  D.on('change', (c) => { if (!c || c.kind !== 'bake') later(); });
})();
