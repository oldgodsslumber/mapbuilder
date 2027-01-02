// Buildings. Each one is a building type + a biome + a seed; the generator turns those into a
// footprint fitted to the lot's shape and a resolved look (floors, roof, materials, colours).
// The result is stored in building.resolved so an engine never has to re-run this logic.
//
// Look resolution, first match wins per property:
//   1. a locked / manually set value on the building (building.overrides)
//   2. the building type's rules      3. the biome's style kit      4. global defaults
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads, V = MB.view, P = MB.poly, T = MB.tools, Z = MB.zones;
  const h = U.h;
  const BUILD = 'buildings', LOTS = 'lots', DESIGNS = 'designs', TYPES = 'styleLibrary.buildingTypes', BIOMES = 'styleLibrary.biomes';
  const B = (MB.buildings = { BUILD, TYPES, BIOMES, DESIGNS });

  const GLOBAL = { floors: 2, roof: 'gable', roofColor: '#4a4d52', roofMaterial: 'asphalt-shingle', wallMaterial: 'clapboard', wallColor: '#c9c2b0', windowStyle: 'double-hung-1over1', trimColor: '#ffffff' };
  B.PROPS = [
    { id: 'floors', name: 'Floors', kind: 'int' },
    { id: 'roof', name: 'Roof', kind: 'vocab', vocab: 'roofTypes' },
    { id: 'roofMaterial', name: 'Roof material', kind: 'vocab', vocab: 'roofMaterials' },
    { id: 'wallMaterial', name: 'Wall material', kind: 'vocab', vocab: 'wallMaterials' },
    { id: 'wallColor', name: 'Wall colour', kind: 'color' },
    { id: 'roofColor', name: 'Roof colour', kind: 'color' },
    { id: 'windowStyle', name: 'Windows', kind: 'vocab', vocab: 'windowStyles' },
    { id: 'trimColor', name: 'Trim colour', kind: 'color' },
    { id: 'setback', name: 'Extra setback (m)', kind: 'num' },
  ];

  // ---- seeded randomness -------------------------------------------------------------------

  B.hash = function (str) {
    let hsh = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hsh ^= str.charCodeAt(i);
      hsh = Math.imul(hsh, 16777619);
    }
    return hsh >>> 0;
  };
  // An independent stream per property, so locking one property never changes another's roll.
  B.rng = (seed, salt) => U.mulberry32(B.hash(seed + '|' + salt));
  // A shared material named in a colour list ('@red-brick': MB.defaults.palettes) stands for all of
  // its colours, sharing its weight between them as the palette weights them. Shared palettes live
  // in the defaults, not the map, so a better red brick shows up in every pack and saved map that
  // names it. Lists are expanded once and kept (by identity).
  let expandedLists = new WeakMap();
  // after a shared palette is changed in place (an editor of shared materials, a test): drop what was expanded
  B.palettesChanged = () => { expandedLists = new WeakMap(); };
  B.expand = function (list, depth = 0) {
    if (!Array.isArray(list) || !list.some((o) => o && typeof o.v === 'string' && o.v[0] === '@')) return list;
    const known = expandedLists.get(list);
    if (known && known.n === list.length) return known.res; // (a list changed in place starts again)
    const pals = (MB.defaults && MB.defaults.palettes) || {}, out = [];
    for (const o of list) {
      if (!(typeof o.v === 'string' && o.v[0] === '@')) { out.push(o); continue; }
      const pal = depth < 4 ? B.expand(pals[o.v.slice(1)], depth + 1) : null;
      if (!Array.isArray(pal) || !pal.length) continue; // (a name nobody has: left out)
      const tot = pal.reduce((t, p) => t + (p.w || 1), 0);
      for (const p of pal) out.push({ v: p.v, w: ((o.w || 1) * (p.w || 1)) / tot });
    }
    const res = out.length ? out : list.filter((o) => !(typeof o.v === 'string' && o.v[0] === '@'));
    expandedLists.set(list, { n: list.length, res });
    return res;
  };
  B.pick = function (rng, list) {
    list = B.expand(list);
    if (!list || !list.length) return undefined;
    let total = 0;
    for (const o of list) total += o.w || 1;
    let r = rng() * total;
    for (const o of list) {
      r -= o.w || 1;
      if (r <= 0) return o.v;
    }
    return list[list.length - 1].v;
  };

  // ---- lookups -----------------------------------------------------------------------------

  B.type = (id) => D.get(TYPES, id) || D.list(TYPES)[0];
  B.design = (id) => (id ? D.get(DESIGNS, id) : null);
  B.biome = (id) => D.get(BIOMES, id) || D.get(BIOMES, D.world.meta.baseBiome) || D.list(BIOMES)[0];
  B.biomeAt = function (x, y) {
    const r = MB.areas.hit('biomeRegions', x, y);
    return r ? r.biome : D.world.meta.baseBiome;
  };
  B.biomeIdOf = function (b, lot) {
    if (b && b.overrides && b.overrides.biome) return b.overrides.biome;
    const zone = (lot.zone && D.get(Z.ZONES, lot.zone)) || lot.lane;
    if (zone && zone.biome) return zone.biome;
    const c = P.centroid(lot.polygon);
    return B.biomeAt(c[0], c[1]);
  };

  // the types whose top storey is low (an Edo town house's zushi-nikai, about 2.3 m under eaves
  // brought down with it): resolve sets r.lowUpper and the lower height. A type-id table, so no
  // type in a saved map changes.
  const LOW_UPPER = { 'rjo-machiya-house': 2.3, 'rjo-machiya-shop': 2.3 };
  B.LOW_UPPER = LOW_UPPER;
  let byLot = null;
  D.on('load', () => (byLot = null));
  // kept up to date in place: the derive loops add and remove buildings while they ask it
  D.on('op', (op) => {
    if (op.path !== BUILD || !byLot) return;
    if (op.t === 'add') byLot.set(op.obj.lot, op.obj);
    else if (op.t === 'rem') {
      if (byLot.get(op.obj.lot) === op.obj) byLot.delete(op.obj.lot);
    } else if (op.t !== 'upd' || 'lot' in op.after) byLot = null;
  });
  B.onLot = function (lotId) {
    if (!byLot) {
      byLot = new Map();
      for (const b of D.list(BUILD)) byLot.set(b.lot, b);
    }
    return byLot.get(lotId) || null;
  };

  // A lot a stair lane lays out along itself (features.js Pa.laneLots: lot.lane {path, use,
  // density, biome}) fills as a zone of that use would: this is the zone it stands for
  B.laneZone = (lot) => (lot && lot.lane ? Object.assign({ id: 'lane-' + lot.lane.path }, lot.lane) : null);
  // The building type a zoned lot fills with, picked by the zone's use and density.
  B.typeFor = function (lot, seed) {
    const zone = (lot.zone && D.get(Z.ZONES, lot.zone)) || B.laneZone(lot);
    const types = D.list(TYPES);
    if (!zone) return types[0].id;
    // A fill may name a biome ("colonial houses, but only in Northeast Colonial"). Where the lot's biome has
    // fills of its own for this use and density they are the whole choice; otherwise the general ones.
    const biome = B.biomeIdOf(null, lot);
    let cands = [];
    const own = [];
    for (const t of types) for (const f of t.fills || []) {
      if (f.use !== zone.use || f.density !== zone.density) continue;
      if (f.biome) {
        if (f.biome === biome) own.push({ v: t.id, w: f.w });
      } else cands.push({ v: t.id, w: f.w });
    }
    if (own.length) cands = own;
    const whole = cands.slice(); // (before the row and pair runs thin it: the waterfront check below falls back on it)
    // Row houses come in runs: a stretch of street (about three lots) is all rows or none, so
    // one is never built alone. The stretch, not the building's seed, decides.
    const isRow = (c) => !!(D.get(TYPES, c.v) || {}).rowHouse;
    const rows = cands.filter(isRow);
    if (rows.length && rows.length < cands.length) {
      const sum = (l) => l.reduce((a, c) => a + c.w, 0), c = P.centroid(lot.polygon);
      // (where houses come in pairs, B.pairIndex, a stretch is two whole pairs, never half of one)
      const pk = cands.some((c2) => { const t = D.get(TYPES, c2.v) || {}; return t.semi || t.garageUnder; }) ? B.pairIndex(lot) : -1;
      const stretch = pk >= 0 ? B.rng(zone.id + '|row|p' + (pk >> 1), 'stretch')() : (B.hash(zone.id + '|row|' + Math.floor(c[0] / 34) + '|' + Math.floor(c[1] / 34)) >>> 0) / 4294967296;
      cands = stretch < sum(rows) / sum(cands) ? rows : cands.filter((c2) => !isRow(c2));
    }
    // Houses built in pairs (type.semi, type.garageUnder) go up two at a time: the pair of lots
    // (B.pairIndex), not the building's seed, decides whether they are, and a lot with no partner
    // (the odd one at the end of a run) never is.
    const isPaired = (c) => { const t = D.get(TYPES, c.v) || {}; return !!(t.semi || t.garageUnder); };
    const paired = cands.filter(isPaired);
    if (paired.length) {
      const k = B.pairIndex(lot), sum = (l) => l.reduce((a, c) => a + c.w, 0);
      const rest = cands.filter((c2) => !isPaired(c2));
      if (k < 0) cands = rest.length ? rest : cands;
      else if (rest.length) cands = B.rng(zone.id + '|pair|' + k, 'pair')() < sum(paired) / sum(cands) ? paired : rest;
    }
    if (!cands.length) for (const t of types) for (const f of t.fills || []) if (f.use === zone.use && !f.biome) cands.push({ v: t.id, w: f.w });
    // a double lot (zones.js) is for the types made for one (bigLot), and only it is
    if (cands.some((c) => !!(D.get(TYPES, c.v) || {}).bigLot)) {
      const want = cands.filter((c) => !!(D.get(TYPES, c.v) || {}).bigLot === !!lot.big);
      if (want.length) cands = want;
    } else if (lot.big) {
      // (nor does a run of row houses take it, when the zone has a type made for one)
      const want = whole.filter((c) => !!(D.get(TYPES, c.v) || {}).bigLot);
      if (want.length) cands = want;
    }
    // a type that needs a bigger lot than this one (a drive-through on a main-street plot) sits out
    if (lot.front && lot.front.length === 2) {
      const fw = G.dist(lot.front[0][0], lot.front[0][1], lot.front[1][0], lot.front[1][1]), fd = fw > 0 ? Math.abs(P.area(lot.polygon)) / fw : 0;
      const fits = cands.filter((c) => {
        const m = (D.get(TYPES, c.v) || {}).minLot || MB.fuelPlan.min(c.v);
        return !m || (fw >= m[0] * 0.92 && fd >= m[1] * 0.92);
      });
      if (fits.length) cands = fits;
    }
    // Farmland (the northeast packs' low industry, zones.js Z.farmland): a lot near water is a
    // boatyard or fishery (type.coast); inland a farm (type.inland: an orchard, a pumpkin patch, a
    // Christmas tree farm...) on the big lots the zone lays out for them (lot.land 'farm'), or on a
    // run too short for a farm a roadside place (type.roadside: a country store, a delivery depot,
    // the last gas before the long road: lot.land 'stop').
    if (cands.some((c) => { const t = D.get(TYPES, c.v) || {}; return t.coast || t.inland || t.roadside || t.spread; })) {
      const farmish = cands.some((c) => { const t = D.get(TYPES, c.v) || {}; return t.coast || t.inland; });
      const land = lot.land || (farmish && zone.density === 'low' ? (B.nearWater(lot) ? 'coast' : 'farm') : null);
      const keep = cands.filter((c) => B.fitsLand(D.get(TYPES, c.v) || {}, land));
      if (keep.length) cands = keep;
    }
    // a type built out over the water (type.waterfront: a fish pier) only where the lot runs down to it
    if (cands.some((c) => !!(D.get(TYPES, c.v) || {}).waterfront)) {
      const wet = !!B.waterBehind(lot), dry = (c) => wet || !(D.get(TYPES, c.v) || {}).waterfront, keep = cands.filter(dry);
      // (where the run left only waterfront types on a dry lot, the zone's other types stand there)
      const back = keep.length ? keep : whole.filter(dry);
      if (back.length) cands = back;
    }
    // a container yard (type.port) only near water
    if (cands.some((c) => (D.get(TYPES, c.v) || {}).port) && !B.nearWater(lot)) { const l = cands.filter((c) => !(D.get(TYPES, c.v) || {}).port), back = l.length ? l : whole.filter((c) => !(D.get(TYPES, c.v) || {}).port); if (back.length) cands = back; }
    // an onsen town's inns face the river (RIVERSIDE, a type-id set: no migration): where the lot
    // backs on to the water, mostly they take it
    if (cands.some((c) => RIVERSIDE.has(c.v)) && B.waterBehind(lot) && B.rng(seed, 'riverside')() < 0.85) cands = cands.filter((c) => RIVERSIDE.has(c.v));
    return cands.length ? B.pick(B.rng(seed, 'type'), cands) : types[0].id;
  };
  const RIVERSIDE = new Set(['rjh-wooden-ryokan', 'rjh-minshuku', 'rjh-slab-ryokan', 'rjh-resort-hotel', 'rjh-resort-mansion']);

  // ---- the farmstead ----------------------------------------------------------------------------

  // A farm on a farm-sized lot (zones.js: lot.land 'farm') has more than its stand by the road: the
  // farmhouse, a big barn behind it and often a silo, to one side of the stand (r.farmstead.side:
  // +1 toward the lot's far end along the street, -1 toward its start; furniture.js keeps the
  // farm lane and fields on the other side and clear of them). They are generated sections
  // (r.sections), each with its own walls, roof and windows, standing on their own ground:
  //   farmhouse: two storeys, clapboard, painted white or yellow, a gable roof and a chimney
  //   barn: red or weathered board, gambrel or gable, its big doors in the end facing the road
  //   silo: a round concrete or brick tower with a domed (hipped) cap
  // A hay barn or Christmas tree farm is already a barn by the road: it gets the farmhouse and silo only.
  const HOUSE_PAINT = ['#f2efe6', '#f2efe6', '#ece3c8', '#e6dcb2', '#dfe3e2', '#d9c98f'];
  const BARN_PAINT = ['#8a2f26', '#8a2f26', '#7a2a22', '#a0392c', '#8a8378', '#6f6a60'];
  // A concrete grain elevator (type.elevator: the farm town's co-op by the tracks): the type's
  // block becomes the low drive-through base, 6 m, where the trucks tip their loads; a row of round
  // concrete bins stands along it on the ground, as tall as the type's floor height, and a gabled
  // headhouse rides the bins' tops over the middle one. (view3d elevatorLetters paints the town's
  // name down one end bin and CO-OP down the other.) r.elevator: the bins' centres and radius.
  // (r.industry, js/industry-plan.js: its low floor is the whole plan; the bins stand over the room they fill, two rows of
  // them where it is deep, and come up through the roof)
  function grainElevator(r, lot, fp, type, seed) {
    const f = B.frontFrame(lot);
    if (!f) return;
    const over = r.industry && r.industry.floors[0].rooms.find((a) => a.step === 'bins'); if (r.industry && !over) return;
    const e = over ? { u0: over.rect[0], v0: over.rect[1], u1: over.rect[2], v1: over.rect[3] } : f.ext(fp.polygon), W = e.u1 - e.u0, D = e.v1 - e.v0, H = over ? (+type.floorHeight || 22) + (Math.abs(seed) % 5) * (+type.floorHeight < 20 ? 0.3 : 1) /* (a rice silo with its headhouse stays under the farm villages' 26 m) */ : +r.height > 0 ? +r.height : (+r.floors || 1) * (+r.floorHeight || +type.floorHeight || 22);
    const gap = 0.25, rows = over ? Math.max(1, Math.round(D / 9.5)) : 1, R = over ? Math.min(5, D / rows / 2 - 0.13, W / Math.max(1, Math.round(W / 9.5)) / 2 - 0.13) : Math.min(5, D / 2 - 0.3), n = Math.floor((W + gap + (over ? 0.02 : 0)) / (2 * R + gap));
    if (R < 2.5 || n * rows < 2) return;
    const ccwRing = (ring) => (P.area(ring) < 0 ? ring.slice().reverse() : ring);
    const vc = (e.v0 + e.v1) / 2, u0 = (e.u0 + e.u1) / 2 - ((n - 1) * (2 * R + gap)) / 2, bins = [], secs = [], concrete = '#cdc8bb';
    const spots = []; for (let j = rows - 1; j >= 0; j--) for (let i = 0; i < n; i++) spots.push([u0 + i * (2 * R + gap), vc + (j - (rows - 1) / 2) * (2 * R + gap)]); if (rows > 1) spots.unshift(spots.splice(n * (rows - 1), 1)[0]); // (the two at the front's ends first and last: they carry the name)
    for (const [i, [cu, vc]] of spots.entries()) {
      const ring = [];
      for (let k = 0; k < 16; k++) ring.push(f.world(cu + Math.cos((k / 16) * 2 * Math.PI) * R, vc + Math.sin((k / 16) * 2 * Math.PI) * R));
      const poly = ccwRing(P.round(ring));
      bins.push({ c: f.world(cu, vc), r: R });
      secs.push({ id: 'elev-bin-' + i, name: 'Bin', footprint: poly, z: 0, floors: 1, floorHeight: H, height: Math.round(H * 10) / 10, roof: 'flat', ridge: null, roofSpan: 0, roofParts: null, look: 'block', wallMaterial: 'concrete', wallColor: concrete, windowStyle: 'small-punched', facades: poly.map(() => ({ windows: 0, spacing: 4, door: null })), features: [] });
    }
    // the headhouse: over the middle bin (or between the middle two), lapping the bins either side
    const hu = (e.u0 + e.u1) / 2, hw = Math.min(W / 2 - 1, R * 1.6), hd = rows > 1 ? Math.min(D / 2 - 1.5, R * 1.1) : R * 0.85;
    const hp = ccwRing(P.round([f.world(hu - hw, vc - hd), f.world(hu + hw, vc - hd), f.world(hu + hw, vc + hd), f.world(hu - hw, vc + hd)]));
    const head = { id: 'elev-head', name: 'Headhouse', footprint: hp, z: Math.round(H * 100) / 100, floors: 2, floorHeight: 3.4, ridge: null, roofSpan: 0, roofParts: null, look: 'block', wallMaterial: 'corrugated-metal', wallColor: '#b9bcbe', roofColor: '#8b8e94', windowStyle: 'small-punched', facades: hp.map(() => ({ windows: 1, spacing: 5, door: null })), features: [] };
    head.height = Math.round(head.floors * head.floorHeight * 10) / 10;
    const pf = B.framed(hp, 0), pl = B.roofPlan(pf);
    head.roof = pl && pl.kind !== 'tent' && pl.kind !== 'skin' ? 'gable' : 'flat';
    if (!B.flatRoof(head.roof)) roofOn(head, pl, hp, head.roof, pf);
    secs.push(head);
    r.floors = 1; r.floorHeight = 6; r.height = 6;
    r.sections = (r.sections || []).concat(secs);
    r.elevator = { bins, top: H }; if (over) r.elevator.at = spots.map((q) => q.map((v) => Math.round(v * 100) / 100));
  }
  // A headman's gatehouse (type.gatehouse, rural Japan: the nagaya-mon): a long low wing across the
  // front of the compound, plaster and dark posts under a tile roof, the gateway through its middle
  // (a big opening, two leaves stood open), in line with the house's front; the house's own walk runs
  // through it. A section of its own (r.gatehouse: its frame extent for garden.js).
  function gatehouse(r, lot, fp, type, seed) {
    r.gatehouse = null;
    const f = B.frontFrame(lot);
    if (!f) return;
    const le = f.ext(lot.polygon), be = f.ext(fp.polygon), rng = B.rng(seed, 'gatehouse');
    if (rng() >= type.gatehouse || be.v0 < 9) return;
    const ccwRing = (ring) => (P.area(ring) < 0 ? ring.slice().reverse() : ring);
    const cu = (be.u0 + be.u1) / 2, w = Math.min(be.u1 - be.u0 + 2, le.u1 - le.u0 - 6), d = 4.2, v0 = Math.max(1.6, be.v0 - 6.5 - d);
    if (w < 10) return;
    const poly = ccwRing(P.round([f.world(cu - w / 2, v0), f.world(cu + w / 2, v0), f.world(cu + w / 2, v0 + d), f.world(cu - w / 2, v0 + d)]));
    const inner = P.offset([{ polygon: lot.polygon }], -1);
    if (!poly.every((p) => inner.some((sh) => P.inShape(sh, p[0], p[1])))) return;
    const fd = r.frontDir || [-f.v[0], -f.v[1]];
    const facades = poly.map((p, i) => {
      const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len, dot = nx * fd[0] + ny * fd[1];
      // the gateway through the middle, front and back; small barred windows either side out front
      if (Math.abs(dot) > 0.9) return { windows: dot > 0 ? 2 : 0, spacing: 4, door: null, openings: [{ kind: 'door', door: 'garage', x: len / 2, z: 1.4, w: 2.8, h: 2.8 }] };
      return { windows: 0, spacing: 4, door: null };
    });
    const sec = { id: 'gatehouse', name: 'Gatehouse', footprint: poly, z: 0, floors: 1, floorHeight: 3.2, ridge: null, roofSpan: 0, roofParts: null, detached: true, look: 'block', wallMaterial: 'jp-plaster-timber', wallColor: r.wallColor || '#ece6d8', trimColor: '#3a2e24', roofColor: B.pick(rng, ['#4a4e52', '#3a3e42', '#5a5e62'].map((v) => ({ v, w: 1 }))), roofMaterial: 'kawara', windowStyle: 'jp-lattice', facades, features: [] };
    sec.height = 3.2;
    const pf = B.framed(poly, 0), pl = B.roofPlan(pf);
    sec.roof = pl && pl.kind !== 'tent' && pl.kind !== 'skin' ? 'gable' : 'flat';
    if (!B.flatRoof(sec.roof)) roofOn(sec, pl, poly, sec.roof, pf);
    r.sections = (r.sections || []).concat([sec]);
    r.gatehouse = { poly };
  }
  // A village shrine's torii (type.torii, rural Japan's jp-shrine-small): a section with the torii
  // structure (view3d toriiGeo) out in front of the hall on the line from the road to its front,
  // vermilion or bare timber. r.torii = {poly} for garden.js.
  function shrineTorii(r, lot, fp, type, seed) {
    r.torii = null;
    const f = B.frontFrame(lot);
    if (!f) return;
    const be = f.ext(fp.polygon), rng = B.rng(seed, 'torii');
    if (be.v0 < 7) return;
    const ccwRing = (ring) => (P.area(ring) < 0 ? ring.slice().reverse() : ring);
    const cu = (be.u0 + be.u1) / 2, w = 3.6 + rng() * 1.2, v = Math.max(2.4, be.v0 * 0.4);
    const poly = ccwRing(P.round([f.world(cu - w / 2, v - 0.3), f.world(cu + w / 2, v - 0.3), f.world(cu + w / 2, v + 0.3), f.world(cu - w / 2, v + 0.3)]));
    const red = rng() < 0.7, H = 3.6 + rng() * 1.0;
    r.sections = (r.sections || []).concat([{ id: 'torii', name: 'Torii', footprint: poly, z: 0, floors: 1, floorHeight: H, height: Math.round(H * 10) / 10, roof: 'flat', ridge: null, roofSpan: 0, roofParts: null, detached: true, structure: 'torii', look: 'block', wallMaterial: 'plain', wallColor: red ? '#c8402a' : '#8a6a48', roofColor: red ? '#2a2a2a' : '#6a5038', windowStyle: 'small-punched', facades: poly.map(() => ({ windows: 0, spacing: 4, door: null })), features: [] }]);
    r.torii = { poly };
    // a pair of stone lanterns either side of the approach, between the torii and the hall, where
    // there is room (rural Japan phase 8)
    const vl = (v + 0.6 + be.v0 - 0.6) / 2;
    if (be.v0 - v >= 3.2) {
      const lh = 1.8 + rng() * 0.5, lanterns = [];
      for (const sd of [-1, 1]) {
        const lu = cu + sd * (w / 2 - 0.2), lp = ccwRing(P.round([f.world(lu - 0.35, vl - 0.35), f.world(lu + 0.35, vl - 0.35), f.world(lu + 0.35, vl + 0.35), f.world(lu - 0.35, vl + 0.35)]));
        lanterns.push({ id: 'lantern-' + (sd < 0 ? 'l' : 'r'), name: 'Stone lantern', footprint: lp, z: 0, floors: 1, floorHeight: lh, height: Math.round(lh * 10) / 10, roof: 'flat', ridge: null, roofSpan: 0, roofParts: null, detached: true, structure: 'stone-lantern', look: 'block', wallMaterial: 'stone', wallColor: '#9a968c', windowStyle: 'small-punched', facades: lp.map(() => ({ windows: 0, spacing: 4, door: null })), features: [] });
      }
      r.sections = r.sections.concat(lanterns);
    }
  }
  function farmstead(r, lot, fp, type, seed) {
    r.farmstead = null;
    if (!lot || lot.land !== 'farm') return;
    const f = B.frontFrame(lot);
    if (!f) return;
    const le = f.ext(lot.polygon), be = f.ext(fp.polygon), rng = B.rng(seed, 'farmstead');
    const inner = P.offset([{ polygon: lot.polygon }], -4);
    const fits = (ring) => ring.every((p) => inner.some((sh) => P.inShape(sh, p[0], p[1])));
    // the side with more room
    const side = le.u1 - be.u1 >= be.u0 - le.u0 ? 1 : -1;
    const room = side > 0 ? le.u1 - be.u1 : be.u0 - le.u0, pl = r.farm || null, at1 = (k) => pl && MB.farmPlan.of1(pl, k); // (pl: laid out as areas, js/farm-plan.js)
    if (room < 34 && !pl) return;
    const ccwRing = (ring) => (P.area(ring) < 0 ? ring.slice().reverse() : ring);
    const rect = (u0, u1, v0, v1) => ccwRing(P.round([f.world(u0, v0), f.world(u1, v0), f.world(u1, v1), f.world(u0, v1)]));
    const ch = B.character(type), hasBarn = pl ? !!at1('barn') : ch !== 'haybarn' && ch !== 'treefarm' && ch !== 'canefield';
    const near = side > 0 ? be.u1 : be.u0, at = (d) => near + side * d; // d metres out from the stand's side
    const secs = [];
    const add = (id, name, poly, o) => {
      if (!pl && !fits(poly)) return null;
      const pf = B.framed(poly, 0), rp = B.roofPlan(pf);
      let roof = o.roof;
      if (!rp) roof = 'flat';
      else if (rp.kind === 'tent' || rp.kind === 'skin') roof = 'hip';
      const sec = Object.assign({ id, name, footprint: poly, z: 0, floors: 1, floorHeight: 3, ridge: null, roofSpan: 0, roofParts: null, detached: true }, o, { roof });
      sec.height = Math.round(sec.floors * sec.floorHeight * 10) / 10;
      if (!B.flatRoof(roof)) roofOn(sec, rp, poly, roof, pf);
      secs.push(sec);
      return sec;
    };
    // the farmhouse: well out from the stand, a short way back from the road, its front to the road
    let hw = 10 + rng() * 3, hd = 7.5 + rng() * 2, hu = at(14 + rng() * 6), hv0 = le.v0 + 9 + rng() * 4;
    let hu0 = side > 0 ? hu : hu - hw, hu1 = hu0 + hw;
    if (pl) { const h = at1('house').rect; hu0 = h[0]; hu1 = h[2]; hv0 = h[1]; hw = hu1 - hu0; hd = h[3] - h[1]; }
    // (a Western ranch: everything in logs under standing-seam metal; a dude ranch's house is its
    // lodge, bigger, with the guests' cabins in a row beside it)
    const west = B.RANCHES.includes(ch), dude = ch === 'duderanch';
    // (a Japanese paddy farm, rural Japan: the farmhouse a minka in plaster and dark posts under a
    // tall tile irimoya, the barn a corrugated-metal rice-drying and machine shed, no silo)
    const jp = ch === 'paddy' || /^rj-/.test(r.biome || '') || (!!pl && !!MB.farmRules.FARMS[pl.farm].jp), oki = !!pl && /^oki-/.test(r.biome || '');
    const LOGS = ['#7a5a3c', '#8f6a45', '#6e4f3a', '#5f4630'], TIN = ['#3f5a48', '#7a4a38', '#3a3d42', '#5a5148', '#8a8f93'];
    const house = add('farmhouse', dude ? 'Lodge' : west ? 'Ranch house' : 'Farmhouse', dude && !pl ? rect(hu0 - 3, hu1 + 3, hv0, hv0 + hd + 3) : rect(hu0, hu1, hv0, hv0 + hd), oki ? {
      // (a Ryukyu farm: one low floor under red tile)
      floors: 1, floorHeight: 3.2, roof: 'hip', look: 'house', wallMaterial: rng() < 0.5 ? 'jp-cedar-board' : 'stucco', wallColor: B.pick(rng, ['#8a7258', '#e6e0d2', '#d8d0bc'].map((v) => ({ v, w: 1 }))), roofColor: '#b0563a', roofMaterial: 'ryukyu-tile', trimColor: '#4a3a2c', windowStyle: 'sliding-sash', features: [],
    } : jp ? {
      floors: rng() < 0.6 ? 1 : 2, floorHeight: 3.1, roof: 'irimoya', look: 'house', wallMaterial: rng() < 0.6 ? 'jp-plaster-timber' : 'jp-cedar-board', wallColor: B.pick(rng, ['#ece6d8', '#e4dccb', '#d8d2c4'].map((v) => ({ v, w: 1 }))),
      roofColor: B.pick(rng, ['#4a4e52', '#3a3e42', '#5a5e62', '#2f3a4a'].map((v) => ({ v, w: 1 }))), roofMaterial: 'kawara', trimColor: '#3a2e24', windowStyle: rng() < 0.5 ? 'jp-shoji' : 'sliding-sash', features: [],
    } : west ? {
      floors: dude ? 2 : 1 + (rng() < 0.5 ? 1 : 0), floorHeight: 3, roof: dude ? 'cross-gable' : 'gable', look: 'house', wallMaterial: 'log', wallColor: B.pick(rng, LOGS.map((v) => ({ v, w: 1 }))),
      roofColor: B.pick(rng, TIN.map((v) => ({ v, w: 1 }))), roofMaterial: 'standing-seam-metal', trimColor: '#4a3a2c', windowStyle: 'double-hung-1over1', features: ['chimney'],
    } : {
      floors: 2, floorHeight: 2.9, roof: 'gable', look: 'house', wallMaterial: 'clapboard', wallColor: B.pick(rng, HOUSE_PAINT.map((v) => ({ v, w: 1 }))),
      roofColor: B.pick(rng, ['#3a3d42', '#2f3134', '#4a4d52', '#5a4a3a'].map((v) => ({ v, w: 1 }))), trimColor: '#f7f5ef', windowStyle: 'double-hung-6over6', features: ['chimney'],
    });
    // the barn: behind the house across a barnyard, long side down the lot, doors facing the road
    let barn = null;
    if (hasBarn && house) {
      const bw = jp ? 10 + rng() * 3 : 13 + rng() * 4, bd = jp ? 12 + rng() * 4 : 20 + rng() * 10, bv0 = hv0 + hd + 14 + rng() * 6, bc = (hu0 + hu1) / 2 + side * (2 + rng() * 4);
      // (laid out: where the plan has it, a ranch's with room for its lean-to; its doors on the barnyard)
      const br = pl && at1('barn').rect.slice(), bf = pl && at1('barn').face, lean = pl && west ? (Math.abs(bf[0]) > 0.5 ? [br[0], br[2], br[3] - 3.6, br[3]] : [br[2] - 3.6, br[2], br[1], br[3]]) : null;
      if (lean) { if (Math.abs(bf[0]) > 0.5) br[3] -= 3.6; else br[2] -= 3.6; }
      const poly = pl ? rect(br[0], br[2], br[1], br[3]) : rect(bc - bw / 2, bc + bw / 2, bv0, bv0 + bd);
      // its doors: a big sliding door in the middle of the end that faces the road, a smaller one at the back
      const fd = pl ? [f.u[0] * bf[0] + f.v[0] * bf[1], f.u[1] * bf[0] + f.v[1] * bf[1]] : r.frontDir || [-f.v[0], -f.v[1]];
      const facades = poly.map((p, i) => {
        const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len, dot = nx * fd[0] + ny * fd[1];
        if (Math.abs(dot) > 0.9) return { windows: 0, spacing: 4, door: null, openings: [{ kind: 'door', door: 'garage', x: len / 2, z: dot > 0 ? 2 : 1.6, w: dot > 0 ? 4.2 : 3.2, h: dot > 0 ? 4 : 3.2 }] };
        return { windows: Math.max(1, Math.floor(len / 5)), spacing: 5, door: null };
      });
      barn = add('barn', jp ? 'Rice-drying shed' : 'Barn', poly, jp ? {
        floors: 1, floorHeight: 5 + rng() * 1, roof: 'gable', look: 'block', wallMaterial: 'corrugated-metal', wallColor: B.pick(rng, ['#9aa0a4', '#7a8a8e', '#a8a296', '#6a7a6e'].map((v) => ({ v, w: 1 }))),
        roofColor: B.pick(rng, ['#8a8f93', '#6a5a4a', '#3f5a48', '#7a3a30'].map((v) => ({ v, w: 1 }))), roofMaterial: 'standing-seam-metal', trimColor: '#5a5e62', windowStyle: 'small-punched', facades, features: [],
      } : west ? {
        floors: 1, floorHeight: 6 + rng() * 1, roof: 'gable', look: 'block', wallMaterial: rng() < 0.6 ? 'log' : 'board-and-batten', wallColor: B.pick(rng, ['#7a5a3c', '#6e5a48', '#8a7a66', '#5f4630'].map((v) => ({ v, w: 1 }))),
        roofColor: B.pick(rng, ['#6f7477', '#8a8f93', '#7a4a38', '#5a5148'].map((v) => ({ v, w: 1 }))), roofMaterial: rng() < 0.7 ? 'standing-seam-metal' : 'wood-shake', trimColor: '#4a3a2c', windowStyle: 'small-punched', facades, features: [],
      } : {
        floors: 1, floorHeight: 6.2 + rng() * 1.2, roof: rng() < 0.6 ? 'gambrel' : 'gable', look: 'block', wallMaterial: 'board-and-batten', wallColor: B.pick(rng, BARN_PAINT.map((v) => ({ v, w: 1 }))),
        roofColor: B.pick(rng, ['#4a4d52', '#6f7477', '#3a3d42', '#7a3a30'].map((v) => ({ v, w: 1 }))), trimColor: '#f2efe6', windowStyle: 'small-punched', facades, features: [],
      });
      // a Western barn's lean-to sheds: a low wide roof down each long side (Mormon Row's barns)
      if (barn && west) {
        const lw = 4.5 + rng() * 1.5, lv0 = bv0 + 1, lv1 = bv0 + bd - 1;
        for (const [u0, u1, nm, v0 = lv0, v1 = lv1] of pl ? [[lean[0], lean[1], 'lean-to-a', lean[2], lean[3]]] : [[bc - bw / 2 - lw, bc - bw / 2, 'lean-to-a'], [bc + bw / 2, bc + bw / 2 + lw, 'lean-to-b']]) {
          const lp = rect(u0, u1, v0, v1);
          add(nm, 'Lean-to shed', lp, {
            floors: 1, floorHeight: 3.2, roof: 'shed', look: 'block', wallMaterial: 'board-and-batten', wallColor: barn.wallColor, roofColor: barn.roofColor, roofMaterial: barn.roofMaterial,
            trimColor: '#4a3a2c', windowStyle: 'small-punched', facades: lp.map(() => ({ windows: 0, spacing: 4, door: null })), features: [],
          });
        }
      }
    }
    // a dude ranch's guest cabins: small log cabins in a row out from the lodge, along the lane
    if (dude && house) {
      // (where the row runs out of room, the rest go back down the lot in a column from its start)
      const n = pl ? MB.farmPlan.all(pl, 'cabin').length : 5 + Math.floor(rng() * 4), cw = 5.5, cd = 6.5, gap = 6, cv = hv0 + 2, slots = [];
      if (pl) for (const a of MB.farmPlan.all(pl, 'cabin')) slots.push([a.rect[0], a.rect[1]]);
      else for (let i = 0; i < 12; i++) slots.push([side > 0 ? hu1 + 8 + i * (cw + gap) : hu0 - 8 - (i + 1) * cw - i * gap, cv]);
      if (!pl) for (let k = 1; k < 10; k++) slots.push([side > 0 ? hu1 + 8 : hu0 - 8 - cw, cv + k * (cd + gap)]);
      for (let i = 0, j = 0; i < n && j < slots.length; j++) {
        const [cu0, cv0] = slots[j], cp = rect(cu0, cu0 + cw, cv0, cv0 + cd);
        const clash = secs.some((sc) => { const e = f.ext(sc.footprint); return cu0 < e.u1 + 2 && cu0 + cw > e.u0 - 2 && cv0 < e.v1 + 2 && cv0 + cd > e.v0 - 2; });
        if (clash || (!pl && !fits(cp))) continue;
        add('cabin-' + i++, 'Guest cabin', cp, {
          floors: 1, floorHeight: 2.8, roof: 'gable', look: 'house', wallMaterial: 'log', wallColor: B.pick(rng, LOGS.map((v) => ({ v, w: 1 }))),
          roofColor: house.roofColor, roofMaterial: 'standing-seam-metal', trimColor: '#4a3a2c', windowStyle: 'double-hung-1over1', features: rng() < 0.5 ? ['chimney'] : [],
        });
      }
    }
    // a silo beside the barn, or beside the barn by the road
    const sb = barn ? f.ext(barn.footprint) : hasBarn ? null : be;
    if (pl ? at1('silo') : sb && !west && !jp && rng() < (hasBarn ? 0.6 : 0.4)) {
      const sr = pl && at1('silo').rect, rad = pl ? 2.9 : 2.6 + rng() * 0.8, cu = pl ? (sr[0] + sr[2]) / 2 : side > 0 ? sb.u1 + rad + 0.4 : sb.u0 - rad - 0.4, cv = pl ? (sr[1] + sr[3]) / 2 : sb.v0 + 4 + rng() * 4, ring = [];
      for (let i = 0; i < 14; i++) ring.push(f.world(cu + Math.cos((i / 14) * 2 * Math.PI) * rad, cv + Math.sin((i / 14) * 2 * Math.PI) * rad));
      const poly = ccwRing(P.round(ring));
      add('silo', 'Silo', poly, {
        floors: 1, floorHeight: 12 + rng() * 6, roof: 'hip', look: 'block', wallMaterial: rng() < 0.6 ? 'concrete' : 'brick', wallColor: B.pick(rng, ['#b9b4a8', '#c9c4b8', '#8a4a3a'].map((v) => ({ v, w: 1 }))),
        roofColor: B.pick(rng, ['#8b8e94', '#a8aaae', '#4a6a5a', '#7a3a30'].map((v) => ({ v, w: 1 }))), windowStyle: 'small-punched', facades: poly.map(() => ({ windows: 0, spacing: 4, door: null })), features: [],
      });
    }
    if (pl) MB.farmPlan.sheds(pl, { add, rect, rng, f, jp, west, barn, tile: jp && !oki, any: (l) => l[Math.floor(rng() * l.length)] });
    if (!secs.length) return;
    r.sections = (r.sections || []).concat(secs);
    // what furniture.js keeps clear: the farmstead's ground in the lot's frame, and the side it is on
    const ext = secs.map((sc) => f.ext(sc.footprint));
    r.farmstead = { side, u0: Math.min(...ext.map((e) => e.u0)), u1: Math.max(...ext.map((e) => e.u1)), v0: Math.min(...ext.map((e) => e.v0)), v1: Math.max(...ext.map((e) => e.v1)), house: house ? f.ext(house.footprint) : null, barn: barn ? f.ext(barn.footprint) : null };
  }
  // ---- the shopping centre ----------------------------------------------------------------------

  // A strip plaza or an enclosed mall on the lot zones.js lays out for it (lot.land 'plaza' |
  // 'mall'). The type's own building is the row of shops (a plaza: storefronts with their name
  // boards, r.shops) or the mall itself (two floors, blank walls, glass entrances). Round it, as
  // generated sections (r.sections) standing on their own ground:
  //   anchor: a plaza's grocery store at one end of its shops, a little forward of them; a mall's
  //     department stores at both ends and often one behind the middle. Tall, blank walled, a
  //     glass entrance under a raised portal in the store's colour.
  //   pad: one or more small buildings out by the road (a burger place, a bank, a coffee drive-through),
  //     each with a band of its own colour round the top.
  // r.center = {kind, anchors: [ext], pads: [ext], main: ext} (the lot's frame) for furniture.js.
  B.CENTER = { plazaAnchor: 56, mallAnchor: 70 };
  const ANCHOR_PAINT = ['#d9d2c3', '#c9bfae', '#b9b2a6', '#e4ded2', '#a8a296', '#cfc6b4'];
  const STORE_COLORS = ['#c8302a', '#2f6db3', '#2f8a4a', '#24407a', '#b8233f', '#e06a1f', '#6a3a8a', '#1f8a8a', '#3a3d42'];
  const PAD_KINDS = [{ id: 'burger', w: [12, 15], d: [18, 22], k: ['#c8302a', '#e3a91c'] }, { id: 'bank', w: [12, 15], d: [14, 17], k: ['#24407a', '#2f4a3a'] }, { id: 'coffee', w: [9, 11], d: [11, 13], k: ['#2f8a4a', '#6a3a2a', '#e06a1f'] }, { id: 'tires', w: [16, 20], d: [14, 17], k: ['#3a3d42', '#c8302a'] }];
  function retailCenter(r, lot, fp, type, seed) {
    r.center = null;
    if (!lot || (lot.land !== 'plaza' && lot.land !== 'mall')) return;
    const kind = lot.land, f = B.frontFrame(lot);
    if (!f) return;
    const le = f.ext(lot.polygon), be = f.ext(fp.polygon), rng = B.rng(seed, 'center');
    const inner = P.offset([{ polygon: lot.polygon }], -2);
    const fits = (ring) => ring.every((p) => inner.some((sh) => P.inShape(sh, p[0], p[1])));
    const ccwRing = (ring) => (P.area(ring) < 0 ? ring.slice().reverse() : ring);
    const rect = (u0, u1, v0, v1) => ccwRing(P.round([f.world(u0, v0), f.world(u1, v0), f.world(u1, v1), f.world(u0, v1)]));
    const fd = r.frontDir || [-f.v[0], -f.v[1]];
    const pick = (l) => l[Math.floor(rng() * l.length)];
    const secs = [], anchors = [], pads = [], taken = [be];
    const clear = (e, m) => taken.every((t) => e.u1 + m <= t.u0 || e.u0 - m >= t.u1 || e.v1 + m <= t.v0 || e.v0 - m >= t.v1);
    // each wall's rule: the side facing the road gets the given openings, the others none (or a back door)
    const walls = (poly, front, back) => poly.map((p, i) => {
      const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len, dot = nx * fd[0] + ny * fd[1];
      if (dot > 0.9) return { windows: 0, spacing: 4, door: null, openings: front(len) };
      if (dot < -0.9 && back) return { windows: 0, spacing: 4, door: null, openings: back(len) };
      return { windows: 0, spacing: 4, door: null };
    });
    const add = (id, name, poly, o) => {
      if (!fits(poly)) return null;
      const sec = Object.assign({ id, name, footprint: poly, z: 0, floors: 1, floorHeight: 3, ridge: null, roofSpan: 0, roofParts: null, detached: true, roof: 'flat', look: 'block', features: [] }, o);
      sec.height = Math.round(sec.floors * sec.floorHeight * 10) / 10;
      secs.push(sec);
      return sec;
    };
    // a store's entrance: a raised portal in its colour standing out from the front, glass doors under a glass transom
    const portal = (id, cu, v0, w, h, color, wallColor) => add(id, 'Entrance', rect(cu - w / 2, cu + w / 2, v0 - 2.4, v0 + 0.3), {
      floorHeight: h, wallColor: color, wallMaterial: 'stucco', roofColor: '#5a5d60', trimColor: wallColor,
      facades: walls(rect(cu - w / 2, cu + w / 2, v0 - 2.4, v0 + 0.3), (len) => [{ kind: 'door', door: 'double-glass', x: len / 2 - 1.1, z: 1.15, w: 1.9, h: 2.3 }, { kind: 'door', door: 'double-glass', x: len / 2 + 1.1, z: 1.15, w: 1.9, h: 2.3 }, { kind: 'window', x: len / 2, z: 3.4, w: len - 2.4, h: 1.6 }]),
    });
    const anchor = (id, u0, u1, v0, v1, floors, fh) => {
      const poly = rect(u0, u1, v0, v1), e = { u0, u1, v0, v1 };
      if (!taken.every((t) => t === be || e.u1 + 0.5 <= t.u0 || e.u0 - 0.5 >= t.u1 || e.v1 + 0.5 <= t.v0 || e.v0 - 0.5 >= t.v1)) return null; // (it may stand against the shops, not another store)
      const wallColor = pick(ANCHOR_PAINT), color = pick(STORE_COLORS);
      const sec = add(id, kind === 'plaza' ? 'Grocery store' : 'Department store', poly, {
        floors, floorHeight: fh, wallColor, wallMaterial: rng() < 0.5 ? 'stucco' : 'brick-veneer', roofColor: '#6a6d70', trimColor: '#e8e4da', windowStyle: 'storefront',
        facades: walls(poly, (len) => kind === 'plaza' ? [{ kind: 'window', x: len * 0.3, z: 1.6, w: Math.min(14, len * 0.3), h: 2.6 }, { kind: 'window', x: len * 0.7, z: 1.6, w: Math.min(14, len * 0.3), h: 2.6 }] : [], (len) => [{ kind: 'door', door: 'rollup', x: len * 0.3, z: 1.8, w: 3.6, h: 3.6 }, { kind: 'door', door: 'rollup', x: len * 0.3 + 4.5, z: 1.8, w: 3.6, h: 3.6 }, { kind: 'door', door: 'metal', x: len * 0.75, z: 1.1, w: 1, h: 2.2 }]),
        features: ['ac-units'],
      });
      if (!sec) return null;
      taken.push(e);
      anchors.push(Object.assign({ color }, e));
      // its entrance, toward the shops (a plaza) or in the middle of its front (a mall)
      const cu = kind === 'plaza' ? (u0 + u1) / 2 + (u0 < be.u0 ? 1 : -1) * (u1 - u0) * 0.12 : (u0 + u1) / 2;
      portal(id + '-entrance', cu, v0, kind === 'plaza' ? 9 : 12, floors * fh + 2.2, color, wallColor);
      return sec;
    };
    if (kind === 'plaza') {
      // the grocery: at the end the footprint left room for, its front a few metres ahead of the shops
      const left = be.u0 - le.u0 > le.u1 - be.u1, room = left ? be.u0 - le.u0 - 7 : le.u1 - be.u1 - 7;
      const aw = Math.min(room, 44 + rng() * 14), v0 = be.v0 - 3, v1 = Math.min(le.v1 - 8, v0 + 46 + rng() * 14);
      if (aw >= 30 && v1 - v0 >= 30) anchor('anchor', left ? be.u0 - aw : be.u1, left ? be.u0 : be.u1 + aw, v0, v1, 1, 7.2 + rng() * 1.4);
    } else {
      // department stores at both ends, the mall's middle at the middle of them; one behind if there is room
      const md = (be.v0 + be.v1) / 2;
      for (const sd of [-1, 1]) {
        const room = sd < 0 ? be.u0 - le.u0 - 10 : le.u1 - be.u1 - 10, aw = Math.min(room, 56 + rng() * 16), ad = 62 + rng() * 18;
        if (aw < 36) continue;
        const v0 = Math.max(le.v0 + 30, md - ad / 2), v1 = Math.min(le.v1 - 14, v0 + ad);
        if (v1 - v0 >= 40) anchor('anchor' + (sd < 0 ? '-a' : '-b'), sd < 0 ? be.u0 - aw : be.u1, sd < 0 ? be.u0 : be.u1 + aw, v0, v1, 2, 6.2 + rng() * 0.8);
      }
      const bw = Math.min(be.u1 - be.u0 - 30, 50 + rng() * 15), cu = (be.u0 + be.u1) / 2 + (rng() - 0.5) * 30, bd = 55 + rng() * 15;
      if (bw >= 40 && le.v1 - 14 - be.v1 >= bd * 0.8) {
        const v1 = Math.min(le.v1 - 14, be.v1 + bd);
        const poly = rect(cu - bw / 2, cu + bw / 2, be.v1, v1), wallColor = pick(ANCHOR_PAINT), color = pick(STORE_COLORS);
        const sec = add('anchor-c', 'Department store', poly, {
          floors: 2, floorHeight: 6.2 + rng() * 0.8, wallColor, wallMaterial: 'stucco', roofColor: '#6a6d70', trimColor: '#e8e4da', windowStyle: 'storefront',
          facades: walls(poly, () => [], (len) => [{ kind: 'door', door: 'double-glass', x: len / 2, z: 1.15, w: 1.9, h: 2.3 }, { kind: 'window', x: len / 2, z: 3.6, w: 10, h: 2 }]), features: ['ac-units'],
        });
        if (sec) {
          taken.push({ u0: cu - bw / 2, u1: cu + bw / 2, v0: be.v1, v1 });
          anchors.push({ color, u0: cu - bw / 2, u1: cu + bw / 2, v0: be.v1, v1 });
          // its own entrance, out the back to the parking behind
          const ent = rect(cu - 6, cu + 6, v1 - 0.3, v1 + 2.4);
          add('anchor-c-entrance', 'Entrance', ent, { floorHeight: sec.height + 2.2, wallColor: color, wallMaterial: 'stucco', roofColor: '#5a5d60', facades: ent.map(() => ({ windows: 0, spacing: 4, door: null })) });
        }
      }
      // the mall itself: blank walls, glass doors at the ends of its front, service doors behind
      if (r.footprint && r.footprint.length > 2) r.facades = walls(r.footprint, (len) => len < 30 ? [] : [0.18, 0.82].flatMap((t) => [{ kind: 'door', door: 'double-glass', x: len * t, z: 1.15, w: 1.9, h: 2.3 }, { kind: 'window', x: len * t, z: 3.5, w: 5, h: 1.6 }]), (len) => [0.2, 0.5, 0.8].map((t) => ({ kind: 'door', door: 'metal', x: len * t, z: 1.1, w: 1, h: 2.2 })));
      // the mall's own entrance, in the middle of its front
      portal('entrance', (be.u0 + be.u1) / 2, be.v0, 16, (r.height || 11) + 3, pick(['#e8e4da', '#c9bfae', '#8a9aa3', '#b9b2a6']), r.wallColor);
    }
    // pads out by the road: a burger place, a bank, a coffee drive-through, a tyre shop
    const nPads = kind === 'plaza' ? 1 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * 3);
    const spots = kind === 'plaza' ? [0.14, 0.86, 0.5] : [0.1, 0.9, 0.32, 0.68, 0.5];
    for (let i = 0, made = 0; i < spots.length && made < nPads; i++) {
      const pk = PAD_KINDS[Math.floor(rng() * PAD_KINDS.length)];
      const w = pk.w[0] + rng() * (pk.w[1] - pk.w[0]), d = pk.d[0] + rng() * (pk.d[1] - pk.d[0]);
      const cu = le.u0 + (le.u1 - le.u0) * spots[i], v0 = le.v0 + 12 + rng() * 4, e = { u0: cu - w / 2, u1: cu + w / 2, v0, v1: v0 + d };
      // clear of the buildings, with room for the parking and the drive between
      if (!clear(e, 22)) continue;
      const poly = rect(e.u0, e.u1, e.v0, e.v1), color = pick(pk.k);
      const sec = add('pad-' + i, pk.id === 'burger' ? 'Burger place' : pk.id === 'bank' ? 'Bank' : pk.id === 'coffee' ? 'Coffee drive-through' : 'Tyre and auto shop', poly, {
        floors: 1, floorHeight: pk.id === 'tires' ? 5.2 : 4.4, look: pk.id === 'tires' ? 'industrial' : 'shop', wallColor: pick(['#d9d2c3', '#b56b4b', '#c9bfae', '#8a7a65', '#e4ded2']), wallMaterial: pk.id === 'bank' ? 'brick' : 'brick-veneer', roofColor: '#5a5d60', trimColor: '#e8e4da', windowStyle: 'storefront', features: [],
      });
      if (!sec) continue;
      // a band of its colour round the top
      const band = rect(e.u0 - 0.12, e.u1 + 0.12, e.v0 - 0.12, e.v1 + 0.12);
      add('pad-' + i + '-band', 'Fascia', band, { z: sec.height - 0.9, floorHeight: 1.1, wallColor: color, wallMaterial: 'stucco', roofColor: '#5a5d60', facades: band.map(() => ({ windows: 0, spacing: 4, door: null })) });
      taken.push(e);
      pads.push(Object.assign({ kind: pk.id, color }, e));
      made++;
    }
    if (secs.length) r.sections = (r.sections || []).concat(secs);
    // a flat roof of grey membrane, whatever the pack's roofs are
    if (B.flatRoof(r.roof)) r.roofColor = pick(['#8a8d90', '#9a9c9e', '#7a7d80']);
    r.center = { kind, main: be, anchors, pads };
  }
  // ---- the housing complex ---------------------------------------------------------------------

  // The suburban packs' high density housing on the lot zones.js lays out for it (lot.land
  // 'complex'). The type's own building stands by the entry: a garden-apartment complex's
  // clubhouse (its pool beside it) or a townhome community's mail pavilion. A drive (the spine)
  // runs in from the street beside it, and off it, across the lot:
  //   apartments: three-storey walk-ups in rows, each pair of rows facing a parking court between
  //     them (stalls both sides of an aisle, carports over some), lawn between the pairs
  //   townhomes: private streets, a row of two-storey townhomes facing each from both sides, each
  //     home its garage and its own driveway, back yards between the streets
  // The buildings are generated sections (r.sections), each turned to face its court or street.
  // r.center = {kind, main, spine: {u, w, v1}, paved: [rect], stallRows: [{u0, u1, v0, v1,
  // carport}], driveways: [{u0, u1, v0, v1, gu}], pool, trees: [{u, v}], lamps: [{u, v}],
  // homes: [ext]} in the lot's street frame, for furniture.js.
  const HOME_TONES = ['#d8cdb8', '#c2b59b', '#e6e1d3', '#a9b0b3', '#b9c4cc', '#9aa58f', '#d9c9a8', '#8d9aa5', '#e9dcc0'];
  function homesComplex(r, lot, fp, type, seed) {
    r.center = null;
    if (!lot || lot.land !== 'complex') return;
    const ch = B.character(type), f = B.frontFrame(lot);
    if (!f) return;
    const le = f.ext(lot.polygon), be = f.ext(fp.polygon), rng = B.rng(seed, 'complex');
    const inner = P.offset([{ polygon: lot.polygon }], -1.5);
    const fits = (ring) => ring.every((p) => inner.some((sh) => P.inShape(sh, p[0], p[1])));
    const ccwRing = (ring) => (P.area(ring) < 0 ? ring.slice().reverse() : ring);
    const rect = (u0, u1, v0, v1) => ccwRing(P.round([f.world(u0, v0), f.world(u1, v0), f.world(u1, v1), f.world(u0, v1)]));
    const toStreet = r.frontDir || [-f.v[0], -f.v[1]], away = [-toStreet[0], -toStreet[1]];
    const pick = (l) => l[Math.floor(rng() * l.length)];
    const secs = [];
    const add = (id, name, poly, o) => {
      if (!fits(poly)) return null;
      const pf = B.framed(poly, 0), pl = B.roofPlan(pf);
      let roof = o.roof || 'flat';
      if (!B.flatRoof(roof)) {
        if (!pl) roof = 'flat';
        else if (pl.kind === 'tent' || pl.kind === 'skin') roof = 'hip';
      }
      const sec = Object.assign({ id, name, footprint: poly, z: 0, floors: 1, floorHeight: 3, ridge: null, roofSpan: 0, roofParts: null, detached: true, look: 'block', features: [] }, o, { roof });
      sec.height = Math.round(sec.floors * sec.floorHeight * 10) / 10;
      if (!B.flatRoof(roof)) roofOn(sec, pl, poly, roof, pf);
      secs.push(sec);
      return sec;
    };
    const U0 = le.u0 + 8, U1 = le.u1 - 8, V1 = le.v1 - 8;
    // the spine: in from the street beside the type's own building, on its roomier side
    const hi = le.u1 - be.u1 >= be.u0 - le.u0, spineW = 7.5, su = hi ? be.u1 + 8 + spineW / 2 : be.u0 - 8 - spineW / 2;
    const keep = [{ u0: be.u0 - 3, u1: be.u1 + 3, v0: le.v0, v1: be.v1 + 4 }, { u0: su - spineW / 2 - 3, u1: su + spineW / 2 + 3, v0: le.v0, v1: V1 + 8 }];
    const out = { kind: ch, main: be, spine: { u: su, w: spineW, v1: le.v0 + 20 }, paved: [], stallRows: [], driveways: [], pool: null, trees: [], lamps: [], homes: [] };
    const roofs = (type.roofTypes && type.roofTypes.length ? type.roofTypes : ['gable']).filter((x) => !B.flatRoof(x));
    const roofOf = () => (roofs.length ? pick(roofs) : 'gable');
    const tone = r.wallColor, tones = [tone, pick(HOME_TONES), pick(HOME_TONES)];
    // where along a band the buildings can go: [u0, u1] runs clear of the clubhouse and the spine
    const runsAt = (va, vb) => {
      let runs = [[U0, U1]];
      for (const k of keep) {
        if (k.v1 <= va || k.v0 >= vb) continue;
        runs = runs.flatMap(([a, z]) => (k.u1 <= a || k.u0 >= z ? [[a, z]] : [[a, k.u0], [k.u1, z]].filter(([p, q]) => q - p > 1)));
      }
      return runs;
    };
    const facing = (dir) => (dir > 0 ? away : toStreet);
    if (ch === 'apartments') {
      // the pool: a fenced deck beside the clubhouse, away from the spine
      // (a narrow complex with no room there: behind the clubhouse instead, clear of the spine)
      const pu0 = hi ? be.u0 - 4 - 18 : be.u1 + 4;
      let pool = { u0: pu0, u1: pu0 + 18, v0: be.v0, v1: be.v0 + 13 };
      if (!(pool.u0 > U0 && pool.u1 < U1)) {
        const mid = (be.u0 + be.u1) / 2, lim = hi ? su - spineW / 2 - 4 : su + spineW / 2 + 4;
        const bu0 = hi ? Math.min(mid - 9, lim - 18) : Math.max(mid - 9, lim);
        pool = { u0: bu0, u1: bu0 + 18, v0: be.v1 + 5, v1: be.v1 + 18 };
        if (pool.v1 > V1) pool = { u0: -1e9, u1: -1e9 };
      }
      if (pool.u0 > U0 && pool.u1 < U1) {
        out.pool = pool;
        keep.push({ u0: pool.u0 - 3, u1: pool.u1 + 3, v0: le.v0, v1: pool.v1 + 4 });
      }
      const BD = 14, COURT = 21.8;
      let v = le.v0 + 12, n = 0;
      // a row of walk-ups along a band, each 34-46 m long with lawn between, facing dir (+1: away from the street)
      const row = (va, dir) => {
        for (const [a, z] of runsAt(va, va + BD)) {
          let u = a;
          while (z - u >= 26) {
            const L = Math.min(z - u, 34 + rng() * 12), poly = rect(u, u + L, va, va + BD);
            const sec = add('apt-' + n, 'Apartment building', poly, { floors: 3, floorHeight: 2.9, roof: roofOf(), look: 'block', frontDir: facing(dir), wallColor: tones[n % 3], wallMaterial: r.wallMaterial, roofColor: r.roofColor, trimColor: r.trimColor, windowStyle: r.windowStyle });
            if (sec) {
              out.homes.push({ u0: u, u1: u + L, v0: va, v1: va + BD });
              n++;
            }
            u += L + 10;
          }
        }
      };
      const court = (c0) => {
        const runs = runsAt(c0, c0 + COURT).filter(([a, z]) => z - a > 20);
        out.paved.push({ u0: U0, u1: U1, v0: c0, v1: c0 + COURT });
        const carports = rng() < 0.7;
        for (const [a, z] of runs) {
          out.stallRows.push({ u0: a, u1: z, v0: c0 + 2, v1: c0 + 7.4, carport: false });
          out.stallRows.push({ u0: a, u1: z, v0: c0 + 14.4, v1: c0 + 19.8, carport: carports });
        }
        for (let u = U0 + 15; u < U1 - 5; u += 36) out.lamps.push({ u, v: c0 + 10.9 });
        out.spine.v1 = Math.max(out.spine.v1, c0 + COURT);
      };
      while (v + 2 * BD + COURT <= V1) {
        row(v, 1);
        court(v + BD);
        row(v + BD + COURT, -1);
        // lawn trees behind the pair
        for (let u = U0 + 6; u < U1 - 6; u += 13 + rng() * 6) out.trees.push({ u, v: v + 2 * BD + COURT + 6 + (rng() - 0.5) * 3 });
        v += 2 * BD + COURT + 13;
      }
      if (v + BD + COURT <= V1) {
        row(v, 1);
        court(v + BD);
      }
    } else {
      // townhomes: private streets across the lot, a row of homes facing each from both sides
      const TD = 11, DW = 6.5, ST = 7.5;
      let v = le.v0 + 12, n = 0;
      const homesRow = (va, dir, unitTone) => {
        for (const [a, z] of runsAt(va - 1, va + TD + 1)) {
          let u = a;
          while (z - u >= 26) {
            const units = Math.min(Math.floor((z - u) / 6.8), 4 + Math.floor(rng() * 4)), uw = 6.4 + rng() * 1;
            if (units < 4) break;
            const tones3 = [pick(HOME_TONES), pick(HOME_TONES), unitTone];
            for (let k = 0; k < units; k++) {
              const u0 = u + k * uw, u1 = u0 + uw, stag = k % 2 ? 0.7 : 0;
              const fv0 = dir > 0 ? va : va + stag, fv1 = dir > 0 ? va + TD - stag : va + TD;
              const poly = rect(u0, u1, fv0, fv1), fd = facing(dir), end = k === 0 || k === units - 1;
              // the garage at alternate ends, so the driveways pair up
              const gu = k % 2 ? u0 + 1.75 : u1 - 1.75, du = k % 2 ? u1 - 1.3 : u0 + 1.3;
              const facades = poly.map((p, i) => {
                const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len, dot = nx * fd[0] + ny * fd[1];
                const at = (pu) => Math.abs(pu - f.local(p)[0]); // (a point along the front or back, as a distance from this wall's start)
                if (dot > 0.9) return { windows: 0, spacing: 3, door: null, openings: [{ kind: 'door', door: 'garage', x: at(gu), z: 1.1, w: 2.7, h: 2.2 }, { kind: 'door', door: 'painted', x: at(du), z: 1.15, w: 1, h: 2.3 }, { kind: 'window', x: len * 0.3, z: 3.0 + 1.5, w: 1.2, h: 1.4 }, { kind: 'window', x: len * 0.7, z: 3.0 + 1.5, w: 1.2, h: 1.4 }] };
                if (dot < -0.9) return { windows: 0, spacing: 3, door: null, openings: [{ kind: 'door', door: 'double-glass', x: len * 0.35, z: 1.15, w: 1.9, h: 2.3 }, { kind: 'window', x: len * 0.78, z: 1.5, w: 1.1, h: 1.3 }, { kind: 'window', x: len * 0.3, z: 4.5, w: 1.1, h: 1.3 }, { kind: 'window', x: len * 0.72, z: 4.5, w: 1.1, h: 1.3 }] };
                return end ? { windows: 0, spacing: 3, door: null, openings: [{ kind: 'window', x: len * 0.35, z: 1.5, w: 1.1, h: 1.3 }, { kind: 'window', x: len * 0.65, z: 4.5, w: 1.1, h: 1.3 }] } : { windows: 0, spacing: 3, door: null };
              });
              const sec = add('home-' + n, 'Townhome', poly, { floors: 2, floorHeight: 3.0, roof: 'gable', look: 'house', frontDir: fd, wallColor: tones3[k % 3], wallMaterial: r.wallMaterial, roofColor: r.roofColor, trimColor: r.trimColor || '#f2efe6', windowStyle: r.windowStyle, facades });
              if (!sec) continue;
              n++;
              out.homes.push({ u0, u1, v0: fv0, v1: fv1 });
              // its driveway, from the garage to the street
              out.driveways.push(dir > 0 ? { u0: gu - 1.6, u1: gu + 1.6, v0: fv1, v1: fv1 + DW + stag, gu } : { u0: gu - 1.6, u1: gu + 1.6, v0: fv0 - DW - stag, v1: fv0, gu });
            }
            u += units * uw + 8;
          }
        }
      };
      const street = (s0) => {
        out.paved.push({ u0: U0, u1: U1, v0: s0, v1: s0 + ST });
        for (let u = U0 + 10; u < U1 - 5; u += 34) out.lamps.push({ u, v: s0 - 0.6 });
        out.spine.v1 = Math.max(out.spine.v1, s0 + ST);
      };
      while (v + 2 * TD + 2 * DW + ST <= V1) {
        homesRow(v, 1, tone);
        street(v + TD + DW);
        homesRow(v + TD + 2 * DW + ST, -1, tone);
        // back-yard trees behind the far row
        for (let u = U0 + 5; u < U1 - 5; u += 11 + rng() * 6) out.trees.push({ u, v: v + 2 * TD + 2 * DW + ST + 6 + (rng() - 0.5) * 2 });
        v += 2 * TD + 2 * DW + ST + 12;
      }
      if (v + TD + DW + ST <= V1) {
        homesRow(v, 1, tone);
        street(v + TD + DW);
      }
    }
    // trees along the front lawn, clear of the entry
    for (let u = U0 + 4; u < U1 - 4; u += 12 + rng() * 5) if (Math.abs(u - su) > spineW / 2 + 4 && (u < be.u0 - 3 || u > be.u1 + 3)) out.trees.push({ u, v: le.v0 + 6 + (rng() - 0.5) * 2 });
    if (secs.length) r.sections = (r.sections || []).concat(secs);
    r.center = out;
  }
  // Does a building type belong on this sort of lot (lot.land, zones.js)? A farm, a shopping centre
  // and a roadside place each have their own types; any other lot takes none of them.
  // (a shopping centre or housing complex: land names the spread its types carry, plaza, mall, complex)
  B.fitsLand = (t, land) => (land === 'farm' ? !!t.inland : land === 'stop' ? !!t.roadside : !land || land === 'coast' ? !t.inland && !t.roadside && !t.spread : t.spread === land);
  // Does the water come up to the back of this lot? Looks from the middle of the lot out past its
  // back line (up to 40 m) for ground under the sea or inside a pond, river or bay drawn as water.
  // {a, u, v, len, back, start}: the lot's frame (a on the street line, u along it, v into the lot),
  // its depth, and how far in the water begins; null when it doesn't.
  const WET = new WeakMap();
  B.waterBehind = function (lot) {
    if (!lot || !lot.front || lot.front.length < 2 || !lot.polygon) return null;
    const c = WET.get(lot.polygon);
    const tv = MB.terrain ? MB.terrain.version : 0;
    if (c && c.f === lot.front && c.wv === waterVersion && c.tv === tv) return c.value;
    const value = findWater(lot);
    WET.set(lot.polygon, { f: lot.front, wv: waterVersion, tv, value });
    return value;
  };
  let waterVersion = 0;
  D.on('op', (op) => { if (!op || !op.path || /^water|^terrain/.test(op.path)) waterVersion++; });
  D.on('load', () => waterVersion++);
  // wet(x, y): is this point under the sea, or inside a pond, river or bay drawn as water?
  function wetTest() {
    const Tn = MB.terrain, has = Tn && Tn.exists(), sea = has ? Tn.seaLevel() : -Infinity;
    const waters = D.list('water').filter((w) => w.polygon && w.polygon.length > 2).map((w) => ({ shape: { polygon: w.polygon, holes: w.holes || [] }, box: G.bbox(w.polygon), level: Tn ? Tn.waterLevel(w) : 0 }));
    return (x, y) => {
      let lv = sea, inPoly = false;
      for (const w of waters) if (x >= w.box[0] && x <= w.box[2] && y >= w.box[1] && y <= w.box[3] && P.inShape(w.shape, x, y)) { lv = Math.max(lv, w.level); inPoly = true; }
      return has ? Tn.groundAt(x, y) < lv - 0.3 : inPoly;
    };
  }
  // is the point in water (the sea below sea level, or a pond, river or bay drawn on the map)
  B.wetAt = (x, y) => wetTest()(x, y);
  // Is there water (sea, pond, river, bay) within NEAR_WATER metres of the lot? Looks out from
  // the lot's middle and its corners in rings. Decides whether a low industrial lot in the
  // northeast packs is a boatyard or fishery (type.coast) or a farm (type.inland).
  B.NEAR_WATER = 150;
  const NEAR = new WeakMap();
  B.nearWater = function (lot) {
    if (!lot || !lot.polygon || lot.polygon.length < 3) return false;
    const tv = MB.terrain ? MB.terrain.version : 0, c = NEAR.get(lot.polygon);
    if (c && c.wv === waterVersion && c.tv === tv) return c.value;
    // from the middle and the corners (a deep farm lot's front can be near a pond its middle isn't)
    const wet = wetTest(), R = B.NEAR_WATER, pl = lot.polygon, step = Math.max(1, Math.ceil(pl.length / 6));
    const from = [P.centroid(pl)];
    for (let i = 0; i < pl.length; i += step) from.push(pl[i]);
    let value = from.some((p) => wet(p[0], p[1]));
    for (let r = 15; !value && r <= R; r += 15) {
      const n = Math.max(10, Math.round(r / 8));
      for (const m of from) for (let i = 0; i < n && !value; i++) {
        const a = ((i + (r / 15) * 0.37) / n) * 2 * Math.PI;
        if (wet(m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r)) value = true;
      }
    }
    NEAR.set(lot.polygon, { wv: waterVersion, tv, value });
    return value;
  };
  function findWater(lot) {
    const { a, u, v, len } = B.frontFrame(lot);
    if (len < 4) return null;
    let back = 0;
    for (const p of lot.polygon) back = Math.max(back, (p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]);
    const wet = wetTest();
    for (let t = back * 0.6; t <= back + 40; t += 2) {
      let n = 0;
      for (const f of [0.3, 0.5, 0.7]) if (wet(a[0] + u[0] * len * f + v[0] * t, a[1] + u[1] * len * f + v[1] * t)) n++;
      if (n >= 2) return { a, u, v, len, back, start: t };
    }
    return null;
  }

  // ---- footprint: the lot's shape drives the building --------------------------------------

  // A lot's own frame: u along the street side from a to b, v square to it into the lot (toward
  // the lot's middle). local(p) -> [u, v]; world(u, v) -> point; ext(ring) -> its u/v extents;
  // len, the street side's length. Everything that lays a lot out works in this frame.
  function frameOf(a, b, polygon) {
    const len = G.dist(a[0], a[1], b[0], b[1]), l = len || 1;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    let v = [-u[1], u[0]];
    const c = P.centroid(polygon);
    if ((c[0] - a[0]) * v[0] + (c[1] - a[1]) * v[1] < 0) v = [-v[0], -v[1]];
    const local = (p) => [(p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], (p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]];
    const world = (pu, pv) => [a[0] + u[0] * pu + v[0] * pv, a[1] + u[1] * pu + v[1] * pv];
    const f = { a, u, v, len, local, world };
    f.ext = (ring) => extent(ring, f);
    return f;
  }
  // the frame from the lot's street side, or null for a lot with none
  B.frontFrame = (lot) => (lot && lot.front && lot.front.length >= 2 && lot.polygon ? frameOf(lot.front[0], lot.front[1], lot.polygon) : null);
  // (type.orient 'ns', or one of ORIENT_NS, a type-id set: the gassho houses, their gables to north
  // and south, the thatch's two slopes to the morning and afternoon sun)
  const ORIENT_NS = new Set(['rjy-gassho']);
  const orientNS = (type) => !!type && (type.orient === 'ns' || ORIENT_NS.has(type.id));
  function lotFrame(lot) {
    let a, b;
    if (lot.front && lot.front.length === 2) [a, b] = lot.front;
    else {
      // no known street side: treat the longest edge as the front
      let best = -1;
      for (let i = 0; i < lot.polygon.length; i++) {
        const p = lot.polygon[i], q = lot.polygon[(i + 1) % lot.polygon.length];
        const l = G.dist(p[0], p[1], q[0], q[1]);
        if (l > best) {
          best = l;
          a = p;
          b = q;
        }
      }
    }
    return frameOf(a, b, lot.polygon);
  }
  function extent(ring, f) {
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of ring) {
      const [pu, pv] = f.local(p);
      u0 = Math.min(u0, pu);
      u1 = Math.max(u1, pu);
      v0 = Math.min(v0, pv);
      v1 = Math.max(v1, pv);
    }
    return { u0, u1, v0, v1 };
  }

  // 1. lot minus setbacks  2. clipped to the type's maximum size  3. optional notch for an L shape.
  // `garage` (B.garagePlan): {garage: 'attached' | 'detached' | 'alley', bays} a garage built with the house.
  // On a lot too small or odd for the type's yards and least size, yard goes before the building:
  // tried again with half the setbacks, then with almost none and no least size, so a house
  // squeezes in as it would have before (Coastal New England's capes and farmhouses ask for deep
  // yards and came out with no footprint at all on Marblehead's small corner lots).
  // Which way a lot's partner lies, for houses built in pairs (type.semi: semi-detached houses
  // sharing a wall; type.garageUnder: rows whose garages sit side by side behind one apron): the
  // lots of a zone are counted along their street, first and second a pair, third and fourth the
  // next. +1: the partner is toward the lot's high u (B.frontFrame), -1: toward its low u, 0: no
  // partner known (a lot drawn by hand, the odd one at the end of a run).
  const PAIRS = new Map(); // zone id -> {rank: Map(lot id -> {i, along, last})}
  D.on('load', () => PAIRS.clear());
  D.on('op', (op) => { if (op.path === LOTS) PAIRS.clear(); }); // (any lot laid out again, added or gone)
  B.pairSide = function (lot) {
    const Z = MB.zones, R = MB.roads, zone = lot && lot.zone && Z && D.get(Z.ZONES, lot.zone);
    const seg = zone && zone.segment && R && R.seg(zone.segment);
    if (!seg || !lot.front || lot.front.length < 2) return 0;
    const geo = R.geo(seg), mid = (l) => [(l.front[0][0] + l.front[1][0]) / 2, (l.front[0][1] + l.front[1][1]) / 2];
    let c = PAIRS.get(zone.id);
    if (!c || !c.rank.has(lot.id)) {
      const lots = D.list('lots').filter((l) => l.zone === zone.id && l.front && l.front.length >= 2);
      const st = lots.map((l) => ({ l, s: R.stationAt(geo, ...mid(l)).s })).sort((p, q) => p.s - q.s);
      c = { rank: new Map() };
      st.forEach((e, i) => {
        // does the lot's own u run the same way as the street?
        const a = G.polyAt(geo.poly, geo.cum, e.s), f = e.l.front, len = Math.hypot(f[1][0] - f[0][0], f[1][1] - f[0][1]) || 1;
        const along = ((f[1][0] - f[0][0]) * a.tx + (f[1][1] - f[0][1]) * a.ty) / len > 0;
        c.rank.set(e.l.id, { i, along, last: i === st.length - 1 });
      });
      PAIRS.set(zone.id, c);
    }
    const e = c.rank.get(lot.id);
    if (!e || (e.last && e.i % 2 === 0)) return 0;
    const ahead = e.i % 2 === 0; // the partner is further along the street
    return ahead === e.along ? 1 : -1;
  };
  // which pair along its street a lot is in (0, 1, 2...), or -1 with no partner (B.pairSide)
  B.pairIndex = function (lot) {
    if (!B.pairSide(lot)) return -1;
    const c = PAIRS.get(lot.zone), e = c && c.rank.get(lot.id);
    return e ? e.i >> 1 : -1;
  };
  // a type whose porches are only ever stoops (type.porchKinds): it gets them however tall it is
  B.stoopsOnly = (type) => !!type && Array.isArray(type.porchKinds) && type.porchKinds.length > 0 && type.porchKinds.every((k) => k[0] === 'stoop');
  // A road narrower than 4 m (a Japanese roji or old lane): the building stands 2 m from its centre
  // line whatever its type's front yard (Japan's Building Standards Act art. 42-2, the "2-go
  // road" setback), so the lane can be widened to 4 m in time. Metres back from the lot front.
  B.narrowRoadSetback = function (lot) {
    const Z = MB.zones, R = MB.roads, zone = lot && lot.zone && Z && D.get(Z.ZONES, lot.zone);
    const seg = zone && zone.segment && R && R.seg(zone.segment);
    if (!seg) return 0;
    const d = R.dims(seg);
    return d.total < 4 ? Math.max(0, 2 - d.total / 2) : 0;
  };
  // Whether a regional pack comes from a country that drives on the left (filed under Japan).
  B.leftHandPack = (b) => !!b && (MB.defaults.packPlace(b) || {}).country === 'Japan';
  // The full width of the road a lot faces (carriageway, medians and sidewalks), or 0.
  B.frontRoadWidth = function (lot) {
    const Z = MB.zones, R = MB.roads, zone = lot && lot.zone && Z && D.get(Z.ZONES, lot.zone);
    const seg = zone && zone.segment && R && R.seg(zone.segment);
    return seg ? R.dims(seg).total : 0;
  };
  B.computeFootprint = function (lot, type, seed, extraSetback, garage) {
    const fp = footprintOnce(lot, type, seed, extraSetback, garage);
    if (fp || !type) return fp;
    const sb = type.setbacks || { front: 0, side: 0, rear: 0 };
    const half = Object.assign({}, type, { setbacks: { front: sb.front / 2, side: sb.side / 2, rear: sb.rear / 2 } });
    const tight = Object.assign({}, type, { setbacks: { front: Math.min(1, sb.front), side: Math.min(0.5, sb.side), rear: Math.min(1, sb.rear) }, minWidth: 0, minDepth: 0, notch: 0, wings: 0, driveway: 0 });
    // (a type on a parking lot of its own keeps room in front for it, furniture.js F.pad: 6 m or
    // more, giving up its rear yard and depth first; up to 13 m if it can, room for a casino's
    // pylon by the street)
    if (type.parking === true && sb.front >= 7) {
      const keep = (f, m) => Object.assign({}, f, { setbacks: Object.assign({}, f.setbacks, { front: Math.max(m, f.setbacks.front) }) }), big = Math.min(sb.front, 13);
      const fp2 = footprintOnce(lot, keep(half, big), seed, 0, garage) || footprintOnce(lot, keep(tight, big), seed, 0, null) || footprintOnce(lot, keep(tight, 7), seed, 0, null);
      if (fp2) return fp2;
    }
    return footprintOnce(lot, half, seed, 0, garage) || footprintOnce(lot, tight, seed, 0, null);
  };
  function footprintOnce(lot, type, seed, extraSetback, garage) {
    const f = lotFrame(lot);
    const sb = type.setbacks || { front: 0, side: 0, rear: 0 };
    const lotExt = extent(lot.polygon, f);
    const lotDepth = lotExt.v1 - lotExt.v0;
    let front = Math.max(sb.front + (extraSetback || 0), B.narrowRoadSetback(lot)), rear = sb.rear;
    // A warehouse or works stands back from the street behind a truck court, with a lane down one
    // side (furniture.js lays out the yard in the room this leaves).
    // A workshop keeps a smaller yard and no lane; a factory a shallower court and its tank
    // yard out back (the type's rear setback). A full truck court is about 40 m deep: a trailer
    // backed to a dock and room for a cab to swing in front of it.
    const chr = B.character(type), works = B.WORKS.includes(chr);
    // A boatyard (B.BOATS) is a workshop's sort of yard, no lane: a repair shop or builder keeps a
    // third of the lot in front for boats on stands, a storage yard most of it, its shed at the back.
    const boat = B.BOATS.includes(chr), farm = B.FARMS.includes(chr), small = chr === 'workshop' || chr === 'fishhouse' || boat || farm;
    const yardy = works && lotDepth >= (small ? 24 : 30);
    // a farm: its stand or barn near the road behind a gravel lot for a few cars, the crop round and behind it
    const court = farm ? U.clamp(lotDepth * 0.2, 10, 14) : chr === 'boatyard' ? U.clamp(lotDepth * 0.62, 14, 70) : boat ? U.clamp(lotDepth * 0.36, 11, 24) : chr === 'workshop' || chr === 'fishhouse' ? U.clamp(lotDepth * 0.32, 10, 18) : type.carBarn ? U.clamp(lotDepth * 0.12, 6, 10) : type.bigLot ? U.clamp(lotDepth * 0.26, 30, 46) : chr === 'factory' ? U.clamp(lotDepth * 0.32, 14, 36) : U.clamp(lotDepth * 0.4, 14, 40);
    if (yardy) front = Math.max(front, court);
    // A shopping centre (zones.js Z.centers): a plaza's row of shops stands at the back of its lot
    // behind the parking, a lane for the trucks behind it; a mall in the middle of its, a ring
    // road and parking all round. Room is kept beside it for its anchors (retailCenter).
    const center = chr === 'plaza' || chr === 'mall';
    if (center) {
      const md = type.maxDepth || 24;
      front = chr === 'plaza' ? Math.max(front, lotDepth - rear - md) : Math.max(front, U.clamp((lotDepth - md) * 0.5, 36, 130));
    }
    // On a shallow lot, give up yard before giving up the building.
    const minDepth = Math.min(8, lotDepth * 0.6);
    if (lotDepth - front - rear < minDepth) {
      const k = Math.max(0, (lotDepth - minDepth) / (front + rear || 1));
      front *= k;
      rear *= k;
    }
    let side = sb.side;
    if (lotExt.u1 - lotExt.u0 - 2 * side < 5) side = Math.max(0, (lotExt.u1 - lotExt.u0 - 5) / 2);
    // A flush type (type.flush: Northeast Colonial's shops and banks) keeps its side setback off the sides
    // only, so its front stands on the lot line at the sidewalk, not pulled back by the side's inset.
    const buildable = side > 0.05
      ? type.flush ? P.intersect([{ polygon: lot.polygon, holes: [] }], [{ polygon: [f.world(lotExt.u0 + side, lotExt.v0 - 1), f.world(lotExt.u1 - side, lotExt.v0 - 1), f.world(lotExt.u1 - side, lotExt.v1 - side), f.world(lotExt.u0 + side, lotExt.v1 - side)], holes: [] }], 8) : P.offset([{ polygon: lot.polygon }], -side)
      : [{ polygon: lot.polygon, holes: [] }];
    if (!buildable.length) return null;
    // a type with a minimum size comes in sizes between that and its maximum, picked per building
    const sz = B.rng(seed, 'size');
    let maxD = type.minDepth ? Math.min(type.maxDepth, type.minDepth + sz() * Math.max(0, type.maxDepth - type.minDepth)) : type.maxDepth;
    // (a street-wall type, type.streetWall: New York's blocks, fills its lot from side to side so a
    // block front runs on with no gaps)
    let maxW = type.streetWall ? Infinity : type.minWidth ? Math.min(type.maxWidth, type.minWidth + sz() * Math.max(0, type.maxWidth - type.minWidth)) : type.maxWidth;
    // (type.orient 'ns': a gassho house's long side and ridge run north-south whatever the street:
    // on a street running east-west its width and depth trade places)
    if (orientNS(type) && Math.abs(f.u[0]) > Math.abs(f.u[1]) && maxW > maxD) [maxW, maxD] = [maxD, maxW];
    const v0 = lotExt.v0 + front, v1 = Math.min(lotExt.v1 - rear, v0 + maxD);
    // A driveway strip is kept clear down one side of the house when the lot is wide enough.
    // (a streetcar barn, type.carBarn, none: its tracks come in through the doors in its front)
    // (a lot on a stair lane, none: no car gets up the steps)
    let drive = lot.lane ? 0 : yardy && !small && !type.carBarn ? Math.max(type.driveway || 0, 7.5) : type.driveway || 0;
    const fullW = lotExt.u1 - lotExt.u0 - 2 * side;
    if (drive && fullW - drive < 7) drive = fullW - 7 >= 2.5 ? fullW - 7 : 0;
    // a shopping centre's anchors: a plaza's grocery at one end, a mall's department stores at both
    let resL = 0, resR = 0;
    if (center) {
      const want = chr === 'plaza' ? B.CENTER.plazaAnchor : B.CENTER.mallAnchor, least = type.minWidth || 40;
      const k = U.clamp((fullW - least) / (chr === 'plaza' ? want : 2 * want), 0, 1);
      if (chr === 'mall') resL = resR = want * k;
      else if (B.rng(seed, 'anchor')() < 0.5) resL = want * k;
      else resR = want * k;
    }
    // a semi-detached house (type.semi) stands against its partner's wall, its driveway down the
    // other side (B.pairSide: +1, the partner toward high u)
    const pair = type.semi ? B.pairSide(lot) : 0;
    const driveLeft = drive > 0 && (pair ? pair > 0 : B.rng(seed, 'drive')() < 0.5);
    const wingy = type.wings != null ? type.wings : type.id === 'mansion' ? 1 : 0;
    // A garage: an attached one stands beside the house where the driveway strip was (the drive then
    // runs straight up to its doors), if the house keeps its least width; a detached one stands
    // behind the house at the end of the driveway, on the lot's side, if the lot is deep enough.
    // 3.1 m a bay; 6.6 m deep. See GARAGE_DEPTH.
    // (an alley garage, type.alleyGarage, needs no driveway: it stands at the back lot line)
    let gk = !yardy && garage && (drive > 0 || garage.garage === 'alley') ? garage.garage : null, bays = gk ? garage.bays : 0;
    const gwOf = (n) => n * 3.1 + 0.5, houseMin = wingy ? 16 : 7.5;
    if (gk === 'attached') while (bays > 0 && fullW - gwOf(bays) < houseMin) bays--;
    if (!bays) gk = null;
    const gw = gk ? gwOf(bays) : 0;
    const strip = gk === 'attached' ? gw : drive;
    // a side gallery (type.sideGallery, New Orleans' side-hall shotgun): a strip 1.4 m wide kept down
    // one side of the house for the gallery, the side away from any drive
    const galW = type.sideGallery && fullW - strip >= 5.6 ? 1.4 : 0, galLeft = galW ? (drive > 0 ? !driveLeft : B.rng(seed, 'side-gallery')() < 0.5) : false;
    const availW = fullW - strip - resL - resR - galW;
    const bw = Math.min(availW, maxW);
    const slack = availW - bw;
    // (a type that stands to one side, type.hug: a village drive-through's pad, its lane down the
    // narrow side, hug m off the lot line, its parking down the wide one; the side rolled per building)
    const hugL = type.hug && slack > 0 ? B.rng(seed, 'hug')() < 0.5 : null, hugX = hugL == null ? 0 : U.clamp(type.hug - side, 0, slack);
    // (a plaza's shops run on from its anchor: the slack goes to the far end)
    const u0 = hugL != null ? lotExt.u0 + side + (hugL ? hugX : slack - hugX) : lotExt.u0 + side + resL + (driveLeft ? strip : 0) + (galLeft ? galW : 0) + (galW ? (galLeft ? 0 : slack) : pair ? (pair > 0 ? slack : 0) : center ? (chr === 'plaza' ? (resL ? 0 : slack) : slack / 2) : slack / 2 + (B.rng(seed, 'shift')() - 0.5) * slack * 0.5);
    const rect = (ua, ub, va, vb) => ({ polygon: [f.world(ua, va), f.world(ub, va), f.world(ub, vb), f.world(ua, vb)], holes: [] });
    if (v1 - v0 < 3 || bw < 3) return null;
    let shapes = P.intersect(buildable, [rect(u0, u0 + bw, v0, v1)], 8);
    if (!shapes.length) return null;
    const mr = B.rng(seed, 'massing');
    const wings = wingy && mr() < wingy ? B.wingMassing(mr, u0, bw, v0, Math.min(lotExt.v1 - rear, v0 + 26) - v0) : null;
    let parts = null, rearCourt = null;
    if (wings) {
      const built = P.intersect(buildable, P.union(wings.map(([a, b, c, d]) => rect(a, b, c, d)), 8), 8);
      if (built.length) {
        shapes = built;
        // the lower wings, apart from the main part (the full-height rectangles together)
        const lows = wings.filter((w) => w[4]);
        if (lows.length) {
          const main = P.intersect(buildable, P.union(wings.filter((w) => !w[4]).map(([a, b, c, d]) => rect(a, b, c, d)), 8), 8);
          const low = P.diff(P.intersect(buildable, P.union(lows.map(([a, b, c, d]) => rect(a, b, c, d)), 8), 8), main, 4);
          if (main.length === 1 && low.length && low.every((x) => !(x.holes || []).length && P.shapeArea(x) >= 20)) parts = { main: P.round(main[0].polygon), low: low.map((x) => ({ poly: P.round(x.polygon) })) };
        }
      }
    } else if (type.notch && mr() < type.notch && bw > 9 && v1 - v0 > 8) {
      const nw = bw * (0.3 + mr() * 0.2), nd = (v1 - v0) * (0.3 + mr() * 0.2);
      const left = mr() < 0.5;
      const cut = rect(left ? u0 - 1 : u0 + bw - nw, left ? u0 + nw : u0 + bw + 1, v1 - nd, v1 + 1);
      const cutShapes = P.diff(shapes, [cut], 8);
      if (cutShapes.length) shapes = cutShapes;
    } else if (type.court && mr() < type.court && bw >= (type.courtMin || 18) && v1 - v0 >= 16) {
      // a prewar apartment house round a court open to the street (type.court: how often): a U,
      // its two wings out to the sidewalk, the entrance at the back of the court (type.courtMin: the
      // least width it opens on, 18 m unless the type says)
      const cw = bw * (0.3 + mr() * 0.1), cd = (v1 - v0) * (0.4 + mr() * 0.15), cu = u0 + bw / 2;
      const cutShapes = P.diff(shapes, [rect(cu - cw / 2, cu + cw / 2, v0 - 1, v0 + cd)], 8);
      if (cutShapes.length === 1) shapes = cutShapes;
    } else if (type.rearCourt && mr() < type.rearCourt && bw >= 7.5) {
      // a New Orleans courtyard house (type.rearCourt: how often): the house at the sidewalk the width
      // of the lot, a service wing 4-5 m wide down one side to the back, and the courtyard beside the
      // wing, reached from the street through a carriageway in the house's ground floor on that side
      const vb = lotExt.v1 - 1, fd = U.clamp((vb - v0) * 0.4, 8, 12), ww = U.clamp(bw * 0.32, 4, 5.5), left = mr() < 0.5;
      if (vb - v0 - fd >= 8) {
        const wa = left ? u0 : u0 + bw - ww;
        const main = P.intersect(buildable, [rect(u0, u0 + bw, v0, v0 + fd)], 8), wing = P.intersect(buildable, [rect(wa, wa + ww, v0 + fd, vb)], 8);
        const whole = main.length === 1 && wing.length === 1 ? P.union([main[0], wing[0]], 8) : [];
        if (whole.length === 1) {
          shapes = whole;
          parts = { main: P.round(main[0].polygon), low: [{ poly: P.round(wing[0].polygon), court: true }] };
          const cw = Math.min(3, ww - 0.6), cu = left ? u0 + 0.4 + cw / 2 : u0 + bw - 0.4 - cw / 2;
          // (the front door in the middle of the front, or beside the gates where they would meet)
          const mid = u0 + bw / 2, du = Math.abs(mid - cu) < cw / 2 + 0.85 ? cu + (left ? 1 : -1) * (cw / 2 + 0.85) : mid;
          rearCourt = { gate: f.world(cu, v0).map((v) => U.r2(v)), door: f.world(du, v0).map((v) => U.r2(v)), w: cw, court: P.round(rect(left ? wa + ww : u0, left ? u0 + bw : wa, v0 + fd, vb).polygon) };
        }
      }
    }
    shapes.sort((p, q) => P.shapeArea(q) - P.shapeArea(p));
    let house = shapes[0];
    // A bowfront (type.bow: 'round' | 'angled' | 'square' or a list of them, type.bowShare how often): a bay
    // the full height of the front on about half the house's width, standing about a metre proud of
    // the wall into the front garden, as Boston's South End and Back Bay rows have house after house.
    // Built as a part of its own (r.massing) at the house's full height under a flat top; the door
    // goes on the flat half (r.bowDoor, yard.js Y.door).
    let bow = null;
    // (never a shop's: its door and glass need the whole front, js/storefront-rules.js 'glass')
    if (type.bow && !(Array.isArray(type.trades) && type.trades.length) && !wings && !parts && shapes.length === 1 && !(house.holes && house.holes.length) && bw >= 5.2 && front >= 1.6 && B.rng(seed, 'bow')() < (type.bowShare != null ? type.bowShare : 1)) {
      const kind = Array.isArray(type.bow) ? type.bow[Math.floor(B.rng(seed, 'bow-kind')() * type.bow.length)] : type.bow;
      const bwid = Math.min(bw * 0.56, 4.8), pier = 0.35, right = B.rng(seed, 'bow-side')() < 0.7;
      const ua = right ? u0 + bw - pier - bwid : u0 + pier, ub = ua + bwid, dp = Math.min(1.25, front - 0.4);
      const pts = [[ub, v0 + 0.03]];
      if (kind === 'angled') pts.push([ub, v0], [ub - dp * 0.9, v0 - dp], [ua + dp * 0.9, v0 - dp], [ua, v0]);
      else if (kind === 'square') pts.push([ub, v0], [ub, v0 - dp], [ua, v0 - dp], [ua, v0]); // (a Washington projecting bay)
      else {
        // facets of a metre and a quarter or so, each with its window: about three to five round a bow
        const nf = U.clamp(Math.floor((Math.PI * (bwid / 2 + dp)) / 2 / 1.2), 3, 6);
        for (let k = 0; k <= nf; k++) { const t = k / nf; pts.push([ub - (bwid * (1 - Math.cos(Math.PI * t))) / 2, v0 - dp * Math.sin(Math.PI * t)]); }
      }
      pts.push([ua, v0 + 0.03]);
      let bayPoly = P.round(pts.map(([pu, pv]) => f.world(pu, pv)));
      if (P.area(bayPoly) < 0) bayPoly = bayPoly.slice().reverse();
      // (a house cut narrower than its frame by an odd lot has no wall behind part of it: no bow there, or it stands in the neighbor's yard)
      const backed = [ua, (ua + ub) / 2, ub].every((u) => { const q = f.world(u, v0 + 0.25); return MB.geom.pointInPoly(house.polygon, q[0], q[1]); });
      const whole = backed ? P.union([house, { polygon: bayPoly, holes: [] }], 8) : [];
      if (whole.length === 1) {
        bow = { kind, poly: bayPoly, door: f.world(right ? (u0 + ua) / 2 : (ub + u0 + bw) / 2, v0).map((v) => U.r2(v)) };
        house = { main: P.round(house.polygon), shape: whole[0] };
      }
    }
    // A camelback (type.camelback [min, max], the share of the depth; type.camelbackShare how often):
    // a New Orleans shotgun whose back part goes up a floor under its own roof, so from the street
    // the low front house has a second storey rising behind it. Two parts (r.massing), the back
    // one a floor taller (up: 1).
    let camel = null;
    if (Array.isArray(type.camelback) && !bow && !wings && !parts && shapes.length === 1 && !(house.holes && house.holes.length)) {
      const he = extent(house.polygon, f), dep = he.v1 - he.v0, cr = B.rng(seed, 'camelback');
      if (dep >= 10 && cr() < (type.camelbackShare != null ? type.camelbackShare : 1)) {
        const vc = he.v1 - dep * (type.camelback[0] + cr() * (type.camelback[1] - type.camelback[0]));
        const cf = P.intersect([house], [rect(he.u0 - 1, he.u1 + 1, he.v0 - 1, vc)], 8), cb = P.intersect([house], [rect(he.u0 - 1, he.u1 + 1, vc, he.v1 + 1)], 8);
        if (cf.length === 1 && cb.length === 1) camel = { main: P.round(cf[0].polygon), back: P.round(cb[0].polygon) };
      }
    }
    // A split-level (type.splitLevel, how often): the house in two halves side by side, the one
    // away from the drive a floor taller under its own roof, the way the 1960s Midwest built them
    // (the upper bedrooms over the garage-level den, the living floor beside them). Two parts
    // (r.massing), the taller one up: 1.
    let split = null;
    if (type.splitLevel && !bow && !wings && !parts && !camel && shapes.length === 1 && !(house.holes && house.holes.length)) {
      const he = extent(house.polygon, f), wid = he.u1 - he.u0, sr = B.rng(seed, 'split');
      if (wid >= 7.5 && sr() < type.splitLevel) {
        const uc = driveLeft ? he.u0 + wid * (0.42 + sr() * 0.14) : he.u1 - wid * (0.42 + sr() * 0.14);
        const lo = P.intersect([house], [driveLeft ? rect(he.u0 - 1, uc, he.v0 - 1, he.v1 + 1) : rect(uc, he.u1 + 1, he.v0 - 1, he.v1 + 1)], 8);
        const hi = P.intersect([house], [driveLeft ? rect(uc, he.u1 + 1, he.v0 - 1, he.v1 + 1) : rect(he.u0 - 1, uc, he.v0 - 1, he.v1 + 1)], 8);
        if (lo.length === 1 && hi.length === 1) split = { main: P.round(lo[0].polygon), up: P.round(hi[0].polygon) };
      }
    }
    // the garage, as a piece of its own (r.massing): one floor, its doors to the street
    let gpoly = null;
    const gr = B.rng(seed, 'garage-place'), ccwOf = (poly) => (P.area(poly) < 0 ? poly.slice().reverse() : poly);
    if (gk === 'attached' && !bow) {
      // beside the house on the drive side, set back from its front (an estate's further)
      const gs = wingy ? 2 + gr() * 3 : 0.6 + gr() * 1.6, he = extent(house.polygon, f), gv0 = he.v0 + gs, gv1 = Math.min(gv0 + GARAGE_DEPTH, lotExt.v1 - rear * 0.5);
      if (gv1 - gv0 >= 5.6) {
        const ga = driveLeft ? [he.u0 - gw, he.u0 + 0.05] : [he.u1 - 0.05, he.u1 + gw];
        const gp = P.diff(P.intersect(buildable, [rect(ga[0], ga[1], gv0, gv1)], 4), [house], 4), whole = gp.length === 1 ? P.union([house, gp[0]], 8) : [];
        if (whole.length === 1 && P.shapeArea(gp[0]) > gw * 5) {
          gpoly = ccwOf(P.round(gp[0].polygon));
          house = { main: P.round(house.polygon), shape: whole[0] };
        }
      }
    } else if (gk === 'detached' && !bow) {
      // behind the house, at the end of the driveway: its inner wall in line with the house's side,
      // so the drive (furniture.js, down beside the house) meets its doors; pushed in behind the
      // house where it is wider than the strip, but never nearer the lot's side than a metre or so
      const he = extent(house.polygon, f), ins = Math.max(1, side * 0.4), gv0 = he.v1 + 3 + gr() * 2, gv1 = gv0 + GARAGE_DEPTH;
      const ga = driveLeft ? [Math.max(lotExt.u0 + ins, he.u0 - gw), 0] : [0, Math.min(lotExt.u1 - ins, he.u1 + gw)];
      if (driveLeft) ga[1] = ga[0] + gw;
      else ga[0] = ga[1] - gw;
      const yardEdge = P.offset([{ polygon: lot.polygon }], -1);
      const gp = gv1 <= lotExt.v1 - 1.5 && yardEdge.length ? P.intersect(yardEdge, [rect(ga[0], ga[1], gv0, gv1)], 4) : [];
      if (gp.length === 1 && P.shapeArea(gp[0]) > gw * GARAGE_DEPTH * 0.97) gpoly = ccwOf(P.round(gp[0].polygon));
    } else if (gk === 'alley') {
      // on the alley (Chicago): at the back lot line, to one side, its doors to the alley; at least
      // 3 m of yard between it and the house, the back porches' stair coming down in it
      const he = extent(house.shape ? house.shape.polygon : house.polygon, f), gv1 = lotExt.v1 - 0.4, gv0 = gv1 - GARAGE_DEPTH; // (a bowfront's house is its whole shape)
      while (bays > 1 && gwOf(bays) > lotExt.u1 - lotExt.u0 - 1.2) bays--;
      const gw2 = gwOf(bays), left = gr() < 0.5;
      const ga = left ? [lotExt.u0 + 0.5, lotExt.u0 + 0.5 + gw2] : [lotExt.u1 - 0.5 - gw2, lotExt.u1 - 0.5];
      const yardEdge = P.offset([{ polygon: lot.polygon }], -0.35);
      const gp = gv0 >= he.v1 + 3 && yardEdge.length ? P.intersect(yardEdge, [rect(ga[0], ga[1], gv0, gv1)], 4) : [];
      if (gp.length === 1 && P.shapeArea(gp[0]) > gw2 * GARAGE_DEPTH * 0.9) gpoly = ccwOf(P.round(gp[0].polygon));
    }
    const polygon = P.round(house.shape ? house.shape.polygon : house.polygon);
    const area = Math.abs(P.area(polygon));
    if (area < 16) return null;
    const e = extent(polygon, f);
    const w = e.u1 - e.u0, d = e.v1 - e.v0;
    const out = { polygon, area, w, d, ext: e, frame: f, irregular: area / (w * d) < 0.84 || polygon.length > 8 };
    if (parts && shapes.length === 1) out.parts = parts;
    if (rearCourt && out.parts) out.rearCourt = rearCourt;
    // (the gallery's side: the way out from the house's side wall, in the map)
    if (galW) out.sideGallery = { dir: (galLeft ? [-f.u[0], -f.u[1]] : [f.u[0], f.u[1]]).map((v) => U.r2(v)), w: galW };
    if (camel) out.parts = { main: camel.main, low: [{ poly: camel.back, up: 1 }] };
    if (split) out.parts = { main: split.main, low: [{ poly: split.up, up: 1 }] };
    if (bow) {
      out.parts = { main: house.main, low: [{ poly: bow.poly, bay: bow.kind }] };
      out.bowDoor = bow.door;
    }
    if (gpoly) {
      const gd = { poly: gpoly, floors: 1, garage: { bays, attached: gk === 'attached', alley: gk === 'alley' } };
      if (!out.parts) out.parts = { main: house.main || polygon, low: [] };
      out.parts.low.push(gd);
      out.garage = { kind: gk, bays, polygon: gpoly, drive: gk === 'alley' ? null : driveLeft ? 'low' : 'high' };
    }
    return out;
  };
  const GARAGE_DEPTH = 6.6;
  // Whether a house gets a garage built with it, and how many cars wide: a home with a driveway,
  // never in a regional pack that builds none (biome garages: 0, as Northeast Colonial: its houses
  // stand close on old lots), nor where the yard has a carport or garage chosen by hand. Most are
  // small: a suburban one is mostly one car, an estate's mostly two. The yard's Garage option
  // (none, attached, detached) fixes the kind. Shares by type (type.garages): an estate house
  // mostly attached, now and then detached; a suburban house about one in five attached (a quarter
  // are tried: on a narrow lot an attached one does not fit beside the house) and one in twelve
  // detached.
  B.garagePlan = function (b, type, biome) {
    const y = b.yard || {};
    // a Chicago house's garage is on the alley out back (type.alleyGarage: how often), no driveway
    if (type && type.alleyGarage && !B.character(type) && !y.carport && y.garage !== 'none') {
      const ar = B.rng(b.seed | 0, 'alley-garage');
      if (ar() < type.alleyGarage) return { garage: 'alley', bays: ar() < 0.55 ? 2 : 1 };
      return null;
    }
    if (!type || !(type.driveway > 0) || B.character(type) || y.carport || y.garage === 'none') return null;
    if (!(type.fills || []).some((f) => f.use === 'residential')) return null;
    if (biome && (biome.garages === 0 || biome.id === 'northeast-colonial') && !y.garage) return null;
    const grand = type.id === 'mansion', share = type.garages || (grand ? { attached: 0.7, detached: 0.22 } : { attached: 0.25, detached: 0.08 });
    const rng = B.rng(b.seed | 0, 'garage'), t = rng(), u = rng();
    const kind = y.garage === 'attached' || y.garage === 'detached' ? y.garage : t < share.attached ? 'attached' : t < share.attached + share.detached ? 'detached' : null;
    if (!kind || (b.homePlan && kind === 'detached' && MB.homePlan.takes(type))) return null; // (one standing apart is placed with the yard: js/home-plan.js)
    // (type.garageBays: the shares of one, two and three cars wide, where a pack's houses differ)
    const gb = Array.isArray(type.garageBays) ? type.garageBays : null;
    if (gb) { const sum = gb.reduce((a, x) => a + x, 0) || 1; return { garage: kind, bays: u < gb[0] / sum ? 1 : u < (gb[0] + gb[1]) / sum ? 2 : 3 }; }
    return { garage: kind, bays: grand ? (u < 0.65 ? 2 : u < 0.88 ? 3 : 1) : u < 0.72 ? 1 : 2 };
  };

  // An estate house is not one deep box: it is a slim main block (one or two rooms deep, 9-11.5 m)
  // with wings, the way such houses grew. In the lot's frame, from u0 across bw wide and from v0
  // (the front) back up to D deep, a list of [u0, u1, v0, v1] rectangles whose union is the house:
  //   L      a wing back from one end          T      an ell back from the middle
  //   U      wings back from both ends         front  a pavilion standing forward of the middle
  //   step   the main block, and beside it a lower, shallower wing stepped back from the street
  //   bar    the main block alone, long and slim
  // Every corner is square, so the roof planner (B.roofPlan) roofs each wing with its own ridge.
  // A fifth entry `true` marks a lower wing (a floor less than the house: resolve r.massing):
  // the stepped side wing always, a wing or ell behind about half the time, never the pavilion.
  B.wingMassing = function (rng, u0, bw, v0, D) {
    const R = (a, b) => a + rng() * (b - a);
    const md = Math.min(D, R(9, 11.5)), u1 = u0 + bw, mid = u0 + bw / 2;
    if (bw < 14 || md < 7) return null;
    const back = Math.min(D, md + R(5, 11)); // how far back a wing reaches
    const deep = back > md + 3.5;
    const picks = [['L', deep ? 3 : 0], ['T', deep ? 2 : 0], ['U', deep && bw >= 20 ? 1.5 : 0], ['front', D >= md + 2.5 ? 2.5 : 0], ['step', 2.5], ['bar', 0.8]];
    let t = rng() * picks.reduce((s, p) => s + p[1], 0), kind = 'bar';
    for (const [k, w] of picks) if ((t -= w) < 0) { kind = k; break; }
    const left = rng() < 0.5;
    if (kind === 'L') {
      const ww = Math.min(bw * 0.45, R(7, 10));
      // a lower wing starts behind the main block; a full-height one runs on to the front
      const lo = rng() < 0.5, w0 = lo ? v0 + md - 0.5 : v0;
      return [[u0, u1, v0, v0 + md], left ? [u0, u0 + ww, w0, v0 + back, lo] : [u1 - ww, u1, w0, v0 + back, lo]];
    }
    if (kind === 'T') {
      const ww = Math.min(bw * 0.4, R(6.5, 9)), c = mid + (rng() - 0.5) * bw * 0.15;
      const lo = rng() < 0.5;
      return [[u0, u1, v0, v0 + md], [c - ww / 2, c + ww / 2, lo ? v0 + md - 0.5 : v0, v0 + back, lo]];
    }
    if (kind === 'U') {
      const ww = Math.min(bw * 0.3, R(6, 8)), b2 = Math.max(md + 3.5, back - R(0, 3));
      const lo = rng() < 0.5, w0 = lo ? v0 + md - 0.5 : v0;
      return [[u0, u1, v0, v0 + md], [u0, u0 + ww, w0, v0 + back, lo], [u1 - ww, u1, w0, left ? v0 + b2 : v0 + back, lo]];
    }
    if (kind === 'front') {
      // the main block set back, a pavilion forward of it; on a deep lot, an ell behind as well
      const p = Math.min(D - md, R(2.5, 4.5)), ww = Math.min(bw * 0.4, R(6, 9));
      const out = [[u0, u1, v0 + p, v0 + p + md], [mid - ww / 2, mid + ww / 2, v0, v0 + p + md]];
      if (D >= p + md + 5 && rng() < 0.45) {
        const ew = R(6, 8), eu = left ? u0 + R(1, 3) : u1 - R(1, 3) - ew;
        out.push([eu, eu + ew, v0 + p + md - 0.5, Math.min(v0 + D, v0 + p + md + R(4, 8)), true]);
      }
      return out;
    }
    if (kind === 'step') {
      // the main block takes 55-65% of the width; the wing beside it sits back 2.5-5 m and is
      // shallower, overlapping the main block by a metre so they join
      const mw = bw * R(0.55, 0.65), s = Math.min(D - 6.5, R(2.5, 5)), wd = Math.max(6.5, md - R(1, 3));
      if (s < 1.5) return [[u0, u1, v0, v0 + md]];
      return left
        ? [[u1 - mw, u1, v0, v0 + md], [u0, u1 - mw + 1, v0 + s, Math.min(v0 + D, v0 + s + wd), true]]
        : [[u0, u0 + mw, v0, v0 + md], [u0 + mw - 1, u1, v0 + s, Math.min(v0 + D, v0 + s + wd), true]];
    }
    return [[u0, u1, v0, v0 + md]];
  };

  // A design's footprint, turned so its front side faces the lot's street side and centred on
  // the lot (or pushed to a set distance from the front). Only ever rotated, never mirrored.
  B.placeDesign = function (design, lot, ov) {
    const pts = design.footprint || [];
    const n = pts.length;
    if (n < 3) return null;
    const f = lotFrame(lot);
    const fs = U.clamp(design.frontSide | 0, 0, n - 1);
    const a = pts[fs], b = pts[(fs + 1) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nd = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; // outward normal of the front side (outline runs anticlockwise)
    const pin = ov && ov.pin && typeof ov.pin.x === 'number' ? ov.pin : null;
    const ang = (pin ? pin.ang || 0 : Math.atan2(-f.v[1], -f.v[0]) - Math.atan2(nd[1], nd[0])) + (((ov && ov.rotation) || 0) * Math.PI) / 180;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const rot = pts.map((p) => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs]);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of rot) {
      const pu = p[0] * f.u[0] + p[1] * f.u[1], pv = p[0] * f.v[0] + p[1] * f.v[1];
      u0 = Math.min(u0, pu);
      u1 = Math.max(u1, pu);
      v0 = Math.min(v0, pv);
      v1 = Math.max(v1, pv);
    }
    const le = extent(lot.polygon, f);
    const du = (le.u0 + le.u1) / 2 - (u0 + u1) / 2;
    // (a design may carry its own distance back from the street: one with a parking lot in front)
    const sb = ov && ov.setback != null ? ov.setback : design.setback != null ? design.setback : null;
    const dv = sb != null ? le.v0 + sb - v0 : (le.v0 + le.v1) / 2 - (v0 + v1) / 2;
    // (a school with its grounds stands where the lot holds the most of them: js/campus-plan.js)
    const spot = !pin && sb == null && design.grounds === 'rest' && MB.restPlan && !((ov && ov.rotation) || 0) ? MB.restPlan.spot(lot, f, design) : !pin && sb == null && MB.campusPlan && MB.campusPlan.KINDS.includes(design.grounds) && !((ov && ov.rotation) || 0) ? MB.campusPlan.spot(lot, f, rot, MB.campusPlan.doorOf(rot, fs, B.sideRule(design, fs)), (design.sections || []).filter((s) => !s.buried).map((s) => (s.footprint || []).map((p) => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs])), design.grounds) : null;
    const tx = pin ? pin.x : spot ? spot[0] : f.a[0] + f.u[0] * du + f.v[0] * dv, ty = pin ? pin.y : spot ? spot[1] : f.a[1] + f.u[1] * du + f.v[1] * dv;
    const polygon = P.round(rot.map((p) => [p[0] + tx, p[1] + ty]));
    // A frame along the design's own front side, so the ridge follows the building, not the lot.
    const fa = polygon[fs], fb = polygon[(fs + 1) % n];
    const fl = Math.hypot(fb[0] - fa[0], fb[1] - fa[1]) || 1;
    const u = [(fb[0] - fa[0]) / fl, (fb[1] - fa[1]) / fl], v = [-u[1], u[0]];
    const frame = {
      a: fa, u, v,
      local: (p) => [(p[0] - fa[0]) * u[0] + (p[1] - fa[1]) * u[1], (p[0] - fa[0]) * v[0] + (p[1] - fa[1]) * v[1]],
      world: (pu, pv) => [fa[0] + u[0] * pu + v[0] * pv, fa[1] + u[1] * pu + v[1] * pv],
    };
    const e = extent(polygon, frame);
    const area = Math.abs(P.area(polygon)), w = e.u1 - e.u0, d = e.v1 - e.v0;
    return { polygon, area, w, d, ext: e, frame, irregular: n !== 4, front: [-v[0], -v[1]], xf: (p) => [p[0] * cs - p[1] * sn + tx, p[0] * sn + p[1] * cs + ty] };
  };
  // A placed outline moved by (dx, dy): its polygon, frame, design transform and house parts.
  function shiftFp(fp, dx, dy) {
    const mv = (p) => [U.r2(p[0] + dx), U.r2(p[1] + dy)], f = fp.frame;
    const out = Object.assign({}, fp, { polygon: fp.polygon.map(mv) });
    if (f) out.frame = Object.assign({}, f, { a: mv(f.a), local: (p) => f.local([p[0] - dx, p[1] - dy]), world: (pu, pv) => mv(f.world(pu, pv)) });
    if (fp.xf) out.xf = (p) => mv(fp.xf(p));
    if (fp.parts) out.parts = { main: fp.parts.main.map(mv), low: fp.parts.low.map((l) => Object.assign({}, l, { poly: l.poly.map(mv) })) };
    if (fp.garage && fp.garage.polygon) out.garage = Object.assign({}, fp.garage, { polygon: fp.garage.polygon.map(mv) });
    if (fp.bowDoor) out.bowDoor = mv(fp.bowDoor);
    return out;
  }
  B.SCALE_MIN = 0.25;
  B.SCALE_MAX = 4;
  // An outline with the measurements roofs are worked out from, its frame along side `fs`.
  B.framed = function (polygon, fs) {
    const n = polygon.length, fa = polygon[fs % n], fb = polygon[(fs + 1) % n];
    const fl = Math.hypot(fb[0] - fa[0], fb[1] - fa[1]) || 1;
    const u = [(fb[0] - fa[0]) / fl, (fb[1] - fa[1]) / fl], v = [-u[1], u[0]];
    const frame = {
      a: fa, u, v,
      local: (p) => [(p[0] - fa[0]) * u[0] + (p[1] - fa[1]) * u[1], (p[0] - fa[0]) * v[0] + (p[1] - fa[1]) * v[1]],
      world: (pu, pv) => [fa[0] + u[0] * pu + v[0] * pv, fa[1] + u[1] * pu + v[1] * pv],
    };
    const e = extent(polygon, frame);
    return { polygon, area: Math.abs(P.area(polygon)), w: e.u1 - e.u0, d: e.v1 - e.v0, ext: e, frame, irregular: n !== 4 };
  };
  // A design is its main part plus any number of sections: each has its own outline, floors and
  // roof, and stands on the ground or on top of another part (section.on: '' ground, 'main', or a
  // section id). How high each one starts, in metres above the ground.
  // A design part may be built as something other than walls and floors (designer.js): 'shelter'
  // (an open roof on posts, with `benches`) or 'light-tower' (a skeletal iron light tower,
  // `towerHeight` metres to the top of the lantern) or 'antler-arch' (an arch of piled elk antlers
  // over a walk, as at the corners of Jackson's Town Square, `archHeight` metres high). All stand one
  // storey; the 3D view builds them.
  B.STRUCTURES = [['', 'Walls, floors and roof'], ['shelter', 'Open shelter (roof on posts)'], ['porch', 'Covered porch (deck, railing and roof)'], ['signal-mast', 'Signal mast with flags'], ['light-tower', 'Skeletal light tower'], ['antler-arch', 'Antler arch'], ['obelisk', 'Obelisk'], ['colonnade', 'Colonnade on a podium'], ['water-tower', 'Water tower on legs'], ['lookout', 'Fire lookout on a timber tower'], ['lattice-tower', 'Lattice broadcast tower'], ['torii', 'Torii gate'], ['temple-gate', 'Temple gate with a great lantern'], ['ishigaki', 'Battered stone castle wall'], ['gusuku-wall', 'Curving gusuku castle wall'], ['arch-gate', 'Stone arched gate'], ['lighthouse', 'Lighthouse'], ['ferris-wheel', 'Ferris wheel'], ['yubatake', 'Hot-water field (timber troughs)'], ['fire-ladder', 'Fire-watch ladder with a bell'], ['stone-steps', 'Flight of stone steps (rising from the front)'], ['stone-lantern', 'Stone lantern'], ['komainu', 'Guardian dog on a pedestal'], ['tetrapods', 'Bank of tetrapods']];
  B.BENCHES = [['none', 'None'], ['facing', 'One row, facing the front'], ['facing-back', 'One row, facing the back'], ['back-to-back', 'Back to back, facing out'], ['facing-in', 'Along both sides, facing in'], ['picnic', 'Two benches and a picnic table']];
  function structureOf(o, part) {
    o.structure = part.structure;
    o.floors = 1;
    if (part.structure === 'light-tower') o.height = U.clamp(part.towerHeight || 32, 12, 80);
    else if (part.structure === 'antler-arch') o.height = U.clamp(part.archHeight || 5.5, 3, 9);
    else if (part.structure === 'obelisk') o.height = U.clamp(part.obeliskHeight || 40, 8, 130);
    else if (part.structure === 'colonnade') o.height = U.clamp(part.colonnadeHeight || 14, 6, 30);
    else if (part.structure === 'water-tower') o.height = U.clamp(part.tankHeight || 36, 14, 60);
    else if (part.structure === 'lookout') o.height = U.clamp(part.towerHeight || 22, 10, 40);
    // Tokyo (phase 6): a red-and-white lattice broadcast tower `towerHeight` metres to its antenna tip
    else if (part.structure === 'lattice-tower') o.height = U.clamp(part.towerHeight || 160, 60, 260);
    // a torii, a two-storey temple gate and a castle's battered stone base: as high as the part's floor height
    else if (part.structure === 'torii') o.height = U.clamp(part.floorHeight || 10, 3, 20);
    else if (part.structure === 'temple-gate') o.height = U.clamp(part.floorHeight || 20, 10, 28);
    else if (part.structure === 'ishigaki') o.height = U.clamp(part.floorHeight || 10, 2, 24);
    // Okinawa (phase 6): a gusuku wall, an arched gate, a lighthouse, a Ferris wheel: as high as the part's floor height
    else if (part.structure === 'gusuku-wall') o.height = U.clamp(part.floorHeight || 7, 2, 16);
    else if (part.structure === 'arch-gate') o.height = U.clamp(part.floorHeight || 6, 4.5, 12);
    else if (part.structure === 'lighthouse') o.height = U.clamp(part.floorHeight || 24, 10, 60);
    else if (part.structure === 'ferris-wheel') o.height = U.clamp(part.floorHeight || 60, 12, 120);
    // rural Japan (phase 7): a hot-water field (its height the rail's, the troughs under it) and a
    // fire-watch ladder (to the tip of its hat)
    else if (part.structure === 'yubatake') o.height = U.clamp(part.floorHeight || 1.6, 1, 3);
    else if (part.structure === 'fire-ladder') o.height = U.clamp(part.floorHeight || 12, 6, 20);
    // and a flight of stone steps up to the part's floor height (a shrine's steps up to its terrace)
    else if (part.structure === 'stone-steps') o.height = U.clamp(part.floorHeight || 2, 0.3, 12);
    // a stone lantern (a shrine's or a garden's: tōrō), to the tip of its finial
    else if (part.structure === 'stone-lantern') o.height = U.clamp(part.floorHeight || 2, 0.8, 4);
    // a guardian dog (komainu) on its pedestal, to the top of its head
    else if (part.structure === 'komainu') o.height = U.clamp(part.floorHeight || 1.5, 0.8, 3);
    // a bank of tetrapods piled along a breakwater, to the top of the pile
    else if (part.structure === 'tetrapods') o.height = U.clamp(part.floorHeight || 2, 1, 4);
    else if (part.structure === 'signal-mast') o.height = U.clamp(part.floorHeight || 16, 8, 30);
    else {
      if (part.stepsAt) o.stepsAt = U.clone(part.stepsAt); // (a covered porch's flights of steps)
      o.height = Math.round((part.floorHeight || o.floorHeight || 3) * 10) / 10;
      o.benches = part.benches || 'none';
      if (part.postColor) o.postColor = part.postColor; // (an open shelter's posts and frame: a rest hut's dark timber)
    }
  }
  B.sectionBase = function (design, sec, seen) {
    if (!sec || !sec.on) return 0;
    seen = seen || new Set();
    if (seen.has(sec.id)) return 0;
    seen.add(sec.id);
    const under = sec.on === 'main' ? design : (design.sections || []).find((x) => x.id === sec.on);
    if (!under) return 0;
    return (under === design ? 0 : B.sectionBase(design, under, seen)) + (under.floors || 1) * (under.floorHeight || 3.5);
  };
  // An outline drawn by hand or traced from a real building: used exactly as drawn. Its frame
  // runs along its own longest wall (so roofs follow the building, not the lot), turned so the
  // front is the side nearest the lot's street side.
  B.customFootprint = function (ring, lot) {
    const polygon = P.round(ring), n = polygon.length;
    if (n < 3) return null;
    let a = polygon[0], b = polygon[1], best = -1;
    for (let i = 0; i < n; i++) {
      const p = polygon[i], q = polygon[(i + 1) % n], l = G.dist(p[0], p[1], q[0], q[1]);
      if (l > best) {
        best = l;
        a = p;
        b = q;
      }
    }
    const l = best || 1, e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const c = P.centroid(polygon);
    let want = null;
    if (lot && lot.front && lot.front.length === 2) want = [(lot.front[0][0] + lot.front[1][0]) / 2 - c[0], (lot.front[0][1] + lot.front[1][1]) / 2 - c[1]];
    let front = [-e[1], e[0]];
    if (want) {
      let bd = -Infinity;
      for (const d of [[e[0], e[1]], [-e[0], -e[1]], [-e[1], e[0]], [e[1], -e[0]]]) {
        const dot = d[0] * want[0] + d[1] * want[1];
        if (dot > bd) {
          bd = dot;
          front = d;
        }
      }
    }
    const v = [-front[0], -front[1]], u = [v[1], -v[0]], o = polygon[0];
    const frame = {
      a: o, u, v,
      local: (p) => [(p[0] - o[0]) * u[0] + (p[1] - o[1]) * u[1], (p[0] - o[0]) * v[0] + (p[1] - o[1]) * v[1]],
      world: (pu, pv) => [o[0] + u[0] * pu + v[0] * pv, o[1] + u[1] * pu + v[1] * pv],
    };
    const ex = extent(polygon, frame);
    return { polygon, area: Math.abs(P.area(polygon)), w: ex.u1 - ex.u0, d: ex.v1 - ex.v0, ext: ex, frame, irregular: n !== 4, custom: true };
  };
  // Kinds of door a designed building can have. w, h: the size a new one is given, metres.
  // role: how the 3D view paints it (see windowDetail): 2 plain, 2.2 panelled, 2.4 panelled pair,
  // 2.6 sectional garage door, 2.8 roll-up shutter, 1.5 glass, 1.75 pair of glass doors.
  // color: its own colour, or null to take the building's trim colour. car: not a way in on foot.
  B.DOORS = {
    painted: { name: 'Painted door', w: 1.1, h: 2.3, role: 2.2, color: null },
    wood: { name: 'Wood door', w: 1.0, h: 2.2, role: 2.2, color: '#7a5234' },
    metal: { name: 'Metal door', w: 1.0, h: 2.2, role: 2, color: '#8a9097' },
    glass: { name: 'Glass door', w: 1.0, h: 2.2, role: 1.5, color: null },
    'double-painted': { name: 'Double doors, painted', w: 1.8, h: 2.3, role: 2.4, color: null },
    'double-wood': { name: 'Double doors, wood', w: 1.8, h: 2.3, role: 2.4, color: '#7a5234' },
    'double-metal': { name: 'Double doors, metal', w: 1.8, h: 2.2, role: 2.4, color: '#8a9097' },
    'double-glass': { name: 'Double doors, glass', w: 1.9, h: 2.3, role: 1.75, color: null },
    garage: { name: 'Garage door (one car)', w: 2.7, h: 2.2, role: 2.6, color: '#e8e6df', car: true },
    'garage-double': { name: 'Garage door (two cars)', w: 4.9, h: 2.2, role: 2.6, color: '#e8e6df', car: true },
    'garage-wood': { name: 'Garage door, wood', w: 2.7, h: 2.2, role: 2.6, color: '#7a5234', car: true },
    rollup: { name: 'Roll-up shutter (metal)', w: 3.6, h: 3.6, role: 2.8, color: '#9aa0a6', car: true },
    engine: { name: 'Engine bay door (fire station)', w: 3.8, h: 4.2, role: 2.6, color: '#a8302a', car: true },
    hangar: { name: 'Hangar door (sliding)', w: 14, h: 5, role: 2.8, color: '#b4babb', car: true },
    'truck-bay': { name: 'Truck bay door', w: 4, h: 4.3, role: 2.6, color: '#c9ccc8', car: true },
  };
  B.DOOR_LIST = Object.keys(B.DOORS).map((id) => [id, B.DOORS[id].name]);
  B.doorType = (id) => B.DOORS[id] || B.DOORS.painted;
  // One facade rule per side of a design, defaults filled in.
  B.sideRule = function (design, side) {
    const r = (design.facadeRules || []).find((x) => x.side === side) || {};
    // openings: doors and windows placed by hand on this side, in place of the automatic rows
    // bulge: metres the middle of a curved side stands out from the straight line (curved walls, below)
    return { windows: r.windows !== false, windowStyle: r.windowStyle || null, spacing: r.spacing || null, door: r.door == null ? null : r.door, doorType: B.DOORS[r.doorType] ? r.doorType : null, openings: Array.isArray(r.openings) ? r.openings : null, bulge: +r.bulge || 0 };
  };

  // ---- curved walls ------------------------------------------------------------------------
  // A side of a design's outline may bow out as an arc: its facade rule's `bulge`, the metres the
  // middle of the wall stands out from the straight line between its corners (negative bends it
  // in; at most half the side's length, a half circle). The designer draws the arc; everything
  // else (the 3D view, roofs, the export) gets the curve as short straight facets, from
  // B.flatDesign, with the wall's doors and windows shared out along them.
  B.arcOf = function (a, b, s) {
    const dx = b[0] - a[0], dy = b[1] - a[1], c = Math.hypot(dx, dy);
    if (!s || c < 0.05) return null;
    s = U.clamp(s, -c / 2, c / 2);
    const nx = dy / c, ny = -dx / c; // outward, on an anticlockwise outline
    const R = (c * c / 4 + s * s) / (2 * Math.abs(s)), sg = Math.sign(s);
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], P = [mid[0] + nx * s, mid[1] + ny * s];
    const C = [mid[0] + nx * (s - sg * R), mid[1] + ny * (s - sg * R)];
    const th = 2 * Math.atan2(c / 2, R - Math.abs(s)), a0 = Math.atan2(a[1] - C[1], a[0] - C[0]);
    // round the way that passes through the bulge
    const dir = (a[0] - C[0]) * (P[1] - C[1]) - (a[1] - C[1]) * (P[0] - C[0]) > 0 ? 1 : -1;
    return { C, R, a0, th, dir, len: R * th, s };
  };
  // the point t (0 to 1) of the way along an arc
  B.arcAt = (arc, t) => [arc.C[0] + arc.R * Math.cos(arc.a0 + arc.dir * arc.th * t), arc.C[1] + arc.R * Math.sin(arc.a0 + arc.dir * arc.th * t)];
  // how many facets a curve is built of: at most 10 degrees and about 2.4 m each, and none under
  // 1.2 m (room for a window on each) unless the curve is shorter than 2.4 m: it still has two
  B.arcFacets = (arc) => (arc ? U.clamp(Math.max(Math.ceil(arc.th / (Math.PI / 18)), Math.ceil(arc.len / 2.4)), 2, Math.max(2, Math.min(72, Math.floor(arc.len / 1.2)))) : 1);
  B.sideArc = function (p, i) {
    const n = p.footprint.length, r = (p.facadeRules || []).find((x) => x.side === i);
    return r && +r.bulge ? B.arcOf(p.footprint[i], p.footprint[(i + 1) % n], +r.bulge) : null;
  };
  // a side's length: along the curve when it is curved
  B.sideLength = function (p, i) {
    const arc = B.sideArc(p, i), a = p.footprint[i], b = p.footprint[(i + 1) % p.footprint.length];
    return arc ? arc.len : Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  // The outline with its curves as facets: the points, and for each side [its first facet, how many]
  B.flatOutline = function (p) {
    const pts = [], map = [], n = p.footprint.length;
    for (let i = 0; i < n; i++) {
      const arc = B.sideArc(p, i), m = B.arcFacets(arc);
      map.push([pts.length, m]);
      pts.push(p.footprint[i]);
      for (let j = 1; j < m; j++) pts.push(B.arcAt(arc, j / m).map((v) => Math.round(v * 100) / 100));
    }
    return { pts, map };
  };
  // A curved wall's even rows: a window on every few facets (as near the spacing as the facets
  // allow, centred along the wall) and the door on the facet its place falls on.
  B.arcRows = function (rule, m, len, spacing) {
    const fl = len / m, k = Math.max(1, Math.round((spacing || 3) / fl)), count = Math.floor((m - 1) / k) + 1, off = Math.floor((m - 1 - (count - 1) * k) / 2);
    const win = new Set();
    if (rule.windows) for (let c = 0; c < count; c++) win.add(off + c * k);
    return { fl, win, door: rule.door == null ? -1 : U.clamp(Math.floor(rule.door * m), 0, m - 1) };
  };
  B.arcSpacing = (design, rule) => {
    const spec = ((MB.view3d && MB.view3d.WINDOWS) || {})[rule.windowStyle || design.windowStyle];
    return rule.spacing || (spec ? spec[2] : 3);
  };
  // A design with every curved side made into facets, each facet with its own rule; a design
  // without curves comes back as it is.
  B.flatDesign = function (d) {
    const curved = (p) => (p.facadeRules || []).some((r) => +r.bulge);
    if (!d || ![d, ...(d.sections || [])].some(curved)) return d;
    const flatPart = (p, main) => {
      if (!curved(p)) return p;
      const { pts, map } = B.flatOutline(p), rules = [];
      p.footprint.forEach((_, i) => {
        const raw = (p.facadeRules || []).find((x) => x.side === i), [k, m] = map[i];
        if (m === 1) {
          if (raw) {
            const o = Object.assign({}, raw, { side: k });
            delete o.bulge;
            if (Object.keys(o).length > 1) rules.push(o);
          }
          return;
        }
        const rule = B.sideRule(p, i), arc = B.sideArc(p, i), fl = arc.len / m;
        const fc = Math.hypot(pts[(k + 1) % pts.length][0] - pts[k][0], pts[(k + 1) % pts.length][1] - pts[k][1]); // one facet, corner to corner
        const base = {};
        if (rule.windowStyle) base.windowStyle = rule.windowStyle;
        if (rule.doorType) base.doorType = rule.doorType;
        if (rule.openings) {
          // placed by hand: each on the facet its middle is on, kept within it
          const per = Array.from({ length: m }, () => []);
          for (const o of rule.openings) {
            const j = U.clamp(Math.floor(o.x / fl), 0, m - 1), w = Math.max(0.4, Math.min(o.w, fc - 0.3));
            per[j].push(Object.assign({}, o, { w, x: U.clamp((o.x - j * fl) * (fc / fl), w / 2 + 0.15, Math.max(w / 2 + 0.15, fc - w / 2 - 0.15)) }));
          }
          per.forEach((list, j) => rules.push(Object.assign({ side: k + j, openings: list }, base)));
        } else {
          const rows = B.arcRows(rule, m, arc.len, B.arcSpacing(d, rule));
          for (let j = 0; j < m; j++) {
            const o = Object.assign({ side: k + j, spacing: Math.round(fc * 980) / 1000 }, base); // (one window in the middle of the facet)
            if (!rows.win.has(j)) o.windows = false;
            if (j === rows.door) o.door = 0.5;
            rules.push(o);
          }
        }
      });
      // (_curved: a pitched roof over a wall curved IN would crumple on the facets: such a part is
      // left flat; one only bowed out keeps the roof asked for)
      const out = Object.assign({}, p, { footprint: pts, facadeRules: rules, _curved: (p.facadeRules || []).some((r) => +r.bulge < 0) });
      if (main) {
        const f = map[U.clamp(d.frontSide | 0, 0, map.length - 1)];
        out.frontSide = f[0] + Math.floor(f[1] / 2);
      }
      return out;
    };
    return Object.assign({}, flatPart(d, true), { sections: (d.sections || []).map((x) => flatPart(x, false)) });
  };

  // ---- resolving a building's look ---------------------------------------------------------

  // Options a property can take: the biome's weighted list narrowed to what the type allows.
  function options(biomeList, typeAllowed, fallback) {
    let list = biomeList || [];
    if (typeAllowed && typeAllowed.length) {
      const overlap = list.filter((o) => typeAllowed.includes(o.v));
      list = overlap.length ? overlap : typeAllowed.map((v) => ({ v, w: 1 }));
    }
    return list.length ? list : [{ v: fallback, w: 1 }];
  }

  // ---- roofs on any outline ------------------------------------------------------------------

  B.flatRoof = (roof) => roof === 'flat' || roof === 'parapet';
  const shortSide = (q) => Math.min(G.dist(q[0][0], q[0][1], q[1][0], q[1][1]), G.dist(q[1][0], q[1][1], q[2][0], q[2][1]));
  // The ridge of a four-cornered section: along its long axis, pulled in from the ends for hipped roofs.
  function ridgeOf(q, roof, along) {
    const e0 = G.dist(q[0][0], q[0][1], q[1][0], q[1][1]), e1 = G.dist(q[1][0], q[1][1], q[2][0], q[2][1]);
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // the ridge joins the midpoints of the two short sides; or (along: a direction [x, y], the eaves
    // to the street, type.eavesFront) the pair that puts it most nearly along that direction
    let long = e0 >= e1;
    if (along) {
      const d0 = [q[1][0] - q[0][0], q[1][1] - q[0][1]], c0 = Math.abs(d0[0] * along[0] + d0[1] * along[1]) / (e0 || 1);
      const d1 = [q[2][0] - q[1][0], q[2][1] - q[1][1]], c1 = Math.abs(d1[0] * along[0] + d1[1] * along[1]) / (e1 || 1);
      long = c0 >= c1;
    }
    const [a, b] = long ? [mid(q[1], q[2]), mid(q[3], q[0])] : [mid(q[0], q[1]), mid(q[2], q[3])];
    const len = G.dist(a[0], a[1], b[0], b[1]) || 1, span = Math.min(e0, e1);
    const inset = roof === 'pyramid' ? len / 2 : roof === 'hip' || roof === 'mansard' ? Math.min(span / 2, len / 2) : 0;
    const t = inset / len;
    return P.round([[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t]]);
  }
  // How a pitched roof can sit on a footprint: {kind:'quad'} for four corners, {kind:'wings',
  // parts} for L, T, U and other right-angled outlines (one rectangle per wing, largest first),
  // {kind:'tent'} for any other outline without dents, or null when only a flat roof will do.
  // A skin roof: over an outline with dents and odd angles, every wall carries a slope that climbs
  // inwards `rise` metres per metre, up to `depth` metres in; wider parts end in a flat deck.
  B.SKIN = { step: 0.75, steps: 8, rise: 0.5 };
  B.roofPlan = function (fp) {
    const poly = fp.polygon, n = poly.length, f = fp.frame;
    if (n < 3) return null;
    if (n === 4) {
      // a four-cornered outline with a dent (an arrowhead) cannot carry a ridge
      let sign = 0, convex = true;
      for (let i = 0; i < 4 && convex; i++) {
        const a = poly[i], c = poly[(i + 1) % 4], e = poly[(i + 2) % 4];
        const cr = (c[0] - a[0]) * (e[1] - c[1]) - (c[1] - a[1]) * (e[0] - c[0]);
        if (Math.abs(cr) < 1e-6) continue;
        if (sign && Math.sign(cr) !== sign) convex = false;
        sign = Math.sign(cr);
      }
      return convex ? { kind: 'quad' } : { kind: 'skin' };
    }
    const loc = poly.map((p) => [(p[0] - f.a[0]) * f.u[0] + (p[1] - f.a[1]) * f.u[1], (p[0] - f.a[0]) * f.v[0] + (p[1] - f.a[1]) * f.v[1]]);
    let square = true;
    for (let i = 0; i < n && square; i++) {
      const a = loc[i], b = loc[(i + 1) % n];
      if (Math.abs(a[0] - b[0]) > 0.15 && Math.abs(a[1] - b[1]) > 0.15) square = false;
    }
    if (square) {
      const axis = (k) => {
        const out = [];
        for (const v of loc.map((p) => p[k]).sort((x, y) => x - y)) if (!out.length || v - out[out.length - 1] > 0.2) out.push(v);
        return out;
      };
      const xs = axis(0), ys = axis(1), nx = xs.length - 1, ny = ys.length - 1;
      if (nx >= 1 && ny >= 1 && nx <= 9 && ny <= 9) {
        const inside = [];
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) inside[i * ny + j] = G.pointInPoly(loc, (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2);
        const full = (i0, i1, j0, j1) => {
          if (i0 < 0 || j0 < 0 || i1 > nx || j1 > ny) return false;
          for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) if (!inside[i * ny + j]) return false;
          return true;
        };
        // every rectangle that cannot grow any further
        const rects = [];
        for (let i0 = 0; i0 < nx; i0++) for (let i1 = i0 + 1; i1 <= nx; i1++) for (let j0 = 0; j0 < ny; j0++) for (let j1 = j0 + 1; j1 <= ny; j1++) {
          if (!full(i0, i1, j0, j1)) continue;
          if (full(i0 - 1, i1, j0, j1) || full(i0, i1 + 1, j0, j1) || full(i0, i1, j0 - 1, j1) || full(i0, i1, j0, j1 + 1)) continue;
          rects.push({ i0, i1, j0, j1, area: (xs[i1] - xs[i0]) * (ys[j1] - ys[j0]) });
        }
        rects.sort((a, b) => b.area - a.area);
        const covered = [], parts = [], kept = [];
        for (const rc of rects) {
          let fresh = false;
          for (let i = rc.i0; i < rc.i1; i++) for (let j = rc.j0; j < rc.j1; j++) if (!covered[i * ny + j]) fresh = true;
          if (!fresh) continue;
          for (let i = rc.i0; i < rc.i1; i++) for (let j = rc.j0; j < rc.j1; j++) covered[i * ny + j] = true;
          const w = (u, v) => [f.a[0] + f.u[0] * u + f.v[0] * v, f.a[1] + f.u[1] * u + f.v[1] * v];
          // A wing's largest rectangle runs on through the block it joins, out to that block's far
          // wall, where its gable and eaves then stood out through the wall and the roof. Stop it
          // at the middle of the block instead: its ridge dies into the main roof there.
          let x0 = xs[rc.i0], x1 = xs[rc.i1], y0 = ys[rc.j0], y1 = ys[rc.j1];
          for (const e of kept) {
            const inX = x0 >= e.x0 - 0.05 && x1 <= e.x1 + 0.05, inY = y0 >= e.y0 - 0.05 && y1 <= e.y1 + 0.05;
            const oy = Math.min(y1, e.y1) - Math.max(y0, e.y0), ox = Math.min(x1, e.x1) - Math.max(x0, e.x0);
            if (inX && oy > 0.1) {
              const mid = (e.y0 + e.y1) / 2;
              if (y0 < e.y0 - 0.05 && y1 <= e.y1 + 0.05 && y1 > mid) y1 = mid;
              else if (y1 > e.y1 + 0.05 && y0 >= e.y0 - 0.05 && y0 < mid) y0 = mid;
            } else if (inY && ox > 0.1) {
              const mid = (e.x0 + e.x1) / 2;
              if (x0 < e.x0 - 0.05 && x1 <= e.x1 + 0.05 && x1 > mid) x1 = mid;
              else if (x1 > e.x1 + 0.05 && x0 >= e.x0 - 0.05 && x0 < mid) x0 = mid;
            }
          }
          kept.push({ x0, x1, y0, y1 });
          parts.push([w(x0, y0), w(x1, y0), w(x1, y1), w(x0, y1)]);
        }
        if (parts.length === 1) return { kind: 'quad' };
        if (parts.length > 1 && parts.length <= 6) return { kind: 'wings', parts };
      }
    }
    // no dents: every turn goes the same way
    let sign = 0;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], c = poly[(i + 2) % n];
      const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cr) < 0.05) continue;
      if (sign && Math.sign(cr) !== sign) return { kind: 'skin' }; // dents: the roof slopes in from every wall (see SKIN)
      sign = Math.sign(cr);
    }
    return { kind: 'tent' };
  };

  // the walls a kit type (COMMERCIAL_KIT_PLAN.md) builds in, in one regional pack
  const KIT_NEUTRAL = ['concrete', 'glass', 'metal-panel'];
  const kitWalls = (type, biome) => {
    // (a regional wall weighs as much as the pack leans on it: the Southwest's stucco 5, its brick veneer 1.5)
    const bw = biome.wallMaterials || [], top = Math.max(1, ...bw.map((o) => o.w || 1)), wOf = (v) => (bw.find((o) => o.v === v) || {}).w;
    return (type.wallMaterials || []).filter((v) => KIT_NEUTRAL.includes(v) || wOf(v)).map((v) => ({ v, w: wOf(v) ? 1 + (4 * wOf(v)) / top : 1 }));
  };
  B.kitWalls = kitWalls;
  // The build of the app that worked a building's look out (r.made, this file's ?v= stamp). A look made
  // by another build is never worked out afresh for an edit: see B.edited.
  const made = () => (MB.lotBake ? MB.lotBake.made : null);
  // An edit to a placed building changes what was edited and nothing else (ROOMS_AND_FOUNDRY_PREP_PLAN.md
  // 0b). old: its look as placed; was and now: what today's code makes of it before the edit and after.
  // Where was and now agree, the edit did not touch it, and the look as placed stays. The parts of its
  // shape (outline, roof lines, sections, shops...) fit each other, so they are kept or taken together.
  const OWN = ['biome', 'wallMaterial', 'wallColor', 'roofMaterial', 'roofColor', 'roofSkin', 'trimColor', 'windowStyle', 'sunScreen', 'shutters', 'shutterColor', 'foundation', 'piers', 'trade', 'venue', 'features', 'made'];
  // set: the building's own settings (b.overrides), which always hold.
  B.edited = function (old, was, now, set) {
    const eq = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
    const same = (k) => eq(was[k], now[k]) && !(set && set[k] != null && !eq(old[k], now[k]));
    const out = {}, keys = [...new Set([...Object.keys(old), ...Object.keys(now)])];
    const put = (k, v) => { if (v !== undefined) out[k] = v; };
    const shape = keys.concat(Object.keys(was)).some((k) => !OWN.includes(k) && !same(k));
    for (const k of keys) {
      if (k === 'made') put(k, old[k]);
      else if (!OWN.includes(k)) put(k, shape ? now[k] : old[k]);
      else if (same(k)) put(k, old[k]);
      else if (k === 'features' && Array.isArray(old[k]) && Array.isArray(was[k]) && Array.isArray(now[k])) put(k, old[k].filter((f) => now[k].includes(f) || !was[k].includes(f)).concat(now[k].filter((f) => !was[k].includes(f) && !old[k].includes(f))));
      else put(k, now[k]);
    }
    return out;
  };
  // Drawn again by this version of the app (js/shape-bake.js: a placed building keeps the shape it was
  // drawn with): the same building, its look, rooms and lot untouched. Every building of the map without
  // a list.
  B.redraw = function (list) {
    const v = MB.lotBake.made, old = (list || D.list(BUILD)).filter((b) => MB.shapeBake.isOld(b));
    if (old.length) D.transact(old.length === 1 ? 'Redraw building' : `Redraw ${old.length} buildings`, () => old.forEach((b) => D.update(BUILD, b.id, { redraw: v })));
    return old.length;
  };
  // The way up to the flats over a shop (APARTMENTS_PLAN.md): a strip of the front with a street door of its
  // own and a straight stair behind it, resolved.stair = {x (m along the front wall to the strip), w, k (the
  // shops before it), h (the width of the hall beside it upstairs, where a floor is above)}, or null where it can't be; the shops share the rest of the front (B.shopSpans).
  // Kept as placed: a building from before there were any (no `stair` at all) has none until it is
  // rolled again.
  B.UPSTAIRS = ['northeast-colonial-shop', 'nec-village-row', 'nec-tavern'];
  B.stairOf = function (b, r) {
    const V3 = MB.view3d, Fl = MB.flats;
    if (!V3 || !V3.frontBays || !Fl || r.floors < 2 || !r.footprint || r.footprint.length !== 4 || r.massing || r.sections) return null;
    const E = 0.25, f = V3.frontBays(Object.assign({}, b, { resolved: r }));
    if (!f) return null;
    const wins = f.cols.map((c) => ({ wall: 'front', a: c - f.ww / 2 - E, b: c + f.ww / 2 - E })), n = r.shops ? r.shops.length : 1, W = f.len - 2 * E;
    const s = Fl.spot({ W, D: f.depth - 2 * E, fh: r.floorHeight || (B.type(b.buildingType) || {}).floorHeight || 3.6, floors: r.floors, shops: n, seed: B.hash('stair|' + b.seed) >>> 0, wins: Array.from({ length: r.floors - 1 }, () => wins) });
    if (!s) return null;
    const at = s.x + E, k = Math.round(((at + Fl.BAND / 2) / f.len) * n);
    return { x: +at.toFixed(3), w: +Fl.BAND.toFixed(3), k: n > 1 ? Math.max(1, Math.min(n - 1, k)) : at < 1 ? 0 : 1, h: s.h };
  };
  // each shop's stretch of a front len long, [from, to]: equal shares, less the stair's strip
  B.shopSpans = function (r, len) {
    if (r.spans) return r.spans; // (a gas station's store and its garage: js/fuel-plan.js)
    const n = r.shops && r.shops.length ? r.shops.length : 1, s = r.stair, out = [];
    for (let k = 0; k < n; k++) {
      if (!s) out.push([(k * len) / n, ((k + 1) * len) / n]);
      else if (k < s.k) out.push([(k * s.x) / s.k, ((k + 1) * s.x) / s.k]);
      else { const a = s.x + s.w, u = (len - a) / (n - s.k); out.push([a + (k - s.k) * u, a + (k - s.k + 1) * u]); }
    }
    return out;
  };
  // where the walls round the stair meet the outside walls upstairs, by upper floor (0 the first over the
  // shops): {x: [m along the front], y: [m in from it, on the side wall the stair stands against]}
  B.stairLines = function (r, len, depth, fh) {
    const s = r.stair, E = 0.25, C = s && MB.flats.core({ W: len - 2 * E, D: depth - 2 * E, fh, floors: r.floors, x0: s.x - E, hall: s.h });
    if (!C) return [];
    return C.floors.map((f) => ({ x: [f.x0, f.x1].filter((x) => x > 0.1 && x < C.W - 0.1).map((x) => x + E), y: (f.top ? [C.stair.yF, C.stair.yL] : [C.stair.yL]).map((y) => y + E), side: C.stair.x0 < 0.1 ? 'start' : C.stair.x1 > C.W - 0.1 ? 'end' : null }));
  };
  // (an edited building's stair: where it stood while it still fits, none where it had none)
  const keepStair = (old, now) => {
    if (!old || !now) return now;
    if (!('stair' in old)) { delete now.stair; return now; }
    const s = old.stair, q = now.stair, N = (r) => (r.shops ? r.shops.length : 1), F = (r) => { const p = r.footprint; return p && p.length === 4 ? [0, 1].map((i) => Math.round(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) * 20)).join() : ''; };
    if (s && q && N(old) === N(now) && F(old) === F(now)) now.stair = s;
    return now;
  };
  // (an edit to these makes it another building: rolled again, moved to another pack or design)
  const ANOTHER = ['seed', 'buildingType', 'designId'];
  B.resolve = function (b) {
    const lot = D.get(LOTS, b.lot);
    if (!lot) return null;
    return B.resolveWith(b, lot, B.design(b.designId));
  };
  // What a building type is built as (see defaults.js): the type's own setting, or the built-in one for its id.
  const CHARACTER_BY_ID = { 'corner-shop': 'shop', 'strip-retail': 'strip', 'gas-station': 'gas', 'office-low-rise': 'office', 'office-tower': 'office', warehouse: 'warehouse', workshop: 'workshop', factory: 'factory', 'distribution-center': 'warehouse', 'fast-food': 'fastfood', 'donut-shop': 'donut', 'convenience-store': 'convenience', bank: 'bank', 'northeast-colonial-shop': 'shop', 'northeast-colonial-bank': 'bankhall', pharmacy: 'pharmacy', restaurant: 'restaurant', hotel: 'hotel', 'parking-garage': 'garage', 'civic-school': 'school', 'civic-town-hall': 'hall', 'civic-church': 'church', 'civic-fire-station': 'firehouse', 'civic-police-station': 'police', 'civic-hospital': 'hospital' };
  B.PADS = ['strip', 'plaza', 'mall', 'apartments', 'townhomes', 'walkup', 'gas', 'fastfood', 'donut', 'convenience', 'bank', 'pharmacy', 'bigbox', 'restaurant', 'shack', 'hotel', 'police', 'hospital', 'firehouse', 'clubhouse', 'yachtclub', 'carlot']; // on a paved lot of their own (furniture.js F.pad)
  // A drive-through (DRIVE_THRU_PLAN.md): which pad businesses have one, by kind and the zone's
  // density; a type's own drive.odds ({low, medium, high}, or one number) over these. Rolled on the
  // building's seed: the same every load, a new building rolls again. Food always has one. The lot
  // still has to fit the lane (furniture.js F.pad: 4 m down the side, 4 m behind).
  B.DRIVE_ODDS = { fastfood: 1, donut: 1, bank: { low: 0.85, medium: 0.6, high: 0.35 }, pharmacy: { low: 0.8, medium: 0.6, high: 0.35 } };
  B.drives = (b, kind) => {
    const ty = B.type(b.buildingType), o = (ty && ty.drive && ty.drive.odds) != null ? ty.drive.odds : B.DRIVE_ODDS[kind];
    if (o == null) return false;
    const lot = D.get(LOTS, b.lot), zone = lot && lot.zone && D.get(Z.ZONES, lot.zone), p = typeof o === 'number' ? o : o[(zone && zone.density) || 'low'];
    return p >= 1 || (p > 0 && B.rng(b.seed | 0, 'drive')() < p);
  };
  // A business's own colour, for its sign, fascia and umbrellas: the same every time for one building.
  const BRANDS = ['#c8302a', '#e3a91c', '#2f6db3', '#2f8a4a', '#e06a1f', '#6a3a8a', '#1f8a8a', '#b8233f', '#24407a'];
  B.brand = (b) => (MB.fuelPlan && MB.fuelPlan.colors(b) || {}).a || (b.resolved && b.resolved.shore && b.resolved.shore.rest ? MB.restPlan.colors(b.resolved.shore).a : null) || BRANDS[Math.floor(B.rng(b.seed | 0, 'brand')() * BRANDS.length)];
  // A Northeast Colonial shop's painted sign and awning, by its trade: [board, lettering, awning] choices.
  const TRADE_SIGNS = {
    antique: [['#2f4a3a', '#c9a24a', '#2f4a3a'], ['#5a2a26', '#c9a24a', '#5a2a26'], ['#1f2224', '#c9a24a', '#3d3a2c']],
    boutique: [['#e8c9c0', '#2a2d33', '#c97a7a'], ['#b9cfe0', '#24344a', '#5f7a92'], ['#f2efe6', '#2a2d33', '#8f9a7c'], ['#9aa58f', '#f2efe6', '#4f5d48']],
    marine: [['#1f3040', '#f2efe6', '#1f3040'], ['#f2efe6', '#1f3040', '#24407a'], ['#24407a', '#f2efe6', '#b8233f']],
    realtor: [['#f2efe6', '#1f3040', '#1f3040'], ['#1f3040', '#f2efe6', '#2f4a3a'], ['#2f4a3a', '#f2efe6', '#2f4a3a']],
    bank: [['#1f2224', '#c9a24a', '#1f2224'], ['#2f4a3a', '#c9a24a', '#2f4a3a']],
    // Coastal New England's trades
    gifts: [['#f2efe6', '#24407a', '#5f8fb0'], ['#5f8fb0', '#f2efe6', '#24407a'], ['#e8c9c0', '#2a2d33', '#c97a7a']],
    gallery: [['#1f2224', '#f2efe6', '#3d3a2c'], ['#f2efe6', '#1f2224', '#5a5550'], ['#8f9a7c', '#f2efe6', '#4f5d48']],
    outfitter: [['#2f4a3a', '#f2efe6', '#2f4a3a'], ['#6b3a2e', '#e8dcc0', '#6b3a2e'], ['#24344a', '#e3a91c', '#24344a']],
    chandlery: [['#1f3040', '#f2efe6', '#1f3040'], ['#f2efe6', '#b8233f', '#24407a']],
    books: [['#5a2a26', '#e8dcc0', '#5a2a26'], ['#2f4a3a', '#e8dcc0', '#2f4a3a'], ['#1f2224', '#c9a24a', '#3d3a2c']],
    general: [['#f2efe6', '#7c2f2a', '#7c2f2a'], ['#7c2f2a', '#f2efe6', '#2f4a3a'], ['#e8dcc0', '#1f2224', '#2f4a3a']],
    icecream: [['#f6d2dc', '#b8233f', '#e98aa6'], ['#f2efe6', '#2f6db3', '#8fc0e0'], ['#fbe7a8', '#b8233f', '#e3a91c']],
    seafood: [['#f2efe6', '#b8233f', '#b8233f'], ['#24407a', '#f2efe6', '#24407a'], ['#c8302a', '#f2efe6', '#c8302a']],
    lobster: [['#f2efe6', '#c8302a', '#c8302a'], ['#c8302a', '#f2efe6', '#24407a']],
    bait: [['#2f4a3a', '#f2efe6', '#2f4a3a'], ['#e3a91c', '#1f2224', '#24407a']],
    wharf: [['#24407a', '#f2efe6', '#24407a'], ['#f2efe6', '#24407a', '#c8302a']],
    inn: [['#2f4a3a', '#c9a24a', '#2f4a3a'], ['#f2efe6', '#24344a', '#24344a'], ['#24344a', '#c9a24a', '#24344a']],
    // a suburban plaza's shops: lit name boards, white or a strong colour
    salon: [['#f2efe6', '#b8233f', '#b8233f'], ['#1f2224', '#e8c9c0', '#1f2224']],
    pizza: [['#c8302a', '#f2efe6', '#2f8a4a'], ['#f2efe6', '#c8302a', '#c8302a']],
    cleaners: [['#24407a', '#f2efe6', '#24407a'], ['#f2efe6', '#2f6db3', '#2f6db3']],
    nails: [['#f6d2dc', '#6a3a8a', '#e98aa6'], ['#f2efe6', '#b8233f', '#e98aa6']],
    takeout: [['#e3a91c', '#c8302a', '#c8302a'], ['#c8302a', '#e3a91c', '#c8302a'], ['#f2efe6', '#2f8a4a', '#2f8a4a']],
    phones: [['#2f6db3', '#f2efe6', '#2f6db3'], ['#e06a1f', '#f2efe6', '#3a3d42']],
    tax: [['#2f8a4a', '#f2efe6', '#2f8a4a'], ['#f2efe6', '#24407a', '#24407a']],
    liquor: [['#1f2224', '#e3a91c', '#1f2224'], ['#6a3a2a', '#f2efe6', '#6a3a2a']],
    cards: [['#1f8a8a', '#f2efe6', '#1f8a8a'], ['#f2efe6', '#6a3a8a', '#6a3a8a']],
    mattress: [['#24407a', '#f2efe6', '#2f6db3'], ['#f2efe6', '#24407a', '#24407a']],
    // Tokyo's old low city (tky-shitamachi): rice crackers, tofu, sake, rice, greens, the bathhouse,
    // the izakaya; boards in indigo, brown, red and cream like the noren under them
    sembei: [['#5a3a26', '#f2e8d0', '#5a3a26'], ['#f2e8d0', '#8a2a20', '#8a2a20']],
    tofu: [['#f2efe6', '#24344a', '#24344a'], ['#24344a', '#f2efe6', '#24344a']],
    sake: [['#2a2620', '#e8dcc0', '#2a2620'], ['#7a2a22', '#f2e8d0', '#7a2a22']],
    rice: [['#f2efe6', '#5a3a26', '#5a3a26'], ['#3a4a2a', '#f2efe6', '#3a4a2a']],
    greengrocer: [['#2f6a3a', '#f2efe6', '#2f6a3a'], ['#e3a91c', '#2f6a3a', '#2f6a3a']],
    sento: [['#24344a', '#f2efe6', '#24344a'], ['#8a2a20', '#f2efe6', '#8a2a20']],
    izakaya: [['#8a2a20', '#f2e8d0', '#8a2a20'], ['#2a2620', '#e3a91c', '#2a2620']],
    // the station fronts: bright plastic boards
    ramen: [['#c8302a', '#f4f2ea', '#c8302a'], ['#f0c020', '#2a2620', '#c8302a'], ['#2a2620', '#f4f2ea', '#2a2620']],
    pachinko: [['#e8302a', '#f0d020', '#e8302a'], ['#1a50b0', '#f4f2ea', '#e8302a'], ['#f0c020', '#c8302a', '#1a50b0']],
    karaoke: [['#c83a8a', '#f4f2ea', '#c83a8a'], ['#2a2c30', '#f0c020', '#2a6ab8']],
    electronics: [['#f0c020', '#c8302a', '#2a2c30'], ['#1a50b0', '#f4f2ea', '#c8302a'], ['#c8302a', '#f4f2ea', '#f0c020']],
    fashion: [['#2a2c30', '#f4f2ea', '#2a2c30'], ['#f4f2ea', '#2a2c30', '#c8a0a0']],
    // the Edo towns (rural Japan phase 2): craft shops, sweets, miso, tea, lacquer, in the browns,
    // indigos and reds of their noren
    crafts: [['#3a2e24', '#e8dcc0', '#3a2e24'], ['#e8dcc0', '#5a3a26', '#5a3a26']],
    sweets: [['#f2e8d0', '#7a2a22', '#7a2a22'], ['#5a3a26', '#f2e8d0', '#5a3a26']],
    miso: [['#6a4a2a', '#f2e8d0', '#6a4a2a'], ['#f2e8d0', '#3a2e24', '#3a2e24']],
    fish: [['#24407a', '#f2efe6', '#24407a'], ['#f2efe6', '#1f3a6a', '#c8302a']], 'dried-fish': [['#6a5a3a', '#f2e8d0', '#6a5a3a'], ['#f2e8d0', '#3a2e24', '#8a3a2a']],
    tea: [['#3a4a2a', '#f2e8d0', '#3a4a2a'], ['#f2e8d0', '#3a4a2a', '#3a4a2a']],
    lacquer: [['#1f1a18', '#c8302a', '#1f1a18'], ['#7a1f1a', '#f2e8d0', '#7a1f1a']],
    // Okinawa: the soba shop's white board with indigo letters and a red mark
    soba: [['#f2efe6', '#24407a', '#c8302a'], ['#24407a', '#f2efe6', '#24407a']],
    // Okinawa's base towns: English boards on the gate streets, the bars' dark with bright letters
    bar: [['#1a1c22', '#ff4fa8', '#2a5ab0'], ['#2a5ab0', '#f4f2ea', '#1a1c22'], ['#1a1c22', '#3ae8f0', '#c8302a']],
    diner: [['#c8302a', '#f4f2ea', '#f0c020'], ['#f4f2ea', '#c8302a', '#2a5ab0'], ['#2a8a8a', '#f4f2ea', '#c8302a']],
    tattoo: [['#1a1c22', '#e8dcc0', '#8a2a20'], ['#1a1c22', '#c8302a', '#1a1c22']],
    surplus: [['#4a5a3a', '#e8dcc0', '#4a5a3a'], ['#e8dcc0', '#3a4a2a', '#3a4a2a']],
    dive: [['#1a7ab0', '#f4f2ea', '#f0c020'], ['#f4f2ea', '#1a7ab0', '#1a7ab0']],
    // trades added for the interiors (FURNITURE_GUIDE.md 14.2): the pub, the jazz club, the juice bar,
    // the laundromat and coin laundry, the bowling box
    pub: [['#1f3a2a', '#c9a24a', '#1f3a2a'], ['#3a1f1a', '#e8dcc0', '#3a1f1a'], ['#1a1c22', '#c9a24a', '#2f4a3a']],
    jazz: [['#1a1c22', '#e3a91c', '#6a3a8a'], ['#2a1f3a', '#f4f2ea', '#2a1f3a']],
    juice: [['#f0c020', '#2f8a4a', '#2f8a4a'], ['#f4f2ea', '#e06a1f', '#e06a1f'], ['#2f8a4a', '#f4f2ea', '#f0c020']],
    laundry: [['#2f6db3', '#f4f2ea', '#2f6db3'], ['#f4f2ea', '#24407a', '#1f8a8a']],
    // the business mix audit (BUSINESS_MIX_AUDIT.md): the coffee shop, the bakery, the sit-down
    // restaurant (its kind after a slash), the grocer and the produce market, the barbershop
    cafe: [['#2a2d33', '#e8dcc0', '#2a2d33'], ['#f2efe6', '#5a3a26', '#5a3a26'], ['#2f4a3a', '#f2efe6', '#2f4a3a']],
    bakery: [['#f2efe6', '#7c2f2a', '#c97a7a'], ['#e8dcc0', '#3a2e24', '#3a2e24'], ['#5a3a26', '#f2e8d0', '#5a3a26']],
    restaurant: [['#1f2224', '#c9a24a', '#1f2224'], ['#5a2a26', '#f2efe6', '#5a2a26'], ['#f2efe6', '#24344a', '#24344a']],
    grocer: [['#2f6a3a', '#f2efe6', '#2f6a3a'], ['#f2efe6', '#7c2f2a', '#2f6a3a'], ['#24407a', '#f2efe6', '#24407a']],
    market: [['#2f6a3a', '#f2efe6', '#2f6a3a'], ['#e3a91c', '#2f6a3a', '#2f6a3a']],
    barber: [['#f2efe6', '#b8233f', '#24407a'], ['#1f2224', '#f2efe6', '#1f2224']],
    bowling: [['#c8302a', '#f4f2ea', '#c8302a'], ['#2a2c30', '#f0c020', '#2f6db3']],
  };
  // A shop's name on its board (US_PACK_DETAIL_AUDIT.md shared 2): the trade's own word, often under
  // a made-up owner's name or a plain word before it; never a real business. The same every time for
  // one shop.
  const TRADE_WORDS = {
    antique: ['ANTIQUES', 'CURIOS', 'ANTIQUES & ART'], boutique: ['BOUTIQUE', 'CLOTHING', 'STYLE'], marine: ['MARINE SUPPLY', 'MARINE'], realtor: ['REALTY', 'REAL ESTATE'],
    'farm-orchard': ['APPLES & CIDER', 'ORCHARD', 'PICK YOUR OWN'], 'farm-pumpkins': ['PUMPKINS', 'FARM STAND', 'PUMPKIN PATCH'], 'farm-berries': ['BERRIES', 'FARM STAND', 'PICK YOUR OWN'], 'farm-nursery': ['NURSERY', 'PLANTS', 'GARDEN CENTER'], 'farm-ranch': ['RANCH', 'BEEF & EGGS'], 'farm-duderanch': ['RANCH', 'TRAIL RIDES'], 'farm-paddy': ['FARM STAND'],
    bank: ['SAVINGS BANK', 'TRUST CO'], gifts: ['GIFTS', 'GIFT SHOP'], gallery: ['GALLERY', 'FINE ART'], outfitter: ['OUTFITTERS'], chandlery: ['CHANDLERY'],
    books: ['BOOKS', 'BOOKSHOP', 'USED BOOKS'], general: ['GENERAL STORE', 'DRY GOODS', 'HARDWARE'], icecream: ['ICE CREAM', 'CREAMERY'], seafood: ['SEAFOOD', 'FISH MARKET'],
    lobster: ['LOBSTERS', 'LOBSTER POUND'], bait: ['BAIT & TACKLE'], wharf: ['WHARF'], inn: ['INN'], salon: ['HAIR SALON', 'BARBER', 'HAIR & BEAUTY'], pizza: ['PIZZA', 'PIZZERIA'],
    cleaners: ['CLEANERS', 'DRY CLEANING', 'LAUNDROMAT'], nails: ['NAILS', 'NAIL SPA'], takeout: ['DELI & GROCERY', 'TAKE OUT', 'CHINESE FOOD', 'GRILL', 'BAGELS', 'BAKERY'],
    phones: ['WIRELESS', 'PHONES & REPAIR'], tax: ['TAX SERVICE', 'INSURANCE'], liquor: ['LIQUORS', 'WINE & SPIRITS'], cards: ['CARDS & GIFTS', 'PARTY'], mattress: ['MATTRESS'],
    diner: ['DINER'], bar: ['BAR', 'TAVERN'], tattoo: ['TATTOO'], surplus: ['SURPLUS'], dive: ['DIVE SHOP'], pharmacy: ['PHARMACY', 'DRUGS'], florist: ['FLOWERS', 'FLORIST'],
    eatery: ['CAFE', 'RESTAURANT', 'KITCHEN', 'BISTRO', 'GRILL', 'TRATTORIA', 'COFFEE'], hardware: ['HARDWARE'], shoes: ['SHOES', 'SHOE REPAIR'], jewelry: ['JEWELERS'], optician: ['OPTICAL'], laundry: ['LAUNDROMAT', 'COIN LAUNDRY', 'WASH & FOLD'], cafe: ['COFFEE', 'CAFE', 'COFFEE HOUSE', 'ROASTERS'], bakery: ['BAKERY', 'BAKE SHOP', 'BREAD & PASTRY'], restaurant: ['RESTAURANT', 'KITCHEN', 'GRILL', 'TABLE', 'EATERY'], grocer: ['MARKET', 'GROCERY', 'PROVISIONS', 'FOOD MARKET'], market: ['FARM MARKET', 'PRODUCE', 'MARKET'], barber: ['BARBER', 'BARBERSHOP'], pub: ['PUB', 'TAVERN', 'ALE HOUSE'], jazz: ['JAZZ CLUB', 'LIVE JAZZ', 'JAZZ & BLUES'], juice: ['JUICE BAR', 'JUICE', 'SMOOTHIES'], bowling: ['BOWL', 'BOWLING', 'LANES'], sento: ['BATHHOUSE'], bakery: ['BAKERY'], deli: ['DELI'],
  };
  const OWNERS = ["ROSA'S", "TONY'S", "MAY'S", "SAL'S", "LEE'S", "JOE'S", "ANNA'S", "NICK'S", "KIM'S", "RAY'S", "LUCY'S", "GUS'S", "DOT'S", "MARIA'S", "OMAR'S", "PAT'S"];
  const PLAIN = ['CORNER', 'CITY', 'STAR', 'GOLDEN', 'UNION', 'PARK', 'MAIN ST', 'NEW', 'FAMILY', 'ROYAL', 'EMPIRE', 'GARDEN'];
  // (a nightclub, a karaoke bar... js/venue-defs.js: its own words; a shop in a row's kind is known once its
  // room is laid out, js/room-bake.js)
  const placeWords = (b, k) => {
    const K = MB.interiorKinds, n = ((b.resolved && b.resolved.shops) || []).length, iv = b.interior;
    if (!K || !K.placeOf) return null;
    const e = MB.roomBake && b.baked && (n > 1 ? k != null && b.baked.some((q) => q.v) : iv && K.placeOf(iv.recipe, iv.venue)) ? MB.roomBake.entry(b, n > 1 ? k : null) : null, v = n > 1 || e ? e && e.v : iv && iv.venue, p = v && K.placeNamed(v);
    return p ? { id: p.place, signs: p.signs } : null;
  };
  // a black box theater of 200 m² or more, the building all its own: the name on its marquee (else null)
  B.playhouse = (b) => {
    const iv = b.interior, r = b.resolved; if (!iv || !r || !MB.interiorKinds || !/^(place:)?black-box-theater$/.test((iv.pick && iv.pick.venue) || iv.venue || '') || (r.shops && r.shops.length > 1)) return null;
    const box = MB.interiorKinds.roomBox(b); return box && box.W * box.D >= 200 ? B.shopName(b, iv.recipe, null).toUpperCase() : null;
  };
  // the half width of the marquee over a theater's doors (js/view3d.js usFront), or 0
  B.marquee = (b) => (B.playhouse(b) ? 3 : /movie|theat/.test(b.buildingType || '') ? 5.5 : b.buildingType === 'lvs-downtown-casino' ? 8 : 0);
  // (sign: the words its front has of its own, js/storefront-rules.js FR.WORDS)
  B.shopName = (b, trade, k, sign) => {
    // (the book it was built with: its changes to the words, and the names it never uses, js/catalog-edits.js)
    const E = MB.catalogEdits, e = (b.book && E && E.books[b.book] && E.books[b.book].names) || {}, own = e.words || {}, place = placeWords(b, k);
    const words = sign || (place && ((own['place:' + place.id] || []).length ? own['place:' + place.id] : place.signs)) || own[trade] || TRADE_WORDS[trade] || ['SHOP', 'STORE', 'GOODS'], owners = e.owners || OWNERS, plain = e.plain || PLAIN;
    const roll = (salt) => {
      const rng = B.rng(b.seed | 0, 'shop-name' + (k || '') + salt);
      const w = words[Math.floor(rng() * words.length)], r = rng();
      const pre = r < 0.42 ? owners[Math.floor(rng() * owners.length)] : r < 0.62 ? plain[Math.floor(rng() * plain.length)] : '';
      return pre && pre.length + w.length < 19 ? pre + ' ' + w : w;
    };
    let name = roll('');
    for (let i = 1; i < 40 && (e.never || []).includes(name); i++) name = roll('~' + i);
    return name;
  };
  // What a shop's board says as it is painted: in Japan the trade in Japanese (js/meshkit.js kana draws it), else its name.
  const JP_WORDS = Object.fromEntries('general=日用品,ザッカ,ショップ|takeout=弁当,オニギリ,タコヤキ|salon=ヘアサロン,ビヨウ|cleaners=クリーニング|phones=ケータイ|books=本,コミック|sembei=センベイ|tofu=トウフ|sake=ジザケ|rice=オコメ|greengrocer=ヤサイ,クダモノ|liquor=サケ,ワイン|soba=ソバ,ウドン|ramen=ラーメン|izakaya=イザカヤ,ヤキトリ|gifts=オミヤゲ,ギフト|boutique=ブティック|fashion=ファッション,フク|gallery=ギャラリー|outfitter=アウトドア|icecream=アイス|seafood=サカナ|hardware=カナモノ|tax=ゼイム|cards=カード|sweets=ワガシ,スイーツ|cafe=カフェ,コーヒー|bar=バー,スナック|tattoo=タトゥー|surplus=フルギ|restaurant=レストラン,ショクドウ|eatery=ショクドウ,カフェ|diner=ショクドウ|pachinko=パチンコ|sento=セントウ|laundry=コインランドリー|pharmacy=クスリ|bakery=パン|antique=コットウ|nails=ネイル|pizza=ピザ|barber=リハツ|florist=ハナ|optician=メガネ|jazz=ジャズ|pub=パブ|juice=ジュース|bank=ギンコウ|realtor=フドウサン|market=イチバ|grocer=スーパー|jewelry=ホウセキ|shoes=クツ|bowling=ボウリング|deli=ソウザイ|inn=リョカン|electronics=デンキ|fish=サカナ|dried-fish=ヒモノ|juice=ジュース'.split('|').map((e) => { const [k, l] = e.split('='); return [k, l.split(',')]; }));
  const JP_TYPES = [[/konbini/, 'コンビニ'], [/drugstore/, 'ドラッグストア'], [/roadside-store|coop-store/, 'スーパー'], [/dept-store/, 'デパート'], [/home-center/, 'ホームセンター'], [/batting/, 'バッティング'], [/machinery/, 'ノウキ'], [/hotel|guesthouse/, 'ホテル'], [/big-store/, 'デンキ']];
  B.signName = (b, trade, k) => {
    if (!B.leftHandPack(B.biome((b.resolved || {}).biome))) return B.shopName(b, trade, k);
    // (a type that is one kind of store by itself says so)
    const own = !k && JP_TYPES.find(([re]) => re.test(b.buildingType || '')), l = own ? [own[1]] : JP_WORDS[trade] || ['ショップ']; return l[Math.floor(B.rng(b.seed | 0, 'jp-word' + (k || ''))() * l.length)];
  };
  // (who is upstairs in a building of tenants: n of them, no two the same)
  const JP_TENANTS = 'イザカヤ,カラオケ,バー,スナック,マッサージ,シカ,クリニック,マージャン,ネイル,ヨガ,マンガ,ヤキトリ,ラーメン,カレー,スシ,ジム,エステ,カフェ,ダーツ,ギョーザ'.split(',');
  B.jpTenants = (b, n, salt) => { const rng = B.rng(b.seed | 0, 'jp-tenants' + (salt || '')), L = JP_TENANTS.slice(), out = []; while (out.length < n) out.push(L.length ? L.splice(Math.floor(rng() * L.length), 1)[0] : JP_TENANTS[out.length % JP_TENANTS.length]); return out; };
  B.tradeSign = (b, trade, k) => {
    if (/^farm-/.test(trade || '')) { const L = [['#2f5a3a', '#f2e8d0', '#2f5a3a'], ['#f2e8d0', '#7a2a22', '#7a2a22'], ['#7a2a22', '#f2efe6', '#7a2a22'], ['#5a3a26', '#f0c860', '#5a3a26']]; return L[Math.floor(B.rng(b.seed | 0, 'sign')() * L.length)]; }
    const gas = MB.fuelPlan && MB.fuelPlan.colors(b); if (gas) return [gas.a, gas.ink, gas.a]; // (a gas station's units: the company's own)
    const l = TRADE_SIGNS[trade] || TRADE_SIGNS.antique;
    return l[Math.floor(B.rng(b.seed | 0, k ? 'sign' + k : 'sign')() * l.length)];
  };
  B.BOATS = ['boatshop', 'boatbuild', 'boatyard']; // Northeast Colonial's boatyards: wooden sheds on gravel yards with boats in them
  // The northeast packs' farms, on inland low industrial lots: a farm stand or barn by the road with
  // its crop behind (furniture.js farmyard): apple trees, pumpkins, Christmas trees, blueberries,
  // a nursery's greenhouses and potted shrubs, a hay field with round bales.
  B.FARMS = ['orchard', 'pumpkins', 'treefarm', 'berries', 'nursery', 'haybarn', 'ranch', 'duderanch', 'canefield', 'paddy'];
  B.RANCHES = ['ranch', 'duderanch']; // the West's: log buildings, pasture and hay, buck-and-rail fences
  B.WORKS = ['warehouse', 'workshop', 'fishhouse', 'factory', ...B.BOATS, ...B.FARMS]; // the characters that stand in a works yard (furniture.js)
  B.character = (type) => (type && (type.character != null ? type.character : CHARACTER_BY_ID[type.id])) || '';
  // What is behind building b's glass, by height h over its ground floor (fh a floor): the room
  // numbers view3d's windowDetail paints and js/interiors.js walks into. One rule for the 3D view and
  // the 2D roll (b.interior). seed: view3d's per-building window seed ((hash(b.seed) % 9973) + 1).
  // .at(h): the use at h (its fraction the building's own); .shop(k, trade): shop k of a row's;
  // .ground: the ground floor's use; .chr, .jp.
  const NE_PACKS = ['classic-northeast-urban', 'coastal-new-england', 'northeast-colonial'];
  B.restaurantKind = (seed, biome) => { const t = B.rng(seed, 'cuisine')(), ne = NE_PACKS.includes(biome); return t < (ne ? 0.42 : 0.25) ? 11 : t < (ne ? 0.72 : 0.55) ? 12 : 7; };
  const hashN = (n) => ((Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0) >>> 7);
  B.roomSeed = (b) => (hashN(b.seed | 0) % 9973) + 1;
  // the ground-floor rooms you can walk into (js/interiors.js RECIPE_BY_USE; js/interiors-live.js)
  B.WALKIN = [1, 27, 6, 7, 9, 10, 11, 12, 14, 17, 18, 19, 20, 21, 22, 23, 24, 25, 33, 41, 32, 36, 43, 44, 46, 50, 30, 31, 42, 13, 15, 34, 35, 38, 39, 40, 2, 16, 28, 37, 26, 47, 45, 48, 49, 3, 4, 5, 8, 51];
  B.roomUser = (b, r, type, fh, seed) => {
    if (seed == null) seed = B.roomSeed(b);
    const chr = B.character(type), homes = (type.fills || []).some((f) => f.use === 'residential'), bfrac = (seed % 97) / 971;
    const dining = chr === 'restaurant' ? B.restaurantKind(seed, r.biome) : 7;
    // a shop's trade -> what is behind its ground-floor glass (a single shop, and each shop in a row)
    const TRADE_USE = { antique: 13, boutique: 14, marine: 15, realtor: 16, gifts: 14, gallery: 14, outfitter: 14, chandlery: 15, books: 13, general: 9, icecream: 10, seafood: 11 };
    const tradeUse = TRADE_USE[r.trade] || 1;
    // A Japanese pack's rooms (windowDetail's Japanese trades): 18 konbini, 19 ramen counter, 20 izakaya
    // or snack bar, 21 shokudo or soba house, 22 a counter shop (rice crackers, tofu, rice, sweets),
    // 23 sake and liquor, 24 greengrocer, 25 takeout counter, 26 pachinko, 27 karaoke, 28 a Japanese
    // office (desk islands); 0 leaves the room to the ordinary choice.
    const jpPack = B.leftHandPack(B.biome(r.biome));
    const JP_TRADE = { ramen: 19, izakaya: 20, bar: 43, books: 35, cafe: 50, laundry: 32, soba: 21, restaurant: 21, sembei: 22, tofu: 22, rice: 22, sweets: 22, crafts: 22, miso: 22, tea: 22, lacquer: 22, sake: 23, liquor: 23, greengrocer: 24, fish: 24, 'dried-fish': 24, seafood: 21, takeout: 25, pachinko: 26, karaoke: 27, bakery: 50, diner: 11, tattoo: 30, surplus: 9, dive: 15 };
    const zakkyo = /^tke-(zakkyo|pencil|tall-pencil)$/.test(type.id || '');
    const jpRoom = (h, trade) => {
      const ground = h < fh * 0.95;
      if (/^(jp|rjr)-konbini$/.test(type.id || '')) return ground ? 18 : 28;
      if (chr === 'office') return 28;
      if (chr === 'hotel') return ground ? 49 : 0; // (a ryokan or business hotel: its lobby)
      // a mixed-use tower of bars: every floor up its own tenant (a snack bar, karaoke, a small office)
      if (zakkyo && !ground) return [20, 27, 20, 28, 27, 20][Math.floor(hashN((seed | 0) + Math.floor(h / fh) * 131) % 6)];
      if (chr === 'restaurant') {
        if (trade && JP_TRADE[trade]) return ground || trade === 'izakaya' ? JP_TRADE[trade] : 0;
        if (/famires|drive-in|diner|foreign-cafe|tile-cafe/.test(type.id || '')) return 0; // (the American-style places keep their own)
        if (/pension/.test(type.id || '')) return ground ? 7 : 0; // (the ski lodge's dining room)
        return ground ? 21 : 0;
      }
      if ((chr === 'shop' || chr === 'shack') && trade && JP_TRADE[trade]) return ground || trade === 'pachinko' || trade === 'karaoke' ? JP_TRADE[trade] : 0;
      return 0;
    };
    // Everywhere else (windowDetail's American rooms): 30 salon, 31 nails, 32 cleaners, 33 liquor, 34 phones,
    // 35 books, 36 takeout, 37 tax office, 38 cards and party, 39 mattresses, 40 gallery, 41 fish market,
    // 42 ice cream, 43 bar, 44 taqueria, 45 banquet hall, 46 oyster or seafood bar, 47 casino, 48 theatre
    // lobby, 49 hotel lobby, 50 cafe; 12 pizzeria, 11 diner, 7 dining room, 5 chapel, 19 noodle counter.
    const US_TRADE = { bar: 43, pub: 43, jazz: 43, juice: 50, cafe: 50, bakery: 50, restaurant: 7, diner: 11, grocer: 9, market: 24, barber: 30, laundry: 32, salon: 30, nails: 31, cleaners: 32, liquor: 33, phones: 34, books: 35, takeout: 36, tax: 37, cards: 38, mattress: 39, gallery: 40, icecream: 42, pizza: 12 };
    const tid = type.id || '';
    const usRoom = (h, trade) => {
      if ((r.features || []).includes('louis-tower')) return 60; // (a hotel room, however tall its window)
      if ((r.features || []).includes('louis-palace')) return 61; // (its halls)
      const ground = h < fh * 0.95;
      if (trade === 'seafood') return ground ? (chr === 'shack' ? 46 : 41) : 0;
      if (trade && US_TRADE[trade]) return ground ? US_TRADE[trade] : 0;
      if (chr === 'restaurant' || chr === 'shack') {
        if (!ground) return 0;
        if (/saloon|tavern|creole-bar|corner-bar|sports-bar|brewpub|cantina/.test(tid)) return 43;
        if (/taco|taqueria/.test(tid)) return 44;
        if (/banquet/.test(tid)) return 45;
        if (/seafood/.test(tid)) return 46;
        if (/coffee-shop|diner|jhv-cafe|town-cafe/.test(tid)) return 11;
        if (/cafe/.test(tid)) return 50;
        if (/saimin/.test(tid)) return 19;
        if (/plate-lunch|barbecue/.test(tid)) return 36;
        if (/custard|snowball|ice-cream/.test(tid)) return 42;
        if (/family-restaurant|mission-restaurant|rowhouse-restaurant|market-hall-restaurant/.test(tid)) return 7;
        return 0;
      }
      if (chr === 'hall') {
        if (/casino/.test(tid)) return ground ? 47 : 0;
        if (/chapel/.test(tid)) return 5;
        if (/museum/.test(tid)) return 40;
        if (/convention/.test(tid)) return ground ? 45 : 0; // (a great hall of tables, not a movie theater)
        if (/movie|theat|opera/.test(tid)) return ground ? 48 : 0;
        return 0;
      }
      if (chr === 'hotel' && ground) return /casino|resort-tower/.test(tid) ? 47 : 49;
      return 0;
    };
    const roomUse = (h) => {
      const ground = h < fh * 0.95;
      if (jpPack) { const j = jpRoom(h, r.trade); if (j) return j + bfrac; }
      else { const u = usRoom(h, r.trade); if (u) return u + bfrac; }
      const u = chr === 'fishhouse' ? (ground ? 3 : 8) : r.trade && (chr === 'shop' || chr === 'shack') ? (ground ? tradeUse : 8) : chr === 'inn' ? (ground ? 7 : 8) : chr === 'bankhall' ? (ground ? 17 : 2) :
        chr === 'fastfood' ? (ground ? 6 : 8) : chr === 'donut' ? (ground ? 10 : 8) : chr === 'restaurant' ? (ground ? dining : 8) : chr === 'convenience' || chr === 'pharmacy' || chr === 'bigbox' ? (ground ? 9 : 8) : chr === 'bank' ? (ground ? 17 : 2) :
        chr === 'shop' || chr === 'strip' || chr === 'gas' ? (ground ? 1 : 8) : chr === 'office' || chr === 'hall' || chr === 'police' || chr === 'hospital' ? 2 : chr === 'warehouse' ? 3 : chr === 'firehouse' ? (ground ? 3 : 8) : chr === 'school' ? 4 : chr === 'church' ? 5 : homes ? 8 : 0;
      return u + bfrac;
    };
    const jpPack0 = jpPack;
    return { chr, jp: jpPack0, at: roomUse, ground: () => (r.lot && r.lot.works ? 51 + bfrac : roomUse(0)), shop: (k, trade) => ((jpPack ? (JP_TRADE[trade] ? jpRoom(0, trade) : 0) : usRoom(0, trade)) || TRADE_USE[trade] || 1) + ((seed + k * 37) % 97) / 971 };
  };
  // What building b is inside (INTERIORS_GUIDE.md 1.7), rolled once when it is generated and kept on
  // it as b.interior: {use (its walk-in ground floor's room number, B.WALKIN), recipe (js/interiors.js),
  // venue (the kind: a dive, a sports bar, a taqueria; null for a trade with none), back (its back
  // door, js/yard.js storeRoll: {i, d}, the wall of MB.yard.ccw(footprint) and m along it; null: none),
  // key (the seed, type and design it was rolled for)}, or null when it has no room to walk into.
  // Seeded only: the same building rolls the same every time. Kept until the building is randomized
  // (a new seed), retyped or given a design, or what is behind its glass changes; the furniture's
  // layout still follows the code. (js/interior-kinds.js: the kinds and their odds.)
  B.interiorKey = (b) => `${b.seed | 0}|${b.buildingType || ''}|${b.designId || ''}`;
  const roomSize = (b, r, recipe) => { const { W, D } = MB.interiorKinds.roomBox(Object.assign({}, b, { interior: null })) || { W: 0, D: 0 }; return { W, D, region: recipe === 'izakaya' || B.leftHandPack(B.biome(r.biome)) ? 'jp' : 'us' }; };
  B.rollInterior = function (b) {
    const r = b.resolved, K = MB.interiorKinds, Y = MB.yard;
    if (!r || !r.footprint || r.footprint.length < 3 || !r.frontDir || !K || !Y) return null;
    const type = B.type(b.buildingType) || {}, fh = r.floorHeight || type.floorHeight || 3.6;
    const ru = B.roomUser(b, r, type, fh), use = Math.floor(ru.ground()), recipe = B.WALKIN.includes(use) ? K.recipeOf(use, r.trade, r.lot && r.lot.fuel ? 'fuel' : ru.chr, !!(Y.isHome && Y.isHome(b))) : null;
    if (!recipe) return null;
    const fp = Y.ccw(r.footprint);
    // (a row of shops with no back wall for each shop's own door: no room to walk into)
    if (r.shops && r.shops.length > 1 && !Y.rowDoors(b, fp).length) return null;
    let venue = K.namedVenue(b, r, recipe, use);
    const or = recipe === 'bar' ? K.openBar(b, r.trade, venue) : null;
    if ((!venue || or) && K.VENUES[recipe]) {
      // (the room as js/interiors.js I.fromBuilding takes it: in from the front door's wall (Y.frontDoor),
      // at most 20 m of it and 18 m deep, under the ground floor's ceiling: K.roomBox)
      const { W, D, H } = K.roomBox(Object.assign({}, b, { interior: null }));
      const bio = B.biome(r.biome), region = recipe === 'izakaya' || B.leftHandPack(bio) ? 'jp' : 'us';
      venue = K.venueOf({ recipe, region, look: K.lookOf(bio && bio.id, region), seed: K.roomSeed(b.id), W, D, H, ...(b.book ? { book: b.book } : {}), ...(or ? { or } : K.kindsOf(use) ? { kinds: K.kindsOf(use) } : {}) });
    }
    // (a place made with tools/venue.mjs in the older kind's stead, where it fits)
    if (venue && K.hasPlaces(recipe)) venue = K.placeFor(recipe, venue, roomSize(b, r, recipe)) || venue;
    if (K.samePharmacy(venue, 'pharmacy')) { const room = roomSize(b, r, recipe), bio = B.biome(r.biome); venue = K.pharmacyKind(venue, K.lookOf(bio && bio.id, room.region), room, K.roomSeed(b.id)); }
    const iv = { use, recipe, venue: venue || null, back: Y.storeRoll(b, fp), key: B.interiorKey(b) };
    return B.keepEdits(b.interior, b.interior && b.interior.pick ? B.applyPick(b, iv, b.interior.pick) : iv);
  };
  // the edits made inside by hand (the interior designer, js/interiors-live.js: b.interior.edits,
  // js/interiors.js I.editRoom) carried from prev onto the roll iv while it is the same place (its
  // recipe and kind)
  B.keepEdits = (prev, iv) => (iv && prev && prev.edits && prev.edits.length && prev.recipe === iv.recipe && (prev.venue || null) === (iv.venue || null) ? Object.assign({}, iv, { edits: prev.edits }) : iv);
  // the edits set (null or []: none, the layout as the code makes it); one undo step
  B.setEdits = function (b, edits) {
    if (!b.interior) return;
    const iv = Object.assign({}, b.interior);
    if (edits && edits.length) iv.edits = edits; else delete iv.edits;
    D.transact('Edit the inside', () => D.update(BUILD, b.id, { interior: iv }));
  };
  // What is inside set by hand (the inspector's Inside and Back door): pick = {recipe, venue} (what the
  // place is: a recipe of js/interiors.js and one of its kinds, or null: its own kind rolled) and/or
  // back ('lo' | 'hi' | 'mid' along its back wall, or 'none'), kept through Randomize and every edit
  // while the ground floor is still one you walk into. iv: the roll it overrides.
  B.applyPick = function (b, iv, pick) {
    if (!iv || !pick) return iv;
    const out = Object.assign({}, iv, { pick });
    if (pick.recipe) {
      out.recipe = pick.recipe; out.venue = pick.venue || null;
      // (too small or too big for the place picked: the older kind)
      const K = MB.interiorKinds, p = K.placeOf(out.recipe, out.venue);
      if (p && p.replaces && !K.placeFor(out.recipe, p.replaces, roomSize(b, b.resolved, out.recipe))) out.venue = p.replaces;
    }
    if (pick.back === 'none') out.back = null;
    else if (pick.back) { const fp = MB.yard.ccw(b.resolved.footprint); out.back = MB.yard.storeRoll(b, fp, pick.back) || iv.back; }
    return out;
  };
  // set what b is inside by hand (pick: null clears it, back to the roll); one undo step
  B.setPick = function (b, pick) {
    const clean = pick && (pick.recipe || pick.back) ? pick : null;
    const base = B.rollInterior(Object.assign({}, b, { interior: null }));
    if (!base) return;
    D.transact('Set what is inside', () => D.update(BUILD, b.id, { interior: B.keepEdits(b.interior, clean ? B.applyPick(b, base, clean) : base) }));
  };
  // building b's roll brought up to date after an edit: kept while it is the same building (its key)
  // and the same place (its room number and recipe); a kind its trade names now (set by hand,
  // 'bar/sports') taken; its back door rolled again only when the wall it was on is gone or no longer
  // its back (an outline redrawn). undefined: no room.
  B.keptInterior = function (b) {
    const prev = b.interior;
    if (prev && prev.pick) {
      // (set by hand: the pick kept on whatever it is now, the same object while nothing changed)
      const now = B.rollInterior(b);
      return !now ? undefined : JSON.stringify(now) === JSON.stringify(prev) ? prev : now;
    }
    if (!prev || prev.key !== B.interiorKey(b)) return B.rollInterior(b) || undefined;
    const now = B.rollInterior(b);
    if (!now || now.use !== prev.use || now.recipe !== prev.recipe) return now || undefined;
    const fp = MB.yard.ccw(b.resolved.footprint), back = prev.back && MB.yard.storeFits(b, fp, prev.back) ? prev.back : now.back;
    const K = MB.interiorKinds, named = K.namedVenue(b, b.resolved, now.recipe, now.use), venue = named && !K.samePharmacy(named, prev.venue) && !(prev.venue && now.recipe === 'bar' && K.openBar(b, b.resolved.trade, named)) && (K.placeOf(now.recipe, prev.venue) || {}).replaces !== named ? named : prev.venue;
    return back === prev.back && venue === prev.venue ? prev : Object.assign({}, prev, { back, venue });
  };
  // The work behind resolve; the Building Designer calls it with a draft design and a stand-in lot.
  // The roof written out over one piece (the building, an estate wing, a design's section): one roof
  // section per wing, a ridge over a plain four-sided piece, and the span, so the 3D view and an
  // engine build the same roof. `plan` is B.roofPlan(framed), `fr` the framed outline.
  function roofOn(o, plan, poly, roof, fr, along) {
    if (plan.kind === 'wings') {
      o.roofParts = plan.parts.map((q) => ({ quad: P.round(q), ridge: ridgeOf(q, roof) }));
      o.ridge = o.roofParts[0].ridge;
      o.roofSpan = Math.round(shortSide(plan.parts[0]) * 10) / 10;
    } else if (plan.kind === 'quad') {
      o.ridge = ridgeOf(poly, roof, along);
      o.roofSpan = Math.round((along ? G.dist(o.ridge[0][0], o.ridge[0][1], o.ridge[1][0], o.ridge[1][1]) < 0.01 ? shortSide(poly) : Math.abs(P.area(poly)) / (G.dist(o.ridge[0][0], o.ridge[0][1], o.ridge[1][0], o.ridge[1][1]) || 1) : shortSide(poly)) * 10) / 10;
    } else o.roofSpan = Math.round(Math.min(fr.w, fr.d) * 10) / 10;
  }
  // one side's facade, written out from a design's side rule so an engine needs nothing else
  const facadeOf = (s, windowStyle) => Object.assign({ windows: s.windows, windowStyle: s.windowStyle || windowStyle, spacing: s.spacing, door: s.door }, s.doorType ? { doorType: s.doorType } : null, s.openings ? { openings: U.clone(s.openings) } : null);
  // A corner lot's side on a second street: the outward direction [x, y] of the lot's side edge that
  // has another street (not its own, running along that edge) just outside it, or null.
  B.cornerSide = function (lot, frontDir) {
    const poly = lot && lot.polygon;
    if (!poly || poly.length < 3 || !R.hitSegment) return null;
    const ccw = P.area(poly) > 0, own = new Set(lot.frontageSegment ? [lot.frontageSegment] : []);
    let best = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], c = poly[(i + 1) % poly.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l < 4) continue;
      const tx = (c[0] - a[0]) / l, ty = (c[1] - a[1]) / l, n = ccw ? [ty, -tx] : [-ty, tx];
      if (Math.abs(n[0] * frontDir[0] + n[1] * frontDir[1]) > 0.5) continue; // (the front and the back)
      const m = [(a[0] + c[0]) / 2 + n[0] * 1.5, (a[1] + c[1]) / 2 + n[1] * 1.5], hit = R.hitSegment(m[0], m[1], 4, true, own);
      if (!hit) continue;
      const g = R.geo(hit.seg), k = Math.max(0, Math.min(g.poly.length - 2, G.nearestOnPoly(g.poly, hit.x, hit.y).i)), p0 = g.poly[k], p1 = g.poly[k + 1], sl = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      if (Math.abs(((p1[0] - p0[0]) * tx + (p1[1] - p0[1]) * ty) / sl) < 0.7) continue; // (it must run along the side)
      if (!best || hit.d < best.d) best = { d: hit.d, n: [Math.round(n[0] * 1000) / 1000, Math.round(n[1] * 1000) / 1000] };
    }
    return best ? best.n : null;
  };
  B.resolveWith = function (b, lot, design) {
    if (design) design = B.flatDesign(design); // (curved walls as straight facets)
    const type = B.type(b.buildingType);
    const biomeId = B.biomeIdOf(b, lot);
    const biome = B.biome(biomeId);
    // a value set on the building wins, then one fixed by the design, then the type and biome
    let ov = b.overrides || {};
    const hasOwn = (k) => ov[k] !== undefined && ov[k] !== null && !!b.overrides && k in b.overrides;
    if (design) ov = Object.assign({ floors: design.floors, roof: design.roof, roofMaterial: design.roofMaterial, wallMaterial: design.wallMaterial, wallColor: design.wallColor, roofColor: design.roofColor, trimColor: design.trimColor, windowStyle: design.windowStyle }, ov);
    const has = (k) => ov[k] !== undefined && ov[k] !== null;
    const seed = b.seed;
    const r = {};
    r.biome = biome.id;
    // (no extra setback rolled for a flush type: it stands at the sidewalk)
    // (a house built in pairs, type.semi: the pair shares one, so the two halves line up)
    const pairK = type.semi && lot ? B.pairIndex(lot) : -1;
    r.setback = has('setback') ? ov.setback : design || type.flush ? 0 : Math.round(B.rng(pairK >= 0 ? lot.zone + '|pair|' + pairK : seed, 'setback')() * 2 * 10) / 10;
    const custom = Array.isArray(b.footprint) && b.footprint.length >= 3 && !(design && b.pin);
    // a shelter or light tower made bigger or smaller on the map (Scale): its design outline is
    // scaled before it is placed, so it still sits on the lot the way the design says
    const scale = design && design.structure && +ov.scale > 0 && ov.scale !== 1 ? U.clamp(+ov.scale, B.SCALE_MIN, B.SCALE_MAX) : 1;
    const placed = scale !== 1 ? Object.assign({}, design, { footprint: design.footprint.map((p) => [p[0] * scale, p[1] * scale]) }) : design;
    if (b.homePlan && !custom && !design && !has('setback')) r.setback = Math.round((r.setback + MB.homePlan.deeper(lot, type)) * 10) / 10; // (an estate with the depth for it: js/home-plan.js)
    let fp = custom ? B.customFootprint(b.footprint, lot) : design ? B.placeDesign(placed, lot, { rotation: ov.rotation, setback: hasOwn('setback') ? ov.setback : null, pin: b.pin || null }) : B.computeFootprint(lot, type, seed, r.setback, B.garagePlan(b, type, biome));
    if (fp && fp.xf && scale !== 1) { const xf = fp.xf; fp.xf = (p) => xf([p[0] * scale, p[1] * scale]); } // its sections with it
    // (its lot laid out as areas, the building's place on it with them: js/lot-plan.js; not one put somewhere by hand)
    r.lot = null;
    if (b.lotPlan && !custom && !design && !has('setback')) {
      const lp = MB.lotPlan.of(b, lot, type, fp);
      if (lp) { fp = lp.fp; if (!Array.isArray(ov.offset) || !(ov.offset[0] || ov.offset[1])) r.lot = lp.lot; }
    }
    if (b.farmPlan && !custom && !design && !has('setback') && !(Array.isArray(ov.offset) && (ov.offset[0] || ov.offset[1]))) { const fm = MB.farmPlan.of(b, lot, type); if (fm) { fp = fm.fp; r.farm = fm.farm; } } // (the whole farm laid out: js/farm-plan.js)
    if (b.industryPlan && !(r.lot && r.lot.works) && !custom && !design && !has('setback') && !(Array.isArray(ov.offset) && (ov.offset[0] || ov.offset[1]))) { const ip = MB.industryPlan.make(b, lot, type, { floors: has('floors') ? ov.floors : 0 }); if (ip) { fp = ip.fp; r.lot = null; r.industry = ip.industry; } } // (a warehouse, a trucking place, a repair or trade shop, its yard and its floors: js/industry-plan.js)
    if (fp && b.homeGarage) fp = MB.homePlan.addGarage(fp, b.homeGarage, lot);
    // moved by hand on its lot (dragged in Select): [east, north] metres from where it would stand
    const off = Array.isArray(ov.offset) ? ov.offset : null;
    if (fp && off && (off[0] || off[1])) fp = shiftFp(fp, +off[0] || 0, +off[1] || 0);
    if (custom) {
      r.setback = 0;
      r.custom = true;
    }
    // a corner lot's corner cut on the diagonal (type.cornerChamfer metres, Washington's flat-roofed
    // downtown boxes, the L'Enfant plan's corners): the footprint corner nearest the crossing
    if (fp && !r.industry && !design && !custom && type.cornerChamfer > 0 && lot && (type.roofTypes || ['flat']).every((x) => B.flatRoof(x))) {
      const fd = [-fp.frame.v[0], -fp.frame.v[1]], cs = B.cornerSide(lot, fd);
      if (cs) {
        const pg = fp.polygon, n = pg.length;
        let vi = 0, best = -Infinity;
        for (let i = 0; i < n; i++) { const s = pg[i][0] * (fd[0] + cs[0]) + pg[i][1] * (fd[1] + cs[1]); if (s > best) (best = s), (vi = i); }
        const v = pg[vi], a = pg[(vi + n - 1) % n], c = pg[(vi + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lc = Math.hypot(c[0] - v[0], c[1] - v[1]);
        const k = Math.min(type.cornerChamfer, la * 0.25, lc * 0.25);
        if (k > 0.8) {
          const cut = pg.slice(0, vi).concat([[U.r2(v[0] + ((a[0] - v[0]) * k) / la), U.r2(v[1] + ((a[1] - v[1]) * k) / la)], [U.r2(v[0] + ((c[0] - v[0]) * k) / lc), U.r2(v[1] + ((c[1] - v[1]) * k) / lc)]], pg.slice(vi + 1));
          fp = Object.assign({}, fp, { polygon: cut });
          r.chamfer = k;
        }
      }
    }
    r.footprint = fp ? fp.polygon : [];
    const [f0, f1] = type.floors || [1, 2];
    // tallShare: how often the type reaches its top floor count; without it every count is as likely
    const fr0 = B.rng(seed, 'floors')();
    r.floors = has('floors') ? ov.floors : type.tallShare != null && f1 > f0 ? (fr0 < type.tallShare ? f1 : f0 + Math.floor((fr0 - type.tallShare) / (1 - type.tallShare) * (f1 - f0))) : f0 + Math.floor(fr0 * (f1 - f0 + 1));
    if (design) r.floorHeight = design.floorHeight || 3.5;
    if (r.industry) (r.floors = r.industry.storeys), (r.floorHeight = r.industry.high); // (as high as its racks and its trucks want it)
    r.height = Math.round(r.floors * (r.floorHeight || type.floorHeight || 3.2) * 10) / 10;
    if (design && design.structure) structureOf(r, design);
    // Japan's road slant plane (type.slant.road, 1.25 or 1.5; TOKYO_PACKS_PLAN.md J5): nothing may
    // rise above a line climbing that steeply from the far side of the road (the road's width plus
    // the setback counted on both sides). The floors that break it step back on the front face, one
    // storey at a time (r.slant: [[floors below the step, inset in metres], ...]); past three steps,
    // or once a step would leave too shallow a building, the floors stop.
    r.slant = null;
    if (!design && !custom && !r.industry && fp && type.slant && type.slant.road > 0 && !has('floors')) {
      const fh = r.floorHeight || type.floorHeight || 3.2, k = type.slant.road;
      const d0 = B.frontRoadWidth(lot) + 2 * Math.max((type.setbacks || {}).front || 0, B.narrowRoadSetback(lot));
      const steps = [];
      for (let f = 1; f <= r.floors; f++) {
        const need = (f * fh) / k - d0;
        if (need <= 0) continue;
        const inset = Math.ceil(need * 2) / 2;
        if (steps.length && steps[steps.length - 1][1] === inset) continue;
        if (steps.length >= 3 || inset > (fp.d || 0) - 5 || f === 1) {
          r.floors = Math.max(1, f - 1);
          break;
        }
        steps.push([f - 1, inset]);
      }
      if (steps.length) r.slant = steps.filter((st) => st[0] < r.floors);
      if (r.slant && !r.slant.length) r.slant = null;
      r.height = Math.round(r.floors * fh * 10) / 10;
    }
    // an Edo town house's low upper floor (zushi-nikai, LOW_UPPER: its height in metres): the top
    // storey lower than the ground floor, and the eaves with it
    r.lowUpper = null;
    if (!design && !custom && LOW_UPPER[type.id] && r.floors >= 2 && !has('floors')) {
      const fh = r.floorHeight || type.floorHeight || 3.2;
      r.lowUpper = LOW_UPPER[type.id];
      r.height = Math.round(((r.floors - 1) * fh + r.lowUpper) * 10) / 10;
    }
    if (scale !== 1) (r.scale = scale), (r.height = Math.round(r.height * scale * 10) / 10);
    r.wallMaterial = has('wallMaterial') ? ov.wallMaterial : B.pick(B.rng(seed, 'wallMaterial'), design || !B.character(type) || !(type.wallMaterials || []).length ? options(biome.wallMaterials, design ? null : type.wallMaterials, GLOBAL.wallMaterial)
      // a kit building (type.kit: a big box, an office park, COMMERCIAL_KIT_PLAN.md): the plain commercial
      // walls (concrete, glass, metal panel) anywhere, the regional ones (stucco, brick veneer...) only
      // where its regional pack builds in them, leaning to those
      : type.kit && kitWalls(type, biome).length ? kitWalls(type, biome)
      // a shop, a warehouse, a school: any wall its type allows, leaning to the ones the biome builds in
      : type.wallMaterials.map((v) => ({ v, w: (biome.wallMaterials || []).some((o) => o.v === v) ? 2 : 1 })));
    // Brick, stone and log walls come in their own colours; everything else is painted from the biome's palette.
    const MC = MB.defaults.vocab.materialColors;
    const ownColors = MB.defaults.vocab.brickLike.includes(r.wallMaterial) ? (biome.brickColors && biome.brickColors.length ? biome.brickColors : MC.brick) : MC[r.wallMaterial];
    // (a type may keep its own paint: a barn is red or white whatever the pack paints its houses)
    r.wallColor = has('wallColor') ? ov.wallColor : B.pick(B.rng(seed, 'wallColor'), (!design && type.wallColors && type.wallColors.length ? type.wallColors.map((v) => (typeof v === 'string' ? { v, w: 1 } : v)) : null) || ownColors || options(biome.wallColors, null, GLOBAL.wallColor));
    r.windowStyle = has('windowStyle') ? ov.windowStyle : B.pick(B.rng(seed, 'windowStyle'), options(biome.windowStyles, design ? null : type.windowStyles, GLOBAL.windowStyle));
    // A podium tower (TOKYO_PACKS_PLAN.md J7, type.podium: metres): flush to the street up to the
    // podium height, rounded to whole floors, in its own stone and windows; the tower set back above
    // it (view3d builds the cut, r.podium: {floors, inset, all, wallMaterial, wallColor, windowStyle})
    if (!design && !r.industry && type.podium > 0 && r.floors >= 10) {
      const pf = Math.round(type.podium / (r.height / r.floors)), prng = B.rng(seed, 'podium');
      if (pf >= 2 && pf < r.floors - 1) {
        const pm = (type.podiumMaterials || [])[Math.floor(prng() * (type.podiumMaterials || []).length)] || r.wallMaterial;
        const pc = MC[pm] ? B.pick(prng, MC[pm]) : r.wallColor;
        const pw = (type.podiumWindows || [])[Math.floor(prng() * (type.podiumWindows || []).length)] || r.windowStyle;
        r.podium = { floors: pf, inset: type.podiumInset || 6, all: !!type.podiumAll, wallMaterial: pm, wallColor: pc, windowStyle: pw };
      }
    }
    // (a type may keep its own trim, type.trimColors: a traditional Japanese house's dark wood)
    r.trimColor = has('trimColor') ? ov.trimColor : B.pick(B.rng(seed, 'trimColor'), !design && type.trimColors && type.trimColors.length ? type.trimColors.map((v) => (typeof v === 'string' ? { v, w: 1 } : v)) : options(biome.trimColors, null, GLOBAL.trimColor));
    // Roof: pick from the overlap, then fit it to the footprint.
    const roofOpts = options(biome.roofTypes, type.roofTypes, GLOBAL.roof);
    let roof = has('roof') ? ov.roof : B.pick(B.rng(pairK >= 0 ? lot.zone + '|pair|' + pairK : seed, 'roof'), roofOpts); // (a semi-detached pair: one roof shape for both)
    const plan = fp ? B.roofPlan(fp) : null;
    if (!has('roof') && fp) {
      const allowed = (t) => roofOpts.some((o) => o.v === t);
      const ratio = Math.max(fp.w, fp.d) / Math.max(1, Math.min(fp.w, fp.d));
      if (fp.area > 700 && !B.flatRoof(roof) && (allowed('flat') || allowed('parapet'))) roof = allowed('flat') ? 'flat' : 'parapet'; // very large
      else if (roof === 'gable' && ratio < 1.15 && allowed('hip')) roof = 'hip'; // near-square
    }
    if (r.industry && !B.flatRoof(roof) && MB.industry3d.flat(r.industry)) roof = 'flat'; // (a hall too deep for a pitched roof: js/industry-3d.js)
    const picked = roof; // before the outline has its say: a wing piece may still carry it
    // a grand house, or a type that never has a flat roof (a Cape, a colonial), is not left
    // flat-topped by its lot's shape: it gets a hip climbing in from every wall instead
    const stately = type.id === 'mansion' || !!type.grand || !roofOpts.some((o) => B.flatRoof(o.v));
    if (fp && !B.flatRoof(roof)) {
      if (!plan || (plan.kind === 'skin' && ((!has('roof') && !stately) || (design && design._curved)))) roof = 'flat'; // left to chance (or curved in), an outline with dents stays flat
      else if (plan.kind === 'tent') roof = 'hip'; // odd angles: every wall gets a slope up to one point
      else if (plan.kind === 'skin') {
        roof = 'hip'; // asked for: every wall gets a slope climbing inwards
        r.roofSkin = true;
      }
    }
    r.roof = roof;
    r.ridge = null;
    r.roofSpan = 0;
    // (type.eavesFront: an Edo town house's eaves to the street, its ridge along the street whatever
    // the plot's shape)
    // (type.orient 'ns': the ridge north-south, along whichever of the outline's sides runs nearer it)
    const eavesAlong = type.eavesFront && fp && fp.frame && fp.frame.v && (roof === 'gable' || roof === 'irimoya' || roof === 'hip') ? [fp.frame.v[1], -fp.frame.v[0]] : orientNS(type) && fp && (roof === 'gable' || roof === 'irimoya' || roof === 'hip') ? [0, 1] : null;
    if (fp && !B.flatRoof(roof)) roofOn(r, plan, fp.polygon, roof, fp, eavesAlong);
    // an estate house of a main part and lower wings (computeFootprint parts): each piece with its
    // own floors and roof, for the 3D view to build like a design's sections. r.footprint stays the
    // whole outline, which the yard, garden and trees go by.
    r.massing = null;
    r.bowDoor = null;
    r.carriageway = null;
    r.sideGallery = fp && fp.sideGallery ? fp.sideGallery : null; // (a side-hall shotgun's gallery: view3d sideGallery)
    r.garage = fp && fp.garage ? fp.garage : null;
    if (fp && fp.parts && !design && !custom && (fp.garage || (!has('floors') && (r.floors >= 2 || fp.parts.low.some((l) => l.bay || l.up))))) { // (a bay even on one floor: a Chicago bungalow's; a camelback's back)
      const piece = (poly, floors, gar, bay, turret) => {
        const pf = B.framed(poly, 0), pl = B.roofPlan(pf), fh = gar ? 2.9 : r.floorHeight || type.floorHeight || 3.2;
        let pr = bay ? (turret && pl ? 'hip' : 'flat') : B.flatRoof(picked) ? picked : !pl ? 'flat' : pl.kind === 'tent' || pl.kind === 'skin' ? 'hip' : picked;
        if (pl && pl.kind === 'wings' && ['cross-gable', 'mansard'].includes(pr)) pr = pr === 'mansard' ? 'hip' : 'gable';
        if (gar && !B.flatRoof(pr)) pr = pr === 'hip' || pr === 'mansard' || pr === 'pyramid' || pr === 'irimoya' ? 'hip' : 'gable'; // a garage keeps a plain roof
        const o = { footprint: poly, z: 0, floors, floorHeight: fh, height: Math.round(floors * fh * 10) / 10, roof: pr, ridge: null, roofSpan: 0, roofParts: null, facades: null };
        if (gar) {
          // its doors on the side that faces the street, a window in each other wall it shows
          // (from the lot's frame: r.frontDir is only set further down, and a garage read before it
          // took every lot as facing south)
          const fd = fp && fp.frame ? [-fp.frame.v[0], -fp.frame.v[1]] : r.frontDir || [0, -1];
          o.facades = poly.map((p, i) => {
            const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len;
            // (an alley garage's doors face the other way: onto the alley behind)
            if ((gar.alley ? -1 : 1) * (nx * fd[0] + ny * fd[1]) > 0.9 && len >= gar.bays * 2.9) {
              const pair = gar.bays === 2 && B.rng(seed, 'garage-door')() < 0.5;
              const doors = pair ? [{ x: len / 2, w: 4.9 }] : Array.from({ length: gar.bays }, (_, k) => ({ x: len / 2 + (k - (gar.bays - 1) / 2) * 3.1, w: 2.6 }));
              return { windows: 0, spacing: 3, door: null, openings: doors.map((d) => ({ kind: 'door', door: pair ? 'garage-double' : 'garage', x: d.x, z: 1.1, w: d.w, h: 2.2 })) };
            }
            return { windows: len >= 3 ? 1 : 0, spacing: Math.max(3, len), door: null };
          });
          if (!gar.attached) o.detached = true;
        }
        if (bay) {
          // a bay: a window on every facet facing out, none on the side against the house
          o.facades = poly.map((p, i) => {
            const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
            const inner = G.pointInPoly(fp.parts.main, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); // (the side along the house, just inside its wall)
            return { windows: !inner && len >= 0.9, windowStyle: null, spacing: Math.round(len * 980) / 1000, door: null, doorType: null, openings: null, bulge: 0 };
          });
        }
        if (!B.flatRoof(pr)) roofOn(o, pl, poly, pr, pf);
        return o;
      };
      // (a round or angled bay carried up a floor past the cornice as a turret under a cone or a
      // pyramid, type.turret how often: Washington's Romanesque rows)
      const turret = (l) => !!(l.bay && l.bay !== 'square' && type.turret && B.rng(seed, 'turret')() < type.turret);
      r.massing = { main: piece(fp.parts.main, r.floors), wings: fp.parts.low.map((l) => { const tu = turret(l); return Object.assign(piece(l.poly, l.bay ? r.floors + (tu ? 1 : 0) : l.up ? r.floors + l.up : l.court ? U.clamp(r.floors - 1, Math.min(2, r.floors), 3) : l.floors || Math.max(1, r.floors - 1), l.garage, l.bay, tu), l.bay ? { bay: l.bay } : {}, tu ? { turret: true } : {}); }) };
      if (fp.bowDoor) r.bowDoor = fp.bowDoor;
      // (a courtyard house: the carriageway's gates in the front and the courtyard behind, for the
      // 3D view and the garden)
      if (fp.rearCourt) r.carriageway = { at: fp.rearCourt.gate, door: fp.rearCourt.door, w: fp.rearCourt.w, court: fp.rearCourt.court };
    }
    const flatRoof = B.flatRoof(roof);
    r.roofMaterial = has('roofMaterial') ? ov.roofMaterial : flatRoof ? 'membrane' : B.pick(B.rng(seed, 'roofMaterial'), options((biome.roofMaterials || []).filter((o) => o.v !== 'membrane'), type.roofMaterials || null, GLOBAL.roofMaterial)); // (a type may keep to its own: type.roofMaterials)
    // (a type may keep its own roof paint, type.roofColors: rural Japan's tin sheathing an old thatch
    // in red, blue or green)
    const typeRoofK = !design && !flatRoof && type.roofColors && type.roofColors.length ? type.roofColors.map((v) => (typeof v === 'string' ? { v, w: 1 } : v)) : null;
    r.roofColor = has('roofColor') ? ov.roofColor : B.pick(B.rng(seed, 'roofColor'), typeRoofK || (!flatRoof && MC[r.roofMaterial]) || options(biome.roofColors, null, GLOBAL.roofColor));
    // A shop type with trades (Northeast Colonial's) is one of them: antiques, a boutique, a marine supply, a
    // realtor. With a unitWidth it is a row of shops along the front (r.shops), each its own trade,
    // the next one along never the same as its neighbour where a second pick can help it.
    const AWN = { boutique: 0.6, antique: 0.3, marine: 0.35, realtor: 0.2, gifts: 0.55, gallery: 0.25, outfitter: 0.4, chandlery: 0.3, books: 0.45, general: 0.2, icecream: 0.7, seafood: 0.4, cafe: 0.55, bakery: 0.6, restaurant: 0.45, grocer: 0.5, market: 0.7, barber: 0.2, bar: 0.15, pub: 0.15, salon: 0.3 };
    const tr = B.rng(seed, 'trade'), trades = Array.isArray(type.trades) && type.trades.length ? type.trades : null;
    // (a trade may name its venue's kind after a slash, 'bar/sports', 'bar/beerhall' (js/interiors.js
    // I.VENUES): r.trade the trade, r.venue the kind; a type may pin one for all its trades, venue)
    const tradeOf = (t) => (typeof t === 'string' && t.includes('/') ? t.slice(0, t.indexOf('/')) : t), venueOf = (t) => type.venue || (typeof t === 'string' && t.includes('/') ? t.slice(t.indexOf('/') + 1) : null);
    const tr0 = trades ? B.pick(tr, trades) : null;
    r.trade = tradeOf(tr0);
    r.venue = venueOf(tr0) || null;
    r.shops = null;
    if (trades && type.unitWidth > 0 && fp && !design) {
      const n = U.clamp(Math.round(fp.w / type.unitWidth), 1, type.maxUnits || 4);
      r.shops = [];
      for (let k = 0; k < n; k++) {
        let t = k ? B.pick(tr, trades) : tr0;
        if (k && tradeOf(t) === r.shops[k - 1].trade) t = B.pick(tr, trades);
        for (let i = 0; k && i < 12 && tradeOf(t) === r.shops[k - 1].trade; i++) t = B.pick(B.rng(seed, 'trade-again' + k + '/' + i), trades); // (never two of one trade side by side: js/storefront-rules.js)
        const tt = tradeOf(t);
        r.shops.push({ trade: tt, venue: venueOf(t), door: tr() < 0.5 ? 'left' : 'right', awning: tr() < (AWN[tt] || 0.3), sign: tr() < 0.8 });
      }
    }
    r.spans = null;
    if (r.lot && r.lot.fuel) { const row = MB.fuelPlan.row(b, r); r.trade = null; r.venue = r.lot.jp ? 'place:jp-gas-room' : 'place:gas-mart'; r.shops = row ? row.shops : null; r.spans = row ? row.spans : null; }
    // New Orleans: a house up on brick piers (type.piers [min, max] metres, the floor's height, with
    // lattice between them), and shutters beside the windows (type.shutters 'louvered' | 'batten' |
    // 'mixed': batten on the ground floor, louvered above; type.shutterShare how often), coloured
    // from the pack's shutterColors
    r.piers = false;
    if (Array.isArray(type.piers) && !design && !has('foundation')) {
      r.foundation = Math.round((type.piers[0] + B.rng(seed, 'piers')() * (type.piers[1] - type.piers[0])) * 100) / 100;
      r.piers = true;
    }
    r.shutters = type.shutters && !design && B.rng(seed, 'shutters')() < (type.shutterShare != null ? type.shutterShare : 1) ? type.shutters : null;
    if (design && ['louvered', 'batten', 'mixed'].includes(design.shutters)) r.shutters = design.shutters; // (a design's own)
    // Okinawan modernism's sun screens (type.sunScreen 'fins' | 'hana-block', or a list to pick
    // from; type.sunScreenShare how often): deep concrete fins up the walls, or a skin of breeze
    // block over the front
    {
      const ss = type.sunScreen, sr = B.rng(seed, 'sun-screen');
      r.sunScreen = ss && !design && sr() < (type.sunScreenShare != null ? type.sunScreenShare : 1) ? (Array.isArray(ss) ? ss[Math.floor(sr() * ss.length)] : ss) : null;
    }
    r.shutterColor = r.shutters && design && design.shutterColor ? design.shutterColor : r.shutters ? B.pick(B.rng(seed, 'shutterColor'), options(biome.shutterColors, null, r.shutters === 'rolling' ? '#b9bcbf' : '#2f4a3a')) : null;
    // Small seeded variations.
    const fr = B.rng(seed, 'features');
    const feats = [];
    const residential = (type.fills || []).some((f) => f.use === 'residential');
    // a type may set its own odds (type.odds): a Cape nearly always has its chimney, a captain's
    // house now and then a widow's walk (the cupola)
    const od = type.odds || {};
    // (a type whose porches are all stoops, B.stoopsOnly: a city row house's or tenement's front steps, at any height)
    if ((residential || od.porch != null) && (r.floors <= 3 || B.stoopsOnly(type)) && fr() < (od.porch != null ? od.porch : 0.45)) feats.push('porch');
    if ((residential || od.chimney != null) && r.floors <= 3 && roof !== 'flat' && fr() < (od.chimney != null ? od.chimney : 0.5)) feats.push('chimney');
    if ((roof === 'gable' || roof === 'gambrel') && r.floors <= 3 && fr() < (od.dormers != null ? od.dormers : 0.3) && (residential || od.dormers != null)) feats.push('dormers');
    if (B.flatRoof(roof) && fr() < 0.6) feats.push('ac-units');
    if (od.cupola && !B.flatRoof(roof) && fr() < od.cupola) feats.push('cupola'); // (a mill's stair tower too)
    // a New York walk-up's iron fire escape down the front, and a wooden water tank on the roof of
    // anything tall enough to need its own water pressure (odds only types that have them set)
    if (od.fireEscape && r.floors >= 4 && fr() < od.fireEscape) feats.push('fire-escape');
    if (od.waterTower && B.flatRoof(roof) && r.floors >= 5 && fr() < od.waterTower) feats.push('water-tower');
    // Washington's penthouse: a storey of glass or metal panel set back on the flat roof (its own
    // roll, so the rolls after it stay where they were for buildings already on a map)
    if (od.penthouse && B.flatRoof(roof) && r.floors >= 6 && B.rng(seed, 'penthouse-roll')() < od.penthouse) feats.push('penthouse');
    // a mountain lodge's balconies on every upper floor
    if (od.balconies && r.floors >= 2 && fr() < od.balconies) feats.push('balconies');
    // Japan (the Tokyo packs; each its own roll, so older buildings keep theirs): concrete
    // balconies across the front with laundry poles and an AC unit each; AC units on a house's
    // walls; an apato's open walkway and steel stair; vending machines and bicycles at the front
    const roll = (k) => B.rng(seed, k)();
    if (od.jpBalconies && r.floors >= 2 && roll('jp-balconies') < od.jpBalconies) feats.push('jp-balconies');
    if (od.laundry && feats.includes('jp-balconies') && roll('laundry') < od.laundry) feats.push('laundry');
    if (od.wallAc && roll('wall-ac') < od.wallAc) feats.push('wall-ac');
    if (od.outsideGallery && r.floors >= 2 && roll('outside-gallery') < od.outsideGallery) feats.push('outside-gallery');
    if (od.vending && roll('vending') < od.vending) feats.push('vending');
    if (od.bikeRack && roll('bike-rack') < od.bikeRack) feats.push('bike-rack');
    // the old low city (tky-shitamachi): a shop's noren over its door, red paper lanterns either
    // side of an izakaya's, pots of plants out on the lane along the front, a steel drying deck on
    // the roof
    if (od.noren && roll('noren') < od.noren) feats.push('noren');
    if (od.chochin && roll('chochin') < od.chochin) feats.push('chochin');
    if (od.rojiPots && roll('roji-pots') < od.rojiPots) feats.push('roji-pots');
    if (od.dryingDeck && r.floors >= 2 && roll('drying-deck') < od.dryingDeck) feats.push('drying-deck');
    // the station fronts (tky-ekimae): a lit sign box on every upper floor, each a different
    // tenant's; a tall sign board standing out from the front near a corner, tenants' panels stacked
    // up it (tate-kanban); a pachinko parlour's huge lit fascia; a sign on a frame on the roof
    if (od.floorSigns && r.floors >= 2 && roll('floor-signs') < od.floorSigns) feats.push('floor-signs');
    if (od.tateKanban && r.floors >= 3 && roll('tate-kanban') < od.tateKanban) feats.push('tate-kanban');
    if (od.bigFascia && roll('big-fascia') < od.bigFascia) feats.push('big-fascia');
    if (od.roofSign && roll('roof-sign') < od.roofSign) feats.push('roof-sign');
    // a big video screen high on the front, at the corner end (phase 3b: the scramble crossings)
    if (od.screen && r.floors >= 4 && roll('screen') < od.screen) feats.push('screen');
    if (od.truckRamp && r.floors >= 3 && roll('truck-ramp') < od.truckRamp) feats.push('truck-ramp'); // a logistics centre's spiral ramp at one end (view3d truckRamp)
    // Okinawa (OKINAWA_PACKS_PLAN.md): water tanks on the roof (on a stand behind a house with a
    // pitched roof), a shisa on the parapet or the ridge, breeze-block screens on the front, a flat
    // roof used as a terrace, rebar left standing for the next storey, an open stair up the front
    // corner behind a breeze-block screen
    if (od.roofTank && roll('roof-tank') < od.roofTank) feats.push('roof-tank');
    if (od.shisa && roll('shisa') < od.shisa) feats.push('shisa');
    if (od.hanaBlock && roll('hana-block') < od.hanaBlock) feats.push('hana-block');
    if (od.roofTerrace && B.flatRoof(roof) && roll('roof-terrace') < od.roofTerrace) feats.push('roof-terrace');
    if (od.rebarStubs && B.flatRoof(roof) && r.floors <= 3 && roll('rebar-stubs') < od.rebarStubs) feats.push('rebar-stubs');
    if (od.outsideStair && r.floors >= 2 && roll('outside-stair') < od.outsideStair) feats.push('outside-stair');
    // a main street's canopy: a concrete slab cantilevered out over the pavement at the first floor
    if (od.sidewalkCanopy && r.floors >= 2 && roll('sidewalk-canopy') < od.sidewalkCanopy) feats.push('sidewalk-canopy');
    // the villages (phase 4): the amahaji, a deep tiled eave on posts along the front of a one- or
    // two-storey house; a pottery's climbing kiln stepping up behind its workshop
    if (od.amahaji && r.floors <= 2 && roll('amahaji') < od.amahaji) feats.push('amahaji');
    if (od.climbingKiln && roll('climbing-kiln') < od.climbingKiln) feats.push('climbing-kiln');
    // the base towns (phase 5): a bar's neon sign over the door with its licence placard; a fuel
    // depot's storage tanks inside a bund on the lot behind the office
    if (od.neon && roll('neon') < od.neon) feats.push('neon');
    if (od.storageTanks && roll('storage-tanks') < od.storageTanks) feats.push('storage-tanks');
    // New Orleans iron: a roofed gallery over the sidewalk on iron columns at the kerb, one deck or
    // two (type.ironGallery 'single' | 'double', odds.ironGallery how often: r.galleryDecks), or else
    // a shallow iron balcony across the front at the second floor (odds.ironBalcony)
    r.galleryDecks = 0;
    if (type.ironGallery && r.floors >= 2 && fr() < (od.ironGallery != null ? od.ironGallery : 1)) {
      feats.push('iron-gallery');
      r.galleryDecks = type.ironGallery === 'double' && r.floors >= 3 ? 2 : 1;
    } else if (od.ironBalcony && r.floors >= 2 && fr() < od.ironBalcony) feats.push('iron-balcony');
    // a Creole front's abat-vent: a little pent roof over the ground floor's doors at the second
    // floor line, on brackets, no posts (its own roll; never under a gallery or a balcony)
    if (od.abatVent && !feats.includes('iron-gallery') && !feats.includes('iron-balcony') && B.rng(seed, 'abat-vent')() < od.abatVent) feats.push('abat-vent');
    // parapet gable ends (odds.parapetGables): a side-gabled Creole roof's end walls carried up past
    // the slopes, straight or stepped, the chimneys in them (its own roll)
    if (od.parapetGables && roof === 'gable' && B.rng(seed, 'parapet-gables')() < od.parapetGables) feats.push('parapet-gables');
    // a bracketed front overhang over the steps (odds.frontOverhang: New Orleans shotguns; the porch
    // then a stoop under it, yard.js Y.porches)
    if (od.frontOverhang && r.floors <= 2 && B.rng(seed, 'front-overhang')() < od.frontOverhang) feats.push('front-overhang');
    // quoins up the front corners (odds.quoins: New Orleans shotguns)
    if (od.quoins && B.rng(seed, 'quoins')() < od.quoins) feats.push('quoins');
    // an Art Deco tower's stepped crown and mast
    if (od.decoCrown && B.flatRoof(roof) && r.floors >= 20 && fr() < od.decoCrown) feats.push('deco-crown');
    // the pieces only this kind of building has
    const ch = B.character(type);
    if (ch === 'church') feats.push('steeple');
    else if (ch === 'firehouse') feats.push('engine-bays');
    else if (type.carBarn) feats.push('car-bays'); // a streetcar barn: a row of arched car doors across its front (view3d)
    else if (ch === 'gas') feats.push('pump-canopy');
    else if (ch === 'strip' || ch === 'plaza') feats.push('shop-canopy');
    else if (ch === 'shop' && r.trade) {
      // a shop with a trade (Northeast Colonial's): a sign hanging over the walk, often an awning, no flat canopy
      feats.push('blade-sign');
      if (!r.shops && fr() < (r.trade === 'boutique' ? 0.65 : AWN[r.trade] || 0.3)) feats.push('awnings');
    }
    else if (ch === 'shop') feats.push('shop-canopy');
    else if (ch === 'shack') {
      // a seafood shack or an ice cream stand: its sign over the door, an awning more often than not
      feats.push('blade-sign');
      if (fr() < (AWN[r.trade] || 0.4)) feats.push('awnings');
    }
    else if (ch === 'inn') feats.push('blade-sign'); // an inn: a house, with its board hung out front
    else if (ch === 'bankhall') {
      if (fr() < 0.6) feats.push('portico');
      feats.push('blade-sign');
    }
    else if (ch === 'convenience') feats.push('shop-canopy', 'fascia');
    else if (ch === 'fastfood') feats.push('fascia', 'entry-tower');
    else if (ch === 'donut') feats.push('fascia');
    else if (ch === 'pharmacy' || ch === 'bigbox') feats.push('fascia', 'entrance-canopy');
    else if (ch === 'bank') feats.push('entrance-canopy');
    else if (ch === 'restaurant' && fr() < 0.6) feats.push('awnings');
    // a hotel's porte-cochere reaches 8.4 m out over its drive: only where the front yard has room for it; a
    // hotel built to the sidewalk keeps just its sign on the roof (it used to stand its canopy in the street)
    else if (ch === 'hotel') feats.push(!type.streetWall && !type.flush && ((type.setbacks && type.setbacks.front) || 0) + (r.setback || 0) >= 8 ? 'porte-cochere' : 'roof-sign');
    else if (ch === 'warehouse' || ch === 'workshop') feats.push('loading-doors');
    else if (ch === 'fishhouse') feats.push('loading-doors', 'blade-sign'); // a lobster pound, a bait shop: its sign by the door
    else if (ch === 'haybarn' || ch === 'treefarm' || ch === 'canefield') feats.push('loading-doors'); // a barn's big doors
    else if (B.FARMS.includes(ch)) feats.push('blade-sign'); // a farm stand: its sign by the door
    else if (ch === 'factory') {
      feats.push('loading-doors');
      if (B.flatRoof(roof)) feats.push('roof-monitors'); // rows of north lights along the roof
      // (type.odds.smokestack: a works that burns nothing, a Tokyo laundry, says 0)
      if (fr() < (type.odds && type.odds.smokestack != null ? type.odds.smokestack : 0.75)) feats.push('smokestack');
    }
    // a ridge ventilator along a pitched roof (odds.ridgeVent: rural Japan's tea factory; its own roll)
    if (type.odds && type.odds.ridgeVent && !B.flatRoof(roof) && B.rng(seed, 'ridge-vent')() < type.odds.ridgeVent) feats.push('ridge-vent');
    // (and a works that isn't a factory may burn something too: a Tokyo bathhouse's boiler stack)
    if (ch !== 'factory' && type.odds && type.odds.smokestack > 0 && fr() < type.odds.smokestack) feats.push('smokestack');
    else if (ch === 'school') feats.push('entrance-canopy');
    else if (ch === 'hall') {
      // (a movie palace has its marquee and blade instead, view3d.js: no columns, no cupola)
      const movie = /movie|theat/.test(type.id || '');
      if (!movie) feats.push('portico');
      // (a Las Vegas wedding chapel always has its steeple, view3d.js; a casino hall none)
      if ((fr() < 0.7 || type.id === 'lvs-wedding-chapel') && !movie && !/casino/.test(type.id || '')) feats.push('cupola');
    }
    r.features = design ? (design.features || []).filter((x) => !(x === 'chimney' && B.flatRoof(roof))) : feats;
    if (r.industry) MB.industry3d.finish(r, seed); // (its docks, its roof and its steps are its plan's: js/industry-3d.js)
    r.frontDir = fp ? [Math.round(-fp.frame.v[0] * 1000) / 1000, Math.round(-fp.frame.v[1] * 1000) / 1000] : null; // the way the front door faces
    // a corner lot's side street (type.cornerGallery: New Orleans galleries wrap round the corner):
    // r.corner, the way the side wall on that street faces
    if (!design && type.cornerGallery && feats.includes('iron-gallery') && r.frontDir && lot) {
      const cs = B.cornerSide(lot, r.frontDir);
      if (cs) r.corner = cs;
    }
    if (design && fp && !custom) {
      // facade rules, one per side of the footprint, written out so an engine needs nothing else
      r.design = design.id;
      r.facades = fp.polygon.map((p, i) => facadeOf(B.sideRule(design, i), r.windowStyle));
      if (design.spire > 0) r.spire = design.spire;
      if (design.foundation != null) r.foundation = U.clamp(+design.foundation || 0, 0, 2.5); // metres the ground floor stands up
      // the design's other sections, moved with the main outline and written out the same way
      const secs = [];
      for (const sc of design.sections || []) {
        if (sc.buried) continue; // (rooms under the ground, nothing over it: js/inside-live.js)
        if (!sc.footprint || sc.footprint.length < 3 || !fp.xf) continue;
        let poly = P.round(sc.footprint.map(fp.xf));
        if (P.area(poly) < 0) continue;
        const sfp = B.framed(poly, 0), floorHeight = sc.floorHeight || design.floorHeight || 3.5, floors = Math.max(1, sc.floors | 0);
        let sroof = sc.roof || 'flat';
        const splan = B.roofPlan(sfp);
        if (!B.flatRoof(sroof)) {
          if (!splan || (splan.kind === 'skin' && sc._curved)) sroof = 'flat'; // (a curve bent in: see B.flatDesign)
          else if (splan.kind === 'tent' || splan.kind === 'skin') sroof = 'hip';
        }
        const o = { id: sc.id, name: sc.name || '', footprint: poly, z: Math.round(B.sectionBase(design, sc) * 100) / 100, floors, floorHeight, height: Math.round(floors * floorHeight * 10) / 10, roof: sroof, ridge: null, roofSpan: 0, roofParts: null };
        if (!B.flatRoof(sroof) && splan.kind === 'skin') o.roofSkin = true;
        if (!B.flatRoof(sroof)) roofOn(o, splan, poly, sroof, sfp);
        if (sc.spire > 0) o.spire = sc.spire;
        // (a section's own walls and colours: a meeting house's white wooden steeple stages on a brick tower)
        for (const k of ['wallMaterial', 'wallColor', 'trimColor', 'roofColor', 'roofMaterial', 'windowStyle']) if (sc[k]) o[k] = sc[k];
        if (sc.features && sc.features.length) o.features = sc.features.slice(); // (a rotunda's dome)
        if (sc.structure) structureOf(o, sc);
        // a part on the ground standing clear of the main part (a shed, a gazebo, a garage across
        // the yard) stands on its own ground like a generated detached garage, not on the main
        // part's floor level, where its pad would hang over falling ground
        if (!sc.on && !o.z && fp.polygon.length >= 3 && !P.intersect([{ polygon: poly }], P.offset([{ polygon: fp.polygon }], 0.5), 0.01).length) o.detached = true;
        o.facades = poly.map((p, i) => facadeOf(B.sideRule(sc, i), r.windowStyle));
        secs.push(o);
      }
      if (secs.length) r.sections = secs;
    }
    if (!design && !custom && fp && B.FARMS.includes(ch)) farmstead(r, lot, fp, type, seed);
    if (!design && !custom && fp && type.elevator) grainElevator(r, lot, fp, type, seed);
    if (!design && !custom && fp && lot && type.gatehouse) gatehouse(r, lot, fp, type, seed);
    if (!design && !custom && fp && lot && type.torii) shrineTorii(r, lot, fp, type, seed);
    if (!design && !custom && fp && (ch === 'plaza' || ch === 'mall')) retailCenter(r, lot, fp, type, seed);
    if (!design && !custom && fp && (ch === 'apartments' || ch === 'townhomes')) homesComplex(r, lot, fp, type, seed);
    if (!design && !custom && fp && B.UPSTAIRS.includes(type.id)) r.stair = B.stairOf(b, r);
    if (made()) r.made = made();
    // (a lot that runs into the water, for a kind of place with a waterfront: js/shore-plan.js)
    const shore = MB.shorePlan && MB.lotRules.WATERSIDE[ch] ? MB.shorePlan.of(b, lot, type, r) : MB.campusPlan && design && MB.campusPlan.KINDS.includes(design.grounds) ? MB.campusPlan.of(b, lot, type, r, design.grounds) : design && design.grounds === 'rest' && MB.restPlan ? MB.restPlan.of(b, lot, r, design) : null; if (shore) r.shore = shore;
    if (b.homePlan && !b.homeInner && !custom && !design && MB.homePlan.takes(type)) return MB.homePlan.finish(b, lot, design, type, r); // (a home's yard laid out as areas: js/home-plan.js)
    if (b.homePlan && !custom && !design && MB.niwa && MB.niwa.takes(type)) return MB.niwa.finish(b, lot, type, r); // (a Japanese home's: js/niwa.js)
    return r;
  };

  // A building that stands on the map, written out as a design of its own: the outline, floors,
  // roof and look it has now, its front side at the bottom of the drawing. Returns the design and
  // the pin that keeps the building exactly where it stands once it follows that design.
  B.toDesign = function (b) {
    const r = b.resolved;
    if (!r || !r.footprint || r.footprint.length < 3) return null;
    const type = B.type(b.buildingType), lot = D.get(LOTS, b.lot);
    const fp = P.area(r.footprint) < 0 ? r.footprint.slice().reverse() : r.footprint, n = fp.length;
    const lenOf = (i) => G.dist(fp[i][0], fp[i][1], fp[(i + 1) % n][0], fp[(i + 1) % n][1]) || 1;
    const normal = (i) => [(fp[(i + 1) % n][1] - fp[i][1]) / lenOf(i), -(fp[(i + 1) % n][0] - fp[i][0]) / lenOf(i)];
    // the door it has now says which side is the front, and where along it the door is
    const spot = MB.yard ? MB.yard.door(b, fp) : null, fd = r.frontDir || [0, -1];
    let front = 0, best = -Infinity;
    for (let i = 0; i < n; i++) {
      const nm = normal(i), score = (nm[0] * fd[0] + nm[1] * fd[1]) * 1000 + lenOf(i);
      if (lenOf(i) >= 2.2 && score > best) (best = score), (front = i);
    }
    const doorSide = spot ? spot.i : front, doorAt = spot ? U.clamp(spot.d / lenOf(doorSide), 0.05, 0.95) : 0.5;
    // turned so the front looks down the drawing, around the middle of the outline
    const nf = normal(front), c = P.centroid(fp), al = -Math.PI / 2 - Math.atan2(nf[1], nf[0]), cs = Math.cos(al), sn = Math.sin(al);
    const footprint = fp.map((p) => [U.r2((p[0] - c[0]) * cs - (p[1] - c[1]) * sn), U.r2((p[0] - c[0]) * sn + (p[1] - c[1]) * cs)]);
    const blank = b.yard && b.yard.blank && b.yard.blank.length && MB.yard ? MB.yard.sides(fp, r.frontDir).map((sd) => b.yard.blank.includes(sd)) : null;
    const rules = [];
    for (let i = 0; i < n; i++) {
      const e = { side: i };
      if (i === doorSide) e.door = Math.round(doorAt * 20) / 20;
      if (blank && blank[i]) e.windows = false;
      if (Object.keys(e).length > 1) rules.push(e);
    }
    const flat = B.flatRoof(r.roof);
    const design = {
      id: D.uid('d', DESIGNS), name: (lot && lot.name) || type.name || 'Building', footprint, frontSide: front, floors: r.floors, floorHeight: r.floorHeight || type.floorHeight || 3.2,
      roof: r.roof, roofMaterial: flat ? null : r.roofMaterial || null, buildingType: b.buildingType, wallMaterial: r.wallMaterial || null, wallColor: r.wallColor || null, roofColor: r.roofColor || null, trimColor: r.trimColor || null,
      windowStyle: r.windowStyle || null, features: (r.features || []).filter((x) => ['cupola', 'dome', 'gold-dome', 'great-dome', 'pediment', 'portico', 'chimney', 'ac-units', 'fire-escape', 'water-tower', 'penthouse', 'deco-crown', 'balconies', 'iron-balcony', 'abat-vent', 'parapet-gables', 'quoins', 'front-overhang', 'jp-balconies', 'laundry', 'wall-ac', 'outside-gallery', 'vending', 'bike-rack', 'noren', 'chochin', 'roji-pots', 'drying-deck', 'floor-signs', 'tate-kanban', 'big-fascia', 'roof-sign', 'screen', 'truck-ramp'].includes(x)), facadeRules: rules, sections: [],
    };
    return { design, pin: { x: U.r2(c[0]), y: U.r2(c[1]), ang: -al } };
  };
  // Make a design from a building and have the building follow it, standing where it stood.
  B.bringIntoDesigner = function (b) {
    const made = B.toDesign(b);
    if (!made) return null;
    D.transact('Bring building into the designer', () => {
      D.add(DESIGNS, made.design);
      // what the design now says is no longer held on the building, or the building would not follow its design
      const ov = b.overrides && b.overrides.biome ? { biome: b.overrides.biome } : {};
      D.update(BUILD, b.id, { designId: made.design.id, pin: made.pin, footprint: undefined, source: undefined, overrides: ov, locked: [], manual: true });
    });
    return made.design;
  };
  // Why a building needs attention, or null.
  function flagFor(b, lot, resolved) {
    if (!resolved.footprint.length) return 'no-room';
    if (b.footprint && b.footprint.length >= 3) {
      if (P.diff([{ polygon: resolved.footprint }], [{ polygon: lot.polygon }], 2).length) return 'outline-outside-lot';
    } else if (b.designId && P.diff([{ polygon: resolved.footprint }], [{ polygon: lot.polygon }], 2).length) return 'design-too-big';
    if (lot.zone || lot.lane) return null;
    const box = G.bbox(resolved.footprint);
    for (const s of D.list(R.SEGS)) {
      const g = R.geo(s), half = R.dims(s).total / 2, gb = g.bbox;
      if (gb[2] + half < box[0] || gb[0] - half > box[2] || gb[3] + half < box[1] || gb[1] - half > box[3]) continue;
      if (P.intersect([{ polygon: resolved.footprint }], Z.roadCorridor(s), 0.5).length) return 'overlaps-road';
    }
    return lot.orphaned ? 'orphaned' : null;
  }
  B.FLAGS = { 'outline-outside-lot': 'This outline reaches past its lot. Drag the lot\'s corners out to take it in, or reshape the outline.', 'no-room': 'The lot is too small for this building type.', 'design-too-big': 'This design is bigger than its lot and sticks out past the edge.', 'overlaps-road': 'This building now overlaps a road.', orphaned: 'The road this lot fronted was removed.' };

  // ---- edits -------------------------------------------------------------------------------

  // what changes with a building's type: it becomes another place, its lot laid out as a new one's (js/lot-plan.js)
  B.retype = (b, ty) => Object.assign({ buildingType: ty }, ty !== b.buildingType && !b.lotPlan && MB.lotPlan.takes(B.type(ty)) ? { lotPlan: 1 } : {}, ty !== b.buildingType && !b.frontPlan && MB.frontPlan && MB.frontPlan.takes(B.type(ty)) ? { frontPlan: 1 } : {}, ty !== b.buildingType && !b.homePlan && (MB.homePlan.takes(B.type(ty)) || MB.niwa.takes(B.type(ty))) ? { homePlan: 1 } : {}, ty !== b.buildingType && !b.farmPlan && farmLot(b.lot) && MB.farmPlan.takes(B.type(ty)) ? { farmPlan: 1 } : {}, ty !== b.buildingType && !b.industryPlan && MB.industryPlan.takes(B.type(ty)) ? { industryPlan: 1 } : {});
  const farmLot = (id) => (D.get('lots', id) || {}).land === 'farm';
  B.create = function (lot, typeId, manual, designId, extra) {
    const seed = B.hash('lot:' + lot.id) % 1000000;
    const b = { id: D.uid('h', BUILD), lot: lot.id, buildingType: typeId || B.typeFor(lot, seed), seed, designId: designId || null, overrides: {}, locked: [], resolved: null };
    if (bookNow()) b.book = bookNow();
    if (manual) b.manual = true;
    if (extra) Object.assign(b, extra);
    if (!b.designId && MB.lotPlan.takes(B.type(b.buildingType))) b.lotPlan = 1; // (its lot laid out as areas, js/lot-plan.js: one made before keeps the lot it has)
    if (!b.designId && lot.land === 'farm' && MB.farmPlan.takes(B.type(b.buildingType))) b.farmPlan = 1; // (and a farm's: js/farm-plan.js)
    if (!b.designId && MB.industryPlan.takes(B.type(b.buildingType))) b.industryPlan = 1; // (a warehouse's, a trucking place's: js/industry-plan.js)
    if (!b.designId && (MB.homePlan.takes(B.type(b.buildingType)) || MB.niwa.takes(B.type(b.buildingType)))) b.homePlan = 1; // (its yard too: js/home-plan.js)
    if (!b.designId && MB.frontPlan && MB.frontPlan.takes(B.type(b.buildingType))) b.frontPlan = 1; // (a business's front: js/front-plan.js)
    b.resolved = B.resolve(b);
    if (!manual && (!b.resolved || !b.resolved.footprint.length)) return null; // nothing fits: leave the lot empty
    // (what it is inside, rolled now and kept: B.rollInterior)
    const iv = b.resolved ? B.rollInterior(b) : null;
    if (iv) b.interior = iv;
    D.add(BUILD, b);
    return b;
  };
  // the catalog's changes as they are now (js/catalog-edits.js): a new building's, and one rolled again
  const bookNow = () => (MB.catalogEdits && MB.catalogEdits.now) || 0;
  B.randomize = function (list) {
    D.transact('Randomize', () => {
      for (const b of list) {
        D.update(BUILD, b.id, Object.assign({ seed: Math.floor(Math.random() * 1000000) }, bookNow() !== (b.book || 0) ? { book: bookNow() || undefined } : {}));
        MB.treegen.clearRemovals('lot', b.lot);
      }
    });
  };
  // Turning or scaling a placed building. A lot drawn for it alone (no zone) turns or grows with it,
  // so a landmark placed on open ground never ends up sticking out of its own lot; on a zoned lot
  // only the building turns. Generated buildings follow their lot and are left alone.
  const mid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  const ownLot = (b) => { const lot = D.get(LOTS, b.lot); return lot && !lot.zone && !lot.lane && B.onLot(lot.id) === b ? lot : null; };
  // what building b's walk-in ground floor is inside (its roll, b.interior: its kind's label, a sports
  // bar, a takeout counter), or null
  B.insideName = function (b) {
    const iv = b && b.interior, IL = MB.interiorsLive;
    if (!iv || !iv.recipe || !IL) return null;
    return IL.nameOf({ recipe: iv.recipe, venue: iv.venue || undefined });
  };
  // the inspector's Inside and Back door: what the place is and where its back door goes, picked by
  // hand ('Rolled' leaves it to the building's roll)
  B.insideControls = function (b, ui, h) {
    const K = MB.interiorKinds, IL = MB.interiorsLive, iv = b.interior, pick = iv.pick || {}, out = [];
    const base = B.rollInterior(Object.assign({}, b, { interior: null })), name = (r, v) => IL.nameOf({ recipe: r, venue: v || undefined });
    const recipes = [...new Set([...Object.values(K.RECIPE_BY_USE), 'laundromat'])];
    const opts = [['', 'Rolled: ' + (base ? name(base.recipe, base.venue) : '?')]];
    for (const r of recipes) {
      if (r === 'works' && iv.recipe !== r) continue; // (a works needs its big doors and its yard)
      const kinds = K.VENUES[r];
      if (!kinds) { opts.push([r + '/', name(r)]); continue; }
      // (an older kind only where the building has it: a place has its name now)
      for (const k of Object.keys(kinds)) if (!kinds[k].replaced || (iv.recipe === r && iv.venue === k) || (pick.recipe === r && pick.venue === k)) opts.push([r + '/' + k, name(r) + ': ' + kinds[k].label + (kinds[k].replaced ? ' (older)' : '')]);
    }
    const cur = pick.recipe ? pick.recipe + '/' + (pick.venue || '') : '';
    const set = (p) => { const q = Object.assign({}, pick, p); for (const k of Object.keys(q)) if (q[k] == null) delete q[k]; B.setPick(b, q); };
    out.push(ui.field('Inside', ui.select(cur, opts, (v) => { const [r, k] = String(v || '').split('/'); set({ recipe: r || undefined, venue: k || undefined }); })));
    // (the back door: only where the building has one, a walk-in shop's own back wall)
    if (base && base.back) {
      const bo = [['', 'Rolled'], ['hi', 'Left end (seen from the street)'], ['mid', 'Middle'], ['lo', 'Right end (seen from the street)'], ['none', 'None']];
      out.push(ui.field('Back door', ui.select(pick.back || '', bo, (v) => set({ back: v || undefined }))));
    }
    // (the changes made inside by hand: Walk Around, G in the room, js/interiors-live.js)
    const ne = (iv.edits || []).length;
    if (ne) out.push(ui.actions([h('button', { class: 'btn', title: 'Take back every change made inside (the interior designer)', onclick: () => B.setEdits(b, null) }, `Undo ${ne} change${ne > 1 ? 's' : ''} inside`)]));
    else out.push(ui.note('Walking around inside, G changes what is in it.'));
    return out;
  };
  B.turn = function (list, deg) {
    const a = (deg * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
    const rot = (p, c) => [U.r2(c[0] + (p[0] - c[0]) * cs - (p[1] - c[1]) * sn), U.r2(c[1] + (p[0] - c[0]) * sn + (p[1] - c[1]) * cs)];
    const turned = list.filter((b) => b.resolved && b.resolved.footprint.length >= 3 && (b.designId || (b.footprint && b.footprint.length >= 3)));
    if (!turned.length) return false;
    D.transact('Turn building', () => {
      for (const b of turned) {
        const custom = Array.isArray(b.footprint) && b.footprint.length >= 3 && !(b.designId && b.pin);
        const ov = Object.assign({}, b.overrides), off = Array.isArray(ov.offset) ? ov.offset : null, c = mid(b.resolved.footprint);
        const lot = ownLot(b), upd = { manual: true };
        if (lot) {
          // the lot, the building's place on it and any hand move, all turned about the building's middle
          D.update(LOTS, lot.id, { polygon: lot.polygon.map((p) => rot(p, c)), front: Array.isArray(lot.front) ? lot.front.map((p) => rot(p, c)) : lot.front });
          if (off) ov.offset = rot(off, [0, 0]);
          if (custom) upd.footprint = b.footprint.map((p) => rot(p, c));
          else if (b.pin) {
            const q = rot([b.pin.x, b.pin.y], c);
            upd.pin = Object.assign({}, b.pin, { x: q[0], y: q[1], ang: Math.round(((b.pin.ang || 0) + a) * 1e4) / 1e4 });
          }
        } else if (custom) {
          const c0 = off ? [c[0] - off[0], c[1] - off[1]] : c; // the outline as stored, before the hand move
          upd.footprint = b.footprint.map((p) => rot(p, c0));
        } else {
          ov.rotation = ((((ov.rotation || 0) + deg + 180) % 360) + 360) % 360 - 180;
          upd.locked = b.locked.includes('rotation') ? b.locked : [...b.locked, 'rotation'];
        }
        upd.overrides = ov;
        D.update(BUILD, b.id, upd);
      }
    });
    return true;
  };
  B.setScale = function (list, v) {
    v = U.clamp(Math.round(v * 100) / 100, B.SCALE_MIN, B.SCALE_MAX);
    D.transact('Scale building', () => {
      for (const b of list) {
        const was = (b.overrides && +b.overrides.scale) || 1, lot = ownLot(b);
        if (lot && b.resolved && b.resolved.footprint.length >= 3) {
          // about the middle of the lot's front, so it keeps its distance from the street and grows back
          const c = Array.isArray(lot.front) && lot.front.length === 2 ? mid(lot.front) : mid(b.resolved.footprint), k = v / was, sc = (p) => [U.r2(c[0] + (p[0] - c[0]) * k), U.r2(c[1] + (p[1] - c[1]) * k)];
          D.update(LOTS, lot.id, { polygon: lot.polygon.map(sc), front: Array.isArray(lot.front) ? lot.front.map(sc) : lot.front });
        }
        const ov = Object.assign({}, b.overrides);
        if (v === 1) delete ov.scale;
        else ov.scale = v;
        D.update(BUILD, b.id, { overrides: ov, manual: true });
      }
    });
  };
  B.setOverride = function (list, prop, value) {
    D.transact('Edit building', () => {
      for (const b of list) {
        D.update(BUILD, b.id, { overrides: Object.assign({}, b.overrides, { [prop]: value }), locked: b.locked.includes(prop) ? b.locked : [...b.locked, prop] });
      }
    });
  };
  B.setLock = function (list, prop, locked) {
    D.transact(locked ? 'Lock' : 'Unlock', () => {
      for (const b of list) {
        const overrides = Object.assign({}, b.overrides);
        if (locked) overrides[prop] = prop === 'biome' ? b.resolved.biome : b.resolved[prop];
        else delete overrides[prop];
        D.update(BUILD, b.id, { overrides, locked: locked ? [...new Set([...b.locked, prop])] : b.locked.filter((p) => p !== prop) });
      }
    });
  };

  // A lot about to disappear keeps its building if that building was placed by hand: the lot
  // becomes a free-standing, flagged lot instead.
  function detach(lot, flagged) {
    const b = B.onLot(lot.id);
    const copy = Object.assign(U.clone(lot), { id: D.uid('lot', LOTS), zone: null, orphaned: flagged });
    D.remove(LOTS, lot.id);
    D.add(LOTS, copy);
    if (b) D.update(BUILD, b.id, { lot: copy.id, manual: true });
    return copy;
  }
  Z.beforeRemoveLot = function (lot) {
    const b = B.onLot(lot.id);
    if (!b || !b.manual) return false;
    detach(lot, true);
    return true;
  };
  // Deleting a road: do any lots or buildings front these segments?
  B.frontage = function (segIds) {
    const set = new Set(segIds);
    const zones = D.list(Z.ZONES).filter((z) => set.has(z.segment));
    const zoneIds = new Set(zones.map((z) => z.id));
    const lots = D.list(LOTS).filter((l) => zoneIds.has(l.zone));
    return { zones, lots, buildings: lots.filter((l) => B.onLot(l.id)).length };
  };
  // Keep the lots and buildings fronting these segments, orphaned and flagged.
  B.keepFrontage = function (segIds) {
    const fr = B.frontage(segIds);
    for (const lot of fr.lots) detach(lot, true);
    for (const z of fr.zones) D.remove(Z.ZONES, z.id);
  };

  // ---- derive: keep buildings in step with lots, zones, biomes and the style library --------

  D.on('precommit', (live) => {
    const ops = live.slice();
    const dirty = new Set(), lotsTouched = new Set(), zonesChanged = new Set();
    let all = false, biomeCheck = false;
    for (const op of ops) {
      if (op.path === LOTS) {
        if (op.t === 'rem') {
          const b = B.onLot(op.obj.id);
          if (b) D.remove(BUILD, b.id);
        } else lotsTouched.add(op.t === 'upd' ? op.id : op.obj.id);
      } else if (op.path === BUILD) {
        if (op.t === 'add') dirty.add(op.obj.id);
        else if (op.t === 'upd' && Object.keys(op.after).some((k) => k !== 'resolved' && k !== 'flag' && k !== 'redraw')) dirty.add(op.id);
      } else if (op.path === DESIGNS) {
        const id = op.t === 'upd' ? op.id : op.obj.id;
        for (const b of D.list(BUILD)) {
          if (b.designId !== id) continue;
          if (op.t === 'rem') D.update(BUILD, b.id, { designId: null });
          dirty.add(b.id);
        }
      } else if (op.path === 'biomeRegions' || (op.path === 'meta' && op.after && 'baseBiome' in op.after)) biomeCheck = true;
      else if (op.path === BIOMES || op.path === TYPES) all = true;
      else if (op.path === Z.ZONES && op.t === 'upd' && ('use' in op.after || 'density' in op.after || 'biome' in op.after)) zonesChanged.add(op.id);
    }
    for (const id of lotsTouched) {
      const lot = D.get(LOTS, id);
      if (!lot) continue;
      const b = B.onLot(id);
      if (b) {
        dirty.add(b.id);
        // a lot that became a double lot, or stopped being one, wants a type made for it
        const ty = B.type(b.buildingType);
        // and so does a farmland or shopping-centre lot that changed what it is (lot.land: farm,
        // plaza, mall, roadside stop, coast), and a centre's type on a lot that is no longer one
        if (!b.manual && !b.designId && (lot.zone || lot.lane) && ty && (!!ty.bigLot !== !!lot.big || (lot.land && !B.fitsLand(ty, lot.land)) || (!lot.land && ty.spread))) {
          const nt = B.typeFor(lot, b.seed);
          if (nt !== b.buildingType) D.update(BUILD, b.id, B.retype(b, nt));
        }
      } else if ((lot.zone || lot.lane) && !lot.keepEmpty) B.create(lot);
    }
    for (const zid of zonesChanged) {
      for (const lot of Z.lotsOf(zid)) {
        const b = B.onLot(lot.id);
        if (!b) {
          if (!lot.keepEmpty) B.create(lot);
          continue;
        }
        if (!b.manual) D.update(BUILD, b.id, B.retype(b, B.typeFor(lot, b.seed)));
        dirty.add(b.id);
      }
    }
    if (all) for (const b of D.list(BUILD)) dirty.add(b.id);
    else if (biomeCheck) {
      for (const b of D.list(BUILD)) {
        const lot = D.get(LOTS, b.lot);
        if (lot && b.resolved && B.biomeIdOf(b, lot) !== b.resolved.biome) {
          if (!b.manual && (lot.zone || lot.lane)) {
            const ty = B.typeFor(lot, b.seed);
            if (ty !== b.buildingType) D.update(BUILD, b.id, B.retype(b, ty));
          }
          dirty.add(b.id);
        }
      }
    }
    // (a building placed by another build of the app: what today's makes of it without this edit)
    const added = new Set(), another = new Set(), inside = new Set();
    for (const op of live) {
      if (op.path !== BUILD) continue;
      if (op.t === 'add') added.add(op.obj.id);
      if (op.t !== 'upd') continue;
      if (ANOTHER.some((k) => k in op.after)) another.add(op.id);
      if ('interior' in op.after) inside.add(op.id);
    }
    const kept = new Map();
    for (const id of dirty) {
      const b = D.get(BUILD, id);
      if (b && b.resolved && !added.has(id) && !another.has(id) && (!made() || b.resolved.made !== made())) kept.set(id, null);
    }
    if (kept.size) D.before(() => { for (const id of kept.keys()) { const b = D.get(BUILD, id); kept.set(id, (b && B.resolve(b)) || null); } });
    for (const id of dirty) {
      const b = D.get(BUILD, id);
      const lot = b && D.get(LOTS, b.lot);
      if (!lot) continue;
      let resolved = B.resolve(b);
      const was = kept.get(id), old = b.resolved;
      if (!added.has(id) && !another.has(id)) { keepStair(old, resolved); keepStair(old, was); }
      if (was && resolved && was.biome === resolved.biome) {
        resolved = B.edited(old, was, resolved, b.overrides);
        // (only its look changed, or nothing: what it is inside stays too)
        const LOOKS = ['wallMaterial', 'wallColor', 'roofMaterial', 'roofColor', 'trimColor', 'windowStyle', 'shutters', 'shutterColor'];
        if (b.interior && !inside.has(id) && Object.keys(Object.assign({}, old, resolved)).every((k) => LOOKS.includes(k) || JSON.stringify(old[k]) === JSON.stringify(resolved[k]))) {
          D.update(BUILD, id, { resolved, flag: flagFor(b, lot, resolved) || undefined });
          continue;
        }
      }
      D.update(BUILD, id, { resolved, flag: flagFor(b, lot, resolved) || undefined });
      // (what it is inside: kept, or rolled again when it became another building, B.keptInterior)
      const iv = resolved ? B.keptInterior(b) : undefined;
      if (iv !== b.interior) D.update(BUILD, id, { interior: iv });
    }
  });

  // A map saved before buildings kept their roll (b.interior): each walk-in building rolled on
  // opening, the same way B.create does (seeded: the same every time it is opened), part of opening
  // the file and no edit to undo; saved with the map from then on.
  D.on('load', () => {
    if (!D.world || !Array.isArray(D.world.buildings)) return;
    for (const b of D.world.buildings) {
      if (!b || b.interior || !b.resolved) continue;
      try { const iv = B.rollInterior(b); if (iv) b.interior = iv; } catch (e) { void e; }
    }
  });

  D.on('load', () => {
    if (!D.world || !D.world.pendingRelook) return;
    setTimeout(() => {
      if (!D.world || !D.world.pendingRelook || D.inTx()) return;
      delete D.world.pendingRelook;
      // a newer version may bring new building types for some uses: buildings the map filled in
      // itself (not ones set by hand) pick their type again from the zone
      const retype = D.world.pendingRetype, only = D.world.pendingRetypeBiomes;
      delete D.world.pendingRetype;
      delete D.world.pendingRetypeBiomes;
      if (Array.isArray(retype)) {
        for (const b of D.list(BUILD).slice()) {
          const lot = D.get(LOTS, b.lot), zone = lot && lot.zone && D.get(Z.ZONES, lot.zone);
          if (b.manual || b.designId || !zone || !retype.includes(zone.use)) continue;
          if (Array.isArray(only) && !only.includes(B.biomeIdOf(b, lot))) continue; // (a rebuilt pack's buildings only)
          const ty = B.typeFor(lot, b.seed);
          if (ty !== b.buildingType) D.update(BUILD, b.id, B.retype(b, ty));
        }
      }
      B.relook();
      D.clearHistory(); // part of opening the file, not an edit to undo
    }, 0);
  });
  // Resolve every building again (locked and hand-set values stay as they are).
  B.relook = function () {
    D.transact('Refresh building looks', () => {
      for (const b of D.list(BUILD).slice()) {
        const lot = D.get(LOTS, b.lot);
        if (!lot) continue;
        const resolved = keepStair(b.resolved, B.resolve(b));
        D.update(BUILD, b.id, { resolved, flag: flagFor(b, lot, resolved) || undefined });
      }
    });
  };

  // ---- drawing -----------------------------------------------------------------------------

  const glyphCache = new WeakMap();
  function glyph(r) {
    let g = glyphCache.get(r);
    if (g) return g;
    g = { lines: [], rings: [] };
    const fp = r.footprint;
    if (B.flatRoof(r.roof) || r.roof === 'mansard') {
      const inner = P.offset([{ polygon: fp }], r.roof === 'mansard' ? -Math.min(2.2, Math.sqrt(Math.abs(P.area(fp))) / 5) : r.roof === 'parapet' ? -1.1 : -0.7);
      for (const s of inner) g.rings.push(s.polygon);
    }
    // one set of roof lines per section: the whole outline, or each wing of an L, T or U
    const wings = !!r.roofParts;
    const sections = wings ? r.roofParts : r.ridge ? [{ quad: fp, ridge: r.ridge }] : [];
    for (const sec of sections) {
      const [a, b] = sec.ridge, q = sec.quad;
      const l = G.dist(a[0], a[1], b[0], b[1]);
      const span = q.length === 4 ? shortSide(q) : r.roofSpan;
      // on wings the simpler shapes stand in, the same way the 3D view builds them
      const kind = wings && ['cross-gable', 'saltbox', 'butterfly', 'shed'].includes(r.roof) ? 'gable' : wings && (r.roof === 'mansard' || r.roof === 'pyramid' || r.roof === 'irimoya') ? 'hip' : r.roof;
      let nx = 0, ny = 0;
      if (l > 0.01) {
        nx = -(b[1] - a[1]) / l;
        ny = (b[0] - a[0]) / l;
      }
      const off = (o) => [[a[0] + nx * o, a[1] + ny * o], [b[0] + nx * o, b[1] + ny * o]];
      if (kind === 'gable' || kind === 'jerkinhead' || kind === 'butterfly') g.lines.push([a, b]);
      else if (kind === 'saltbox') g.lines.push(off(span * 0.2));
      else if (kind === 'cross-gable') {
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        // the cross wing faces the street
        const sgn = r.frontDir && nx * r.frontDir[0] + ny * r.frontDir[1] < 0 ? -1 : 1;
        g.lines.push([a, b], [m, [m[0] + (nx * sgn * span) / 2, m[1] + (ny * sgn * span) / 2]]);
      } else if (kind === 'gambrel') g.lines.push([a, b], off(span / 4), off(-span / 4));
      else if (kind === 'shed') g.lines.push(off(span * 0.38));
      else if (kind === 'hip' || kind === 'pyramid' || kind === 'irimoya') {
        if (l > 0.5) g.lines.push([a, b]);
        if (l <= 0.5) for (const c of q) g.lines.push([a, c]);
        else {
          // hips run from each ridge end to the two nearest corners
          for (const end of [a, b]) {
            const near = q.slice().sort((p, s) => G.dist(p[0], p[1], end[0], end[1]) - G.dist(s[0], s[1], end[0], end[1])).slice(0, 2);
            for (const c of near) g.lines.push([end, c]);
          }
        }
      }
    }
    if (r.roofSkin) {
      for (const d of [B.SKIN.step * 2, B.SKIN.step * B.SKIN.steps]) for (const s of P.offset([{ polygon: fp }], -d)) g.rings.push(s.polygon);
    } else if (!sections.length && !B.flatRoof(r.roof) && fp.length > 2) {
      // a tent roof: a hip from every corner to the middle
      const c = P.centroid(fp);
      for (const p of fp) g.lines.push([c, p]);
    }
    glyphCache.set(r, g);
    return g;
  }
  const boxOf = (r) => G.boxOf(r.footprint);

  // the parts of a design that stand on the ground beside its main part (a fire station's engine bays, a police
  // station's closed bay), each drawn as the building is
  const partCache = new WeakMap(), partsOf = (b) => {
    const r = b.resolved; if (!r.design || !r.sections) return [];
    let l = partCache.get(r); if (!l) partCache.set(r, (l = r.sections.filter((s) => !(s.z > 0) && !s.structure && s.footprint && s.footprint.length > 2).map((s) => ({ resolved: Object.assign({}, s, { wallColor: s.wallColor || r.wallColor, roofColor: s.roofColor || r.roofColor, frontDir: r.frontDir }) })))); return l;
  };
  // Paint buildings as coloured footprints with a roof-type glyph.
  B.paint = function (ctx, list, opts) {
    const z = V.cam.zoom; if (list.some((b) => partsOf(b).length)) list = list.flatMap((b) => [...partsOf(b), b]);
    V.worldSpace(ctx);
    const byColor = new Map();
    for (const b of list) {
      const c = b.resolved.wallColor;
      if (!byColor.has(c)) byColor.set(c, []);
      byColor.get(c).push(b);
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = Math.max(0.25, 1 / z);
    for (const [color, group] of byColor) {
      ctx.fillStyle = color;
      for (let i = 0; i < group.length; i += 100) {
        ctx.beginPath();
        for (let k = i, e = Math.min(group.length, i + 100); k < e; k++) P.trace(ctx, { polygon: group[k].resolved.footprint });
        ctx.fill();
        ctx.stroke();
      }
    }
    if (z >= 0.9) {
      const byRoof = new Map();
      for (const b of list) {
        const c = b.resolved.roofColor;
        if (!byRoof.has(c)) byRoof.set(c, []);
        byRoof.get(c).push(b);
      }
      ctx.lineCap = 'round';
      for (const [color, group] of byRoof) {
        ctx.beginPath();
        for (const b of group) {
          const g = glyph(b.resolved);
          for (const ln of g.lines) {
            ctx.moveTo(ln[0][0], ln[0][1]);
            ctx.lineTo(ln[1][0], ln[1][1]);
          }
          for (const ring of g.rings) P.trace(ctx, { polygon: ring });
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(0.45, 1.6 / z);
        ctx.stroke();
      }
    }
    if (!opts || opts.flags !== false) {
      const flagged = list.filter((b) => b.flag);
      if (flagged.length) {
        ctx.beginPath();
        for (const b of flagged) P.trace(ctx, { polygon: b.resolved.footprint });
        ctx.strokeStyle = V.COLORS.danger;
        ctx.lineWidth = 2.5 / z;
        ctx.setLineDash([5 / z, 4 / z]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    V.screenSpace(ctx);
  };
  B.visible = function (bounds) {
    const out = [];
    for (const b of D.list(BUILD)) {
      if (!b.resolved || b.resolved.footprint.length < 3) continue;
      if (G.boxOverlap(boxOf(b.resolved), bounds)) out.push(b);
    }
    return out;
  };
  V.addLayer({
    id: 'buildings', name: 'Buildings', order: 56,
    draw(ctx) {
      if (V.cam.zoom < 0.12) return;
      B.paint(ctx, B.visible(V.bounds()), { flags: !V.exporting });
    },
  });

  // ---- selecting buildings and lots --------------------------------------------------------

  const propControl = function (prop, list) {
    const ui = MB.ui;
    const vals = new Set(list.map((b) => JSON.stringify(b.resolved[prop.id])));
    const val = vals.size === 1 ? list[0].resolved[prop.id] : null;
    const set = (v) => v != null && v !== '' && B.setOverride(list, prop.id, v);
    let control;
    if (prop.kind === 'vocab') control = ui.select(val == null ? '' : val, [...(val == null ? [['', 'Mixed']] : []), ...MB.defaults.vocab[prop.vocab]], set);
    else if (prop.kind === 'color') {
      const box = h('input', { type: 'color', value: val || '#888888' });
      box.addEventListener('change', () => set(box.value));
      const named = MB.defaults.vocab.swatches[prop.id] || [];
      const cur = named.find((s) => s[1] === val);
      control = h('span', { class: 'colorpick' }, box, named.length ? ui.select(cur ? cur[1] : '', [['', cur ? cur[0] : 'Named…'], ...named.filter((s) => s !== cur).map((s) => [s[1], s[0]])], set) : null);
    } else control = ui.num(val, prop.kind === 'int' ? { min: 1, max: 80, step: 1 } : { min: 0, max: 20, step: 0.5 }, (v) => set(prop.kind === 'int' && v != null ? Math.max(1, Math.round(v)) : v));
    const lockedAll = list.every((b) => b.locked.includes(prop.id));
    const lock = h('button', { class: 'mini' + (lockedAll ? ' on' : ''), title: lockedAll ? 'Locked: Randomize leaves this alone. Click to unlock.' : 'Lock this so Randomize leaves it alone', html: ui.icon(lockedAll ? 'lock' : 'unlock', 16), onclick: () => B.setLock(list, prop.id, !lockedAll) });
    return h('div', { class: 'field prop' }, h('span', null, prop.name), h('span', { class: 'propctl' }, control, lock));
  };

  MB.kinds.add({
    path: BUILD, layer: 'buildings', order: 56,
    pick(ev) {
      const list = D.list(BUILD);
      for (let i = list.length - 1; i >= 0; i--) {
        const r = list[i].resolved;
        if (!r || r.footprint.length < 3) continue;
        const b = boxOf(r);
        if (ev.x < b[0] || ev.x > b[2] || ev.y < b[1] || ev.y > b[3]) continue;
        if (G.pointInPoly(r.footprint, ev.x, ev.y)) return list[i];
      }
      return null;
    },
    highlight: (ctx, b, color) => b.resolved && b.resolved.footprint.length > 2 && T.strokePoly(ctx, b.resolved.footprint, color === T.COLOR.sel ? V.COLORS.accent : color, 0, 3, true),
    inBox: (bx) => D.list(BUILD).filter((b) => b.resolved && b.resolved.footprint.length > 2 && b.resolved.footprint.every((p) => p[0] >= bx[0] && p[0] <= bx[2] && p[1] >= bx[1] && p[1] <= bx[3])),
    // Dragging a building moves it about its lot: an `offset` override from where it would stand.
    mover(items) {
      const orig = items.map((it) => ({ id: it.id, off: (it.obj.overrides && Array.isArray(it.obj.overrides.offset) && it.obj.overrides.offset) || [0, 0] }));
      return {
        apply: (dx, dy) => orig.forEach((o) => {
          const b = D.get(BUILD, o.id);
          if (b) D.update(BUILD, o.id, { overrides: Object.assign({}, b.overrides, { offset: [U.r2(o.off[0] + dx), U.r2(o.off[1] + dy)] }), manual: true });
        }),
      };
    },
    // [ and ] in Select: a design or a hand-drawn outline turns (B.turn)
    turn(objs, step) {
      if (!B.turn(objs, step)) MB.ui.toast('Generated buildings follow their lot: turn the lot, or bring the building into the designer first.');
    },
    remove(b) {
      const lot = D.get(LOTS, b.lot);
      D.remove(BUILD, b.id);
      if (lot && lot.zone) D.update(LOTS, lot.id, { keepEmpty: true }); // or auto-fill would put one straight back
    },
    inspect(list) {
      const ui = MB.ui;
      const one = list.length === 1 ? list[0] : null;
      const types = new Set(list.map((b) => b.buildingType));
      const oneDesign = one && B.design(one.designId);
      const out = [ui.title(one ? (oneDesign ? oneDesign.name : B.type(one.buildingType).name) : list.length + ' buildings')];
      const flags = [...new Set(list.map((b) => b.flag).filter(Boolean))];
      for (const f of flags) out.push(h('div', { class: 'note warn' }, B.FLAGS[f] || f));
      const oneLot = one && D.get(LOTS, one.lot);
      if (oneLot) out.push(MB.names.lotField(oneLot, 'Lot name')); // clicking a property usually lands on its building
      out.push(ui.field('Type', ui.select(types.size === 1 ? [...types][0] : '', [...(types.size === 1 ? [] : [['', 'Mixed']]), ...D.list(TYPES).map((t) => [t.id, t.name])], (v) => v && D.transact('Change building type', () => list.forEach((b) => D.update(BUILD, b.id, Object.assign(B.retype(b, v), { manual: true })))))));
      if (D.list(DESIGNS).length || list.some((b) => b.designId)) {
        const ds = new Set(list.map((b) => b.designId || ''));
        out.push(ui.field('Design', ui.select(ds.size === 1 ? [...ds][0] : '?', [...(ds.size === 1 ? [] : [['?', 'Mixed']]), ['', 'None (generated)'], ...D.list(DESIGNS).map((d) => [d.id, d.name])], (v) => v !== '?' && D.transact('Change design', () => list.forEach((b) => D.update(BUILD, b.id, { designId: v || null, manual: true }))))));
        if (list.every((b) => b.designId)) {
          const turns = new Set(list.map((b) => (b.overrides && b.overrides.rotation) || 0));
          out.push(ui.field('Turn (°)', ui.num(turns.size === 1 ? [...turns][0] : null, { min: -180, max: 180, step: 5 }, (v) => v != null && B.setOverride(list, 'rotation', v))));
          if (list.every((b) => (B.design(b.designId) || {}).structure)) {
            const scs = new Set(list.map((b) => (b.overrides && +b.overrides.scale) || 1));
            out.push(ui.field('Scale', ui.num(scs.size === 1 ? [...scs][0] : null, { min: B.SCALE_MIN, max: B.SCALE_MAX, step: 0.05, title: 'Bigger or smaller than its design, in every direction (1 = as designed)' }, (v) => v != null && v > 0 && B.setScale(list, v))));
          }
          if (oneDesign) out.push(ui.actions([h('button', { class: 'btn', onclick: () => MB.designer.open(oneDesign.id) }, 'Edit this design…')]));
        }
      }
      // moved by hand: how far, and a way back
      const moved = list.filter((b) => b.overrides && Array.isArray(b.overrides.offset) && (b.overrides.offset[0] || b.overrides.offset[1]));
      if (moved.length) {
        const o = moved[0].overrides.offset;
        out.push(ui.readout('Moved', list.length === 1 ? U.r2(Math.hypot(o[0], o[1])) + ' m from its place on the lot' : moved.length + ' of ' + list.length + ' moved'));
        out.push(ui.actions([h('button', { class: 'btn', title: 'Put it back where the lot places it', onclick: () => D.transact('Move building back', () => moved.forEach((b) => { const ov = Object.assign({}, b.overrides); delete ov.offset; D.update(BUILD, b.id, { overrides: ov }); })) }, 'Back to its place')]));
      } else if (list.length === 1) out.push(ui.note('Drag the building to move it about its lot.' + (one.designId || (one.footprint && one.footprint.length >= 3) ? ' [ and ] turn it (Shift: finer).' : '')));
      if (list.every((b) => !b.designId && b.footprint && b.footprint.length >= 3)) {
        out.push(ui.actions([h('button', { class: 'btn', title: 'Turn 15° anticlockwise ([)', onclick: () => B.turn(list, 15) }, 'Turn ⟲'), h('button', { class: 'btn', title: 'Turn 15° clockwise (])', onclick: () => B.turn(list, -15) }, 'Turn ⟳')]));
      }
      if (one && !oneDesign && one.resolved && one.resolved.footprint.length >= 3) {
        out.push(ui.actions([h('button', { class: 'btn', id: 'b-to-designer', title: 'Turn this building into a design of its own, as it stands now, and open it in the Building Designer: reshape it, add sections, place its doors and windows. It stays where it is.', onclick: () => {
          const d = B.bringIntoDesigner(one);
          if (d) MB.designer.open(d.id);
        } }, 'Edit in the Building Designer…')]));
      }
      const biomes = new Set(list.map((b) => b.resolved && b.resolved.biome));
      const biomeLocked = list.every((b) => b.overrides && b.overrides.biome);
      out.push(h('div', { class: 'field prop' }, h('span', null, 'Regional pack'), h('span', { class: 'propctl' },
        ui.select(biomes.size === 1 ? [...biomes][0] : '', [...(biomes.size === 1 ? [] : [['', 'Mixed']]), ...ui.packOptions(D.list(BIOMES))], (v) => v && B.setOverride(list, 'biome', v)),
        h('button', { class: 'mini' + (biomeLocked ? ' on' : ''), title: biomeLocked ? 'Set by hand. Click to inherit the regional pack from the zone or region again.' : 'Inherited from the zone or regional pack region. Click to pin it.', html: ui.icon(biomeLocked ? 'lock' : 'unlock', 16), onclick: () => B.setLock(list, 'biome', !biomeLocked) }))));
      if (one) out.push(ui.field('Seed', ui.num(one.seed, { min: 0, step: 1 }, (v) => v != null && D.transact('Set seed', () => D.update(BUILD, one.id, { seed: Math.round(v) })))));
      out.push(ui.actions([h('button', { class: 'btn primary', title: 'Roll a new seed: new colour, windows, roof, floors and setback. Locked properties stay. (R)', onclick: () => B.randomize(list) }, 'Randomize (R)'), ui.deleteBtn()]));
      const old = MB.shapeBake ? list.filter(MB.shapeBake.isOld) : [];
      if (old.length) out.push(ui.actions([h('button', { class: 'btn', id: 'b-redraw', title: 'Drawn as it was when it was placed. Draw it again with this version of the app: the same building, with the fixes made to walls, roofs, windows and doors since.', onclick: () => B.redraw(old) }, "Redraw with today's version")]));
      for (const p of B.PROPS) out.push(propControl(p, list));
      if (one && one.resolved) {
        out.push(ui.readout('Height', one.resolved.height + ' m'));
        out.push(ui.readout('Footprint', Math.round(Math.abs(P.area(one.resolved.footprint))) + ' m²'));
        // (a ground floor you can walk into: what it is inside, its kind, once the 3D view has drawn it)
        const inside = B.insideName ? B.insideName(one) : null;
        if (inside) out.push(...B.insideControls(one, ui, h));
        if (one.resolved.features.length) out.push(ui.readout('Details', one.resolved.features.join(', ')));
      }
      out.push(ui.note('Lock a property to keep it through Randomize. Changing a value by hand locks it.'));
      if (one && MB.yard) out.push(...MB.yard.inspect(one));
      return out;
    },
  });

  MB.kinds.add({
    path: LOTS, layer: 'lots', order: 42,
    pick(ev) {
      // the smallest lot under the click: a building's own lot inside a bigger one is found first
      let best = null, ba = Infinity;
      for (const l of D.list(LOTS)) {
        if (!G.pointInPoly(l.polygon, ev.x, ev.y)) continue;
        const a = Math.abs(P.area(l.polygon));
        if (a < ba) (best = l), (ba = a);
      }
      return best;
    },
    highlight: (ctx, l, color) => T.strokePoly(ctx, l.polygon, color, 0, 3, true),
    remove(l) {
      const b = B.onLot(l.id);
      if (l.zone) {
        if (b) MB.kinds.byPath[BUILD].remove(b);
        else MB.ui.toast('Zoned lots follow their zone: use Dezone in the Zoning tool to remove them.');
      } else D.remove(LOTS, l.id); // its building goes with it
    },
    inspect(list) {
      const ui = MB.ui;
      if (list.length > 1) return [ui.title(list.length + ' lots'), ui.actions([ui.deleteBtn()])];
      const l = list[0], zone = l.zone && D.get(Z.ZONES, l.zone), b = B.onLot(l.id);
      const out = [ui.title(l.name || (zone ? 'Zoned lot' : 'Hand-drawn lot')), MB.names.lotField(l), ui.readout('Area', Math.round(Math.abs(P.area(l.polygon))) + ' m²')];
      if (l.orphaned) out.push(h('div', { class: 'note warn' }, B.FLAGS.orphaned));
      if (zone) {
        const set = (patch) => D.transact('Change zone', () => Z.retype(zone, patch));
        out.push(ui.field('Zone use', ui.select(zone.use, Z.pickUses(zone.use), (v) => set({ use: v }))));
        out.push(ui.field('Density', ui.select(zone.density, Z.DENSITIES.map((d) => [d, d[0].toUpperCase() + d.slice(1)]), (v) => set({ density: v }))));
        out.push(ui.field('Zone regional pack', ui.select(zone.biome || '', [['', 'From the regional pack region'], ...MB.ui.packOptions(D.list(BIOMES))], (v) => set({ biome: v || null }))));
        out.push(ui.note(zone.single ? 'A single lot: it keeps its own size and use, whatever is zoned beside it.' : 'Zone settings apply to every lot in this stretch of zoning along the street.'));
        if (!zone.single) out.push(ui.actions([h('button', { class: 'btn', title: 'Give this lot a zone of its own: it keeps its size, and you can set its use and density apart from its neighbours', onclick: () => D.transact('Make single lot', () => Z.makeSingle(l)) }, 'Make this a single lot')]));
      }
      const actions = [];
      if (b) actions.push(h('button', { class: 'btn', onclick: () => MB.sel.only(MB.sel.key(BUILD, b.id)) }, 'Select its building'));
      else if (zone) actions.push(h('button', { class: 'btn', onclick: () => D.transact('Fill lot', () => { D.update(LOTS, l.id, { keepEmpty: undefined }); B.create(l); }) }, 'Fill with a building'));
      if (!zone) actions.push(ui.deleteBtn());
      out.push(ui.actions(actions));
      return out;
    },
  });

  // R rerolls the selected buildings.
  const selectTool = T.byId.select, baseKey = selectTool.onKey;
  selectTool.onKey = function (e) {
    if (e.key === 'r' || e.key === 'R') {
      const list = MB.sel.of(BUILD);
      if (list.length) {
        B.randomize(list);
        return true;
      }
    }
    return baseKey.call(this, e);
  };

  // ---- Building tool: place a type on a lot, or draw a lot by hand ---------------------------

  T.defOpts({ buildType: 'single-family', buildMode: 'place', buildDesign: null });
  const curDesign = () => B.design(T.opts.buildDesign);
  const curType = () => {
    const d = curDesign();
    return B.type(d ? d.buildingType : T.opts.buildType);
  };
  // A lot made to measure for a design dropped on open ground: the design's outline plus a
  // margin, with its front turned to the nearest road.
  // where an arch placed near (x, y) goes: {x, y, fx, fy} (fx, fy the way its front faces) or null
  B.archSpot = function (x, y) {
    let best = null;
    for (const f of D.list('footpaths')) {
      if (!f.points || f.points.length < 2) continue;
      const n = G.nearestOnPoly(f.points, x, y);
      if (n.d <= 8 && (!best || n.d < best.d)) {
        const a = f.points[n.i], b = f.points[n.i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        best = { d: n.d, x: n.x, y: n.y, fx: (b[0] - a[0]) / l, fy: (b[1] - a[1]) / l };
      }
    }
    if (best) return best;
    for (const g of D.list('greenery')) {
      if (g.kind !== 'park' || !g.polygon || g.polygon.length < 3) continue;
      const inside = G.pointInPoly(g.polygon, x, y), edge = G.nearestOnPoly(g.polygon.concat([g.polygon[0]]), x, y);
      if (!inside && edge.d > 15) continue;
      const c = P.centroid(g.polygon), d = Math.hypot(x - c[0], y - c[1]);
      if (d > 0.5) return { x, y, fx: (x - c[0]) / d, fy: (y - c[1]) / d };
    }
    return null;
  };
  // where a design that stands at the head of a footpath (design.pathEnd: a shrine up its steps)
  // goes when placed near (x, y): the nearest footpath end within 15 m, {x, y, fx, fy} with fx, fy
  // the way down the path (the way its front faces), or null
  B.pathEndSpot = function (x, y) {
    let best = null;
    for (const f of D.list('footpaths')) {
      const ps = f.points;
      if (!ps || ps.length < 2) continue;
      for (const [e, q] of [[ps[0], ps[1]], [ps[ps.length - 1], ps[ps.length - 2]]]) {
        const d = Math.hypot(e[0] - x, e[1] - y), l = Math.hypot(q[0] - e[0], q[1] - e[1]) || 1;
        if (d <= 15 && (!best || d < best.d)) best = { d, x: e[0], y: e[1], fx: (q[0] - e[0]) / l, fy: (q[1] - e[1]) / l };
      }
    }
    return best;
  };
  // the way down the painted ground at (x, y), [fx, fy], over 10 m each way; null where it is
  // flatter than 2 in 100 (or there is no ground)
  B.downhill = function (x, y) {
    const Tn = MB.terrain;
    if (!Tn || !Tn.exists || !Tn.exists()) return null;
    const gx = (Tn.heightAt(x + 10, y) - Tn.heightAt(x - 10, y)) / 20, gy = (Tn.heightAt(x, y + 10) - Tn.heightAt(x, y - 10)) / 20, g = Math.hypot(gx, gy);
    return g < 0.02 ? null : [-gx / g, -gy / g];
  };
  // face: [fx, fy], the way the front must face (else the nearest street's, or an arch's spot)
  B.freeLot = function (design, x, y, face) {
    design = B.flatDesign(design);
    const pts = design.footprint, n = pts.length;
    const fs = U.clamp(design.frontSide | 0, 0, n - 1), a = pts[fs], b = pts[(fs + 1) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], inw = [-t[1], t[0]];
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of pts) {
      const pu = p[0] * t[0] + p[1] * t[1], pv = p[0] * inw[0] + p[1] * inw[1];
      u0 = Math.min(u0, pu);
      u1 = Math.max(u1, pu);
      v0 = Math.min(v0, pv);
      v1 = Math.max(v1, pv);
    }
    const hit = R.hitSegment(x, y, 90, true);
    let fx = 0, fy = -1;
    if (hit && hit.d > 0.5) {
      fx = (hit.x - x) / hit.d;
      fy = (hit.y - y) / hit.d;
    }
    // an arch over a walk (structure 'antler-arch') straddles a footpath near it, the walk running
    // through its opening; else, in or beside a park, it faces out from the park's middle (as at
    // the corners of Jackson's Town Square); else the street, as any design
    const arch = !face && (design.structure === 'antler-arch' || design.structure === 'arch-gate') ? B.archSpot(x, y) : null;
    if (arch) [x, y, fx, fy] = [arch.x, arch.y, arch.fx, arch.fy];
    // a design that stands at the head of a footpath (design.pathEnd) faces down it, the front of
    // whatever stands furthest out in front (a shrine's torii) at the path's end (placed below)
    const head = !face && design.pathEnd ? B.pathEndSpot(x, y) : null;
    if (head) [fx, fy] = [head.fx, head.fy];
    // a design that looks out over a view (design.overlook: the rice terraces viewpoint) faces
    // downhill on a slope
    const down = !face && !head && design.overlook ? B.downhill(x, y) : null;
    if (down) [fx, fy] = down;
    if (face) [fx, fy] = face;
    // the lot: the outline plus 2 m round it, its setback in front (the building is set back by it
    // on its lot), and the room a design asks for beside and behind it for its yard (yardRoom:
    // [side, rear, front] metres; a gassho house's kura and fire pond)
    const m = 2, yr = Array.isArray(design.yardRoom) ? design.yardRoom : [0, 0], side = Math.max(m, yr[0] || 0), rear = Math.max(m, yr[1] || 0), front = Math.max(m, design.setback || 0, yr[2] || 0);
    const hw = (u1 - u0) / 2 + side, hd = (v1 - v0 + front + rear) / 2;
    const tw = [-fy, fx], vw = [-fx, -fy];
    if (head) {
      // (how far the furthest-out section stands in front of the lot's front edge)
      let vf = v0;
      for (const sc of design.sections || []) if (!sc.buried) for (const p of sc.footprint || []) vf = Math.min(vf, p[0] * inw[0] + p[1] * inw[1]);
      const out = Math.max(0, v0 - vf - front) + 0.3;
      x = head.x - fx * (hd + out);
      y = head.y - fy * (hd + out);
    }
    const pt = (pu, pv) => [U.r2(x + tw[0] * pu + vw[0] * pv), U.r2(y + tw[1] * pu + vw[1] * pv)];
    const polygon = [pt(-hw, -hd), pt(hw, -hd), pt(hw, hd), pt(-hw, hd)];
    return { polygon, frontageSegment: hit ? hit.seg.id : null, zone: null, front: [polygon[0], polygon[1]] };
  };
  T.register({
    id: 'building', name: 'Place building', short: 'Build', key: 'e', cursor: 'crosshair', group: 'build',
    icon: '<path d="M4 21V9l8-6 8 6v12zM9 21v-6h6v6M9 11h1M14 11h1"/>',
    get hint() {
      if (T.opts.buildMode === 'lot') return 'Click the corners of a lot · click the first corner, double-click or press Enter to close · ' + (T.opts.lotWithBuilding !== false ? 'the chosen building goes on it (Build on lot)' : 'the lot stays empty (Build on lot is off)');
      return curDesign() ? 'Click an empty lot or a building to give it this design · click open ground, or beside a building on its lot, to put it there on a lot of its own' : 'Click a lot to put the building on it · or click beside a street: it brings a lot of its own';
    },
    pts: [], cur: null, hover: null,
    lotAt: (ev) => MB.kinds.byPath[LOTS].pick(ev),
    spotFor(x, y) {
      const id = curType().id, key = [x, y, id].join();
      if (!this.spot || this.spot.key !== key) this.spot = { key, at: MB.civicTool.spot(x, y, ...MB.stills.lotFor(id, B.biomeAt(x, y))) };
      return this.spot.at;
    },
    onMove(ev) {
      this.cur = [ev.x, ev.y];
      this.hover = T.opts.buildMode === 'place' ? this.lotAt(ev) : null;
    },
    place(lot) {
      const design = curDesign();
      D.transact('Place building', () => {
        const cur = B.onLot(lot.id);
        if (cur) D.update(BUILD, cur.id, { buildingType: curType().id, designId: design ? design.id : null, manual: true });
        else {
          if (lot.keepEmpty) D.update(LOTS, lot.id, { keepEmpty: undefined });
          B.create(lot, curType().id, true, design && design.id);
        }
      });
      const b = B.onLot(lot.id);
      if (b) MB.sel.only(MB.sel.key(BUILD, b.id));
    },
    closeLot() {
      const pts = this.pts;
      this.pts = [];
      if (pts.length < 3) return;
      // The side nearest a road is the front.
      let front = null, best = Infinity, seg = null;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const hit = R.hitSegment((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 60, true);
        const d = hit ? hit.d : 1e9 - G.dist(a[0], a[1], b[0], b[1]); // no road nearby: longest edge
        if (d < best) {
          best = d;
          front = [a, b];
          seg = hit ? hit.seg.id : null;
        }
      }
      const lot = { id: D.uid('lot', LOTS), polygon: pts, frontageSegment: seg, zone: null, front };
      const withBuilding = T.opts.lotWithBuilding !== false;
      D.transact('Draw lot', () => {
        D.add(LOTS, lot);
        if (withBuilding) B.create(lot, curType().id, true, T.opts.buildDesign && curDesign() ? curDesign().id : null);
      });
      const b = B.onLot(lot.id);
      MB.sel.only(b ? MB.sel.key(BUILD, b.id) : MB.sel.key(LOTS, lot.id));
    },
    onDown(ev) {
      if (!V.editable('buildings') || !V.editable('lots')) return MB.ui.toast('The Buildings or Lots layer is hidden or locked.');
      if (T.opts.buildMode === 'lot') {
        if (this.pts.length >= 3) {
          const [sx, sy] = V.w2s(this.pts[0][0], this.pts[0][1]);
          if (Math.hypot(sx - ev.sx, sy - ev.sy) < 10) return this.closeLot();
        }
        this.pts.push([U.r2(ev.x), U.r2(ev.y)]);
        return;
      }
      let lot = this.lotAt(ev);
      // a design clicked onto a lot that already has a building, away from that building, goes up
      // beside it on a lot of its own (a café's restrooms and shelter on the same stretch of land);
      // clicked onto the building itself, it changes that building's design
      const there = lot && B.onLot(lot.id), onIt = there && there.resolved && there.resolved.footprint.length >= 3 && G.pointInPoly(there.resolved.footprint, ev.x, ev.y);
      if (there && curDesign() && !onIt) lot = null;
      if (!lot && curDesign()) {
        // a design on open ground brings its own lot
        lot = Object.assign({ id: D.uid('lot', LOTS) }, B.freeLot(curDesign(), ev.x, ev.y));
        const made = lot;
        D.transact('Place design', () => {
          D.add(LOTS, made);
          B.create(made, curType().id, true, curDesign().id);
        });
        const b = B.onLot(made.id);
        if (b) MB.sel.only(MB.sel.key(BUILD, b.id));
        return;
      }
      if (!lot) {
        // on open ground a building brings the lot its kind is made for, square to the street and clear of what is there
        const at = this.spotFor(ev.x, ev.y);
        if (!at.ok) return MB.ui.toast('No room for this building here: ' + at.why[0].toLowerCase() + at.why.slice(1) + '.');
        lot = { id: D.uid('lot', LOTS), polygon: at.polygon, front: at.front, frontageSegment: at.seg, zone: null };
        D.transact('Place building', () => { D.add(LOTS, lot); B.create(lot, curType().id, true, null); });
        this.cur = null;
        const b = B.onLot(lot.id);
        if (b) MB.sel.only(MB.sel.key(BUILD, b.id));
        return;
      }
      this.place(lot);
    },
    onDbl() {
      if (T.opts.buildMode === 'lot') {
        this.pts.pop();
        this.closeLot();
      }
    },
    onCancel() {
      this.pts = [];
    },
    onKey(e) {
      if (e.key === 'Escape') {
        this.pts = [];
        return true;
      }
      if (e.key === 'Enter' && this.pts.length >= 3) {
        this.closeLot();
        return true;
      }
      if (e.key === 'r' || e.key === 'R') {
        const list = MB.sel.of(BUILD);
        if (list.length) B.randomize(list);
        return true;
      }
    },
    deactivate() {
      this.pts = [];
      this.hover = this.spot = null;
      MB.buildMenu.close();
    },
    subbar() {
      const ui = MB.ui, d = curDesign(), item = d ? { design: d.id } : { type: curType().id };
      const buildOn = T.opts.lotWithBuilding !== false;
      return [
        ui.group(ui.chip(MB.buildMenu.name(item) + ' ▴', true, 'Choose another building', () => (MB.buildMenu.menu.isOpen() ? MB.buildMenu.close() : MB.buildMenu.open()), 'menu-chip')),
        ui.group(
          ui.optChip('Click to place', 'buildMode', 'place', 'Click a lot, or open ground: the building brings a lot of its own'),
          ui.optChip('Draw the lot', 'buildMode', 'lot', 'Draw the lot yourself, corner by corner')),
        T.opts.buildMode === 'lot' ? ui.group(ui.check('Put the building on it', buildOn, (v) => { T.opts.lotWithBuilding = v; T.saveOpts(); })) : null,
      ];
    },
    draw(ctx) {
      for (const it of MB.sel.items()) MB.kinds.byPath[it.path].highlight(ctx, it.obj, T.COLOR.sel);
      if (this.hover && V.mouse.inside && D.get(LOTS, this.hover.id)) T.strokePoly(ctx, this.hover.polygon, V.COLORS.accent, 0, 3, true);
      const ghostDesign = T.opts.buildMode === 'place' && this.cur && V.mouse.inside && curDesign();
      if (ghostDesign) {
        // ghost of the design where it would land
        const lot = this.hover && D.get(LOTS, this.hover.id) ? this.hover : B.freeLot(ghostDesign, this.cur[0], this.cur[1]);
        const fp = B.placeDesign(ghostDesign, lot, {});
        if (fp) {
          if (lot !== this.hover) T.strokePoly(ctx, lot.polygon, 'rgba(255,255,255,0.5)', 0, 1.5, true);
          T.strokePoly(ctx, fp.polygon, '#fff', 0, 2, true);
        }
      }
      if (T.opts.buildMode === 'place' && !curDesign() && this.cur && V.mouse.inside && !this.hover) {
        // the lot it would bring, its front bright
        const at = this.spotFor(...this.cur), q = at.polygon.map((p) => V.w2s(p[0], p[1]));
        T.strokePoly(ctx, at.polygon, at.ok ? '#fff' : V.COLORS.danger, 0, 1.5, true);
        if (at.ok) T.strokePoly(ctx, at.front, V.COLORS.accent, 0, 3, false);
        V.screenSpace(ctx);
        V.label(ctx, at.ok ? MB.buildMenu.name({ type: curType().id }) : at.why, (q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2 - 14, at.ok ? '#fff' : V.COLORS.danger);
      }
      const pts = this.cur && V.mouse.inside && this.pts.length ? [...this.pts, this.cur] : this.pts;
      if (!pts.length) return;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const [sx, sy] = V.w2s(p[0], p[1]);
        if (i) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    },
  });

  // ---- Biome brush -------------------------------------------------------------------------

  MB.areas.define({
    id: 'biomes', name: 'Regional packs', order: 15, path: 'biomeRegions', field: 'biome', idPrefix: 'b', optKey: 'biome', alpha: 0.2, fieldLabel: 'Regional pack',
    chips: () => MB.regionMenu.chips(), // (chosen from a menu of pictures: js/region-menu.js)
    kinds: () => MB.defaults.packGroups(D.list(BIOMES)).flatMap((g) => g.packs.map(({ biome: b }) => ({ id: b.id, name: b.name, color: b.color, edge: b.color, group: g.label }))),
    make: (biome) => ({ biome }),
    tool: {
      id: 'biome', name: 'Regional pack brush', short: 'Region', key: 'i', group: 'nature',
      icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
      inspector() {
        const ui = MB.ui;
        return [
          ui.title('Region'),
          ui.field('Whole map', ui.select(D.world.meta.baseBiome, ui.packOptions(D.list(BIOMES)), (v) => D.transact('Change base regional pack', () => D.update('meta', null, { baseBiome: v })))),
          ui.note('The whole map has this look, except where you paint another. Buildings and trees follow it unless a zone or the building itself has its own.'),
          // a base pack from a country that drives on the left (Japan), on a map still keeping right:
          // offer the switch (the map's own setting, so it is offered, never made)
          B.leftHandPack(B.biome(D.world.meta.baseBiome)) && MB.roads.driveSide() !== 'left'
            ? ui.actions([ui.note('Traffic in this pack\'s country keeps to the left.'), Object.assign(document.createElement('button'), { className: 'btn', id: 'drive-left-offer', textContent: 'Switch traffic to the left', onclick: () => D.transact('Change driving side', () => D.update('meta', null, { driveSide: 'left' })) })])
            : null,
        ];
      },
    },
  });

  // ---- Auto-zone while painting roads ------------------------------------------------------

  T.defOpts({ autoZone: false, autoZonePreset: null });
  B.preset = () => D.get('styleLibrary.autoZonePresets', T.opts.autoZonePreset) || D.list('styleLibrary.autoZonePresets')[0];
  MB.bus.on('road-drawn', (res) => {
    const p = T.opts.autoZone && B.preset();
    if (!p || !V.editable('zones')) return;
    for (const id of res.segIds) {
      const s = R.seg(id);
      if (s && R.type(s).service) continue; // alleys are zoned by hand only: one drawn behind a row of houses must not take their yards
      if (s && MB.levels && MB.levels.leveled(s)) continue; // nor raised or sunk roads: nothing fronts a bridge or a tunnel
      for (const side of [1, -1]) Z.setZone(id, side, p.use, p.density, { biome: p.biome || null });
    }
  });
  const roadTool = T.byId.road, baseSubbar = roadTool.subbar;
  roadTool.subbar = function () {
    const ui = MB.ui, p = B.preset();
    const presets = D.list('styleLibrary.autoZonePresets');
    return [
      ...baseSubbar.call(this),
      ui.group(
        ui.chip([ui.glyph('<path d="M3 20V9l5-4 5 4v11M13 20V12l4-3 4 3v8M2 20h20"/>'), 'Fill with buildings'], T.opts.autoZone, 'Auto-zone: zone both sides of each new road and fill the lots with buildings', () => ((T.opts.autoZone = !T.opts.autoZone), T.saveOpts())),
        T.opts.autoZone && p ? ui.select(p.id, ui.groupByPack(presets, (x) => x.biome).map((g) => ({ group: g.label, options: g.items.map((x) => [x.id, x.name]) })), (v) => ((T.opts.autoZonePreset = v), T.saveOpts())) : null),
    ];
  };
})();
