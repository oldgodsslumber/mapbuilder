// What stands on each lot, kept as it was placed (ROOMS_AND_FOUNDRY_PREP_PLAN.md step 0b): driveways
// and walks, work yards, business lots, clubhouse grounds, gardens, porches and decks, the services a
// shop shows outside, yard trees; and along each street, at each corner and in each park: street trees,
// poles and lamps, signals, signs, hydrants and the like, a park's layout. They are worked out from the
// lot and the building, the road, the park (furniture.js, garden.js, yard.js, treegen.js, parks.js,
// interior-kinds.js K.servicesOf), and what was worked out is saved with the map.
//
// A map opened in a newer version of the app shows what was saved. Today's code still works each one
// out once, only to compare: as long as its answer stays what it first was, nothing the lot depends on
// has been edited, and the saved one stands. Once an edit (to the lot, the building, the road in front,
// the water, the style library) changes that answer, the lot takes the new one; an undo brings the
// saved one back. In the version that made them the two are the same, and nothing is compared.
//
// Saved as world.lotBake = {format, chunks: ["media:<hash>", ...]}: each chunk deflated JSON
//   {<building id, or '<list>:<id>' for a road segment, a node or a park>: {sig, v: {<kind>: [the version that made it, the value]}}}
// (js/media.js, so the .mappy carries them), outside the undo history. A value is plain JSON; its
// frame's functions (world, local, at) are saved as the frame itself, a road segment as its id.
(function () {
  const MB = window.MB;
  const D = MB.doc;
  const LB = (MB.lotBake = {});
  const MADE = ((document.currentScript && document.currentScript.src.match(/\?v=(\w+)/)) || [])[1] || '0';
  const FORMAT = 1, WAIT = 6000, SLICE = 8, PER = 200;
  LB.made = MADE; // (a test may set another: a newer version of the app)
  LB.enabled = true;
  LB.stats = { kept: 0, changed: 0, saved: 0, bytes: 0 };

  // ---- a value as plain JSON and back ------------------------------------------------------------
  const FRAME = ['world', 'at'];
  LB.freeze = function (val) {
    if (!val || typeof val !== 'object') return val === undefined ? null : val;
    const out = JSON.parse(JSON.stringify(val, (k, q) => (k === 'seg' && q && q.id ? { $seg: q.id } : q)));
    if (!Array.isArray(val)) for (const k of FRAME) {
      if (typeof val[k] !== 'function') continue; // (an array has an at() of its own)
      const o = val[k](0, 0), a = val[k](1, 0), c = val[k](0, 1);
      out['$' + k] = [o[0], o[1], a[0] - o[0], a[1] - o[1], c[0] - o[0], c[1] - o[1]];
    }
    return out;
  };
  LB.thaw = function (data) {
    if (!data || typeof data !== 'object') return data;
    const out = JSON.parse(JSON.stringify(data));
    for (const k of FRAME) {
      const f = out['$' + k];
      if (!f) continue;
      delete out['$' + k];
      out[k] = (u, v) => [f[0] + f[2] * u + f[4] * v, f[1] + f[3] * u + f[5] * v];
      if (k === 'world') out.local = (p) => [(p[0] - f[0]) * f[2] + (p[1] - f[1]) * f[3], (p[0] - f[0]) * f[4] + (p[1] - f[1]) * f[5]];
    }
    if (out.seg && out.seg.$seg) out.seg = MB.roads.seg(out.seg.$seg) || null;
    return out;
  };
  const hash = (s) => {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return ((b ^ (b >>> 15)) >>> 0).toString(36) + ((a ^ (a >>> 13)) >>> 0).toString(36);
  };
  const textOf = (val) => JSON.stringify(LB.freeze(val));
  // the stored facts a lot was laid out from (never anything worked out by code that may change)
  const BUILD = 'buildings', SEGS = 'roads.segments', NODES = 'roads.nodes', GREEN = 'greenery';
  const keyOf = (path, o) => (path === BUILD ? o.id : path + ':' + o.id);
  const at = (id) => { const n = D.get(NODES, id); return n ? [n.x, n.y] : null; };
  const sigOf = (b, path) => {
    if (path === SEGS) return hash(JSON.stringify([b, at(b.from), at(b.to)]));
    if (path && path !== BUILD) return hash(JSON.stringify(b));
    const lot = D.get('lots', b.lot) || {}, r = b.resolved || {}; return hash(JSON.stringify([r.footprint, r.floors, r.roof, b.yard || null, b.seed, b.buildingType, b.designId || null, lot.polygon, lot.front, lot.frontageSegment || null])); };

  // ---- what stands, saved or worked out ------------------------------------------------------------
  let saved = new Map(); // building id -> {sig, v, was: {kind: hash of today's first answer}, got: {kind: thawed}}
  let now = new Map(); // building id -> {kind: {val} or {data: [made, value]}}: what is shown
  let warmed = false, loose = false;
  // (the style library or the land edited before today's first answers were in: those not in yet follow the edit)
  D.on('op', (op) => { if (saved.size && !warmed && /^styleLibrary\.|^water|^terrain|^surfaces$/.test(op.path)) loose = true; });
  // kind of building b: compute() is today's answer
  LB.hold = function (b, kind, compute, path = BUILD) {
    const val = compute();
    if (!LB.enabled || !b || !b.id || D.get(path, b.id) !== b) return val;
    const id = keyOf(path, b);
    let mine = now.get(id);
    if (!mine) now.set(id, (mine = {}));
    const s = saved.get(id), kept = s && s.v[kind];
    if (!kept || kept[0] === LB.made) { mine[kind] = { val }; return val; }
    const h = hash(textOf(val));
    if (s.was[kind] === undefined && !loose && s.sig === sigOf(b, path)) s.was[kind] = h;
    if (s.was[kind] !== h) { LB.stats.changed++; mine[kind] = { val }; return val; }
    LB.stats.kept++;
    mine[kind] = { data: kept };
    if (!(kind in s.got) || (s.got[kind] && s.got[kind].seg && !MB.roads.seg(s.got[kind].seg.id))) s.got[kind] = LB.thaw(kept[1]);
    return s.got[kind];
  };

  // ---- opening and saving ----------------------------------------------------------------------------
  // Before D.load (js/store.js): the map's saved lots read, so the first drawing has them.
  let opened = null;
  const unzip = async (bytes) => JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
  const zip = async (text) => new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  LB.open = async function (world) {
    opened = null;
    const lb = world && world.lotBake;
    if (!lb || !(lb.format <= FORMAT) || !Array.isArray(lb.chunks)) return;
    const got = new Map();
    await Promise.all(lb.chunks.map(async (ref) => {
      try {
        const rec = await MB.media.get(ref);
        if (!rec) return;
        const o = await unzip(rec.bytes);
        for (const id in o) got.set(id, { sig: o[id].sig, v: o[id].v, was: {}, got: {} });
      } catch (e) { console.warn('the saved lots', ref, e); }
    }));
    opened = { world, got };
  };
  D.on('load', () => {
    saved = opened && opened.world === D.world ? opened.got : new Map();
    opened = null;
    now = new Map();
    warmed = !saved.size;
    loose = false;
    last = [];
    later();
  });
  // every kind asked for, so nothing is missing (each keeps its own answer until something it needs changes)
  const KINDS = {
    [BUILD]: { yard: (b) => MB.furniture.yard(b), pad: (b) => MB.furniture.pad(b), club: (b) => MB.furniture.club(b), dress: (b) => MB.furniture.dress(b), extras: (b) => MB.yard.extras(b), trees: (b) => MB.treegen.forBuilding(b), garden: (b) => MB.garden.of(b), services: (b) => MB.interiorKinds.servicesOf(b) },
    [SEGS]: { poles: (s) => MB.furniture.polesOn(s), trees: (s) => MB.treegen.forSeg(s), arrows: (s) => MB.furniture.arrowPolesOn(s), snow: (s) => MB.furniture.snowFencesOn(s), props: (s) => MB.furniture.streetPropsOn(s), fixtures: (s) => MB.furniture.roadFixturesOn(s) },
    [NODES]: { corner: () => MB.furniture.cornerProps() },
    [GREEN]: { layout: (g) => MB.parks.layout(g) },
  };
  const all = (b, path) => { for (const k in KINDS[path]) try { KINDS[path][k](b); } catch (e) { /* (drawn without it) */ } };
  let timer = 0, turn = 0, last = []; // last: the hash of each chunk's text as written
  // Write what stands now into the world (a pass in slices; stops when the map changes under it).
  LB.save = async function () {
    const world = D.world, me = ++turn;
    if (!world || !LB.enabled) return false;
    const list = world.buildings.filter((b) => b.resolved && b.resolved.footprint && b.resolved.footprint.length >= 3).map((b) => [b, BUILD]);
    for (const path of [SEGS, NODES, GREEN]) for (const o of D.list(path)) list.push([o, path]);
    const n = Math.max(1, Math.ceil(list.length / PER)), parts = Array.from({ length: n }, () => ({}));
    let t = performance.now();
    for (const [b, path] of list) {
      all(b, path);
      const id = keyOf(path, b), v = {}, q = now.get(id) || {}, sig = sigOf(b, path), s = saved.get(id);
      // (null too: nothing of that kind stands there, and a newer version adds none)
      for (const k in KINDS[path]) v[k] = q[k] ? q[k].data || [LB.made, LB.freeze(q[k].val)] : s && s.sig === sig && s.v[k] ? s.v[k] : [LB.made, null];
      parts[parseInt(hash(id).slice(-4), 36) % n][id] = { sig, v };
      if (performance.now() - t > SLICE) { await new Promise((r) => setTimeout(r, 0)); t = performance.now(); if (turn !== me || D.world !== world) return false; }
    }
    warmed = true;
    const texts = parts.map((p) => JSON.stringify(p)), hs = texts.map(hash), old = (world.lotBake && world.lotBake.chunks) || [], chunks = [];
    let bytes = 0, wrote = 0;
    for (let i = 0; i < n; i++) {
      if (last[i] === hs[i] && old[i]) { chunks.push(old[i]); continue; }
      const z = await zip(texts[i]);
      chunks.push(await MB.media.put(z, 'application/octet-stream'));
      bytes += z.length; wrote++;
      if (turn !== me || D.world !== world) return false;
    }
    last = hs;
    LB.stats.saved = list.length;
    if (wrote) LB.stats.bytes = bytes;
    if (list.length && JSON.stringify(old) !== JSON.stringify(chunks)) { world.lotBake = { format: FORMAT, chunks }; D.poke('bake'); }
    else if (!list.length && world.lotBake) delete world.lotBake;
    return true;
  };
  const later = () => { clearTimeout(timer); turn++; timer = setTimeout(() => LB.save().catch((e) => console.warn('saving the lots', e)), WAIT); };
  D.on('change', (c) => { if (!c || (c.kind !== 'bake' && c.kind !== 'load')) later(); });
})();
