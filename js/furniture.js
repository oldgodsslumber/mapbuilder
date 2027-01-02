// What dresses a lot and a street: driveways, front walks and utility poles. Nothing here is
// stored in the world file; it is all worked out from lots, buildings and roads, the same way
// every time, so the 2D map, the 3D view and the export agree.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, V = MB.view, R = MB.roads, B = MB.buildings;
  const F = (MB.furniture = {});
  // (what was saved with the map for this lot, js/lot-bake.js, or f(), worked out now)
  const held = (b, kind, f, path) => (MB.lotBake ? MB.lotBake.hold(b, kind, f, path) : f());

  // version: anything that can change what is dressed, but for buildings. base: the same, leaving
  // out water and terrain. An edit to a building is told apart by its own resolved shape; what
  // else it reaches (the works yards next door, which share its fence, and the driveway cuts
  // street trees keep clear of) is let go here, not everything.
  let version = 0, base = 0, zver = 0; // (zver: the zones, which set each street's pack)
  D.on('load', () => (version++, base++, zver++, (galleryPts = null)));
  D.on('op', (op) => {
    if (/^zones/.test(op.path)) zver++;
    if (/^roads\.|^lots$|^styleLibrary\./.test(op.path)) (version++, base++);
    else if (/^water|^terrain/.test(op.path)) version++; // water and sea level: the fish pier and the yard's shore
    else if (op.path === 'buildings') buildingEdited(op);
  });
  if (MB.bus) MB.bus.on('terrain', () => version++);
  F.version = () => version;
  let bver = 0; // (buildings: their driveways move the corner furniture)
  function buildingEdited(op) {
    bver++;
    cutsStale = true;
    galleryPts = null;
    const b = op.t === 'upd' ? D.get('buildings', op.id) : op.obj;
    const lot = b && D.get('lots', b.lot);
    if (!lot || !lot.polygon) return ycache.clear();
    const box = G.bbox(lot.polygon, 4);
    for (const [id, c] of ycache) if (id === b.id || !c.box || G.boxOverlap(c.box, box)) ycache.delete(id);
  }
  F.stats = { yards: 0 }; // (layouts worked out, for tests)

  // The road a lot fronts: sets out.seg and out.apron (how far the paving runs from the lot line to
  // the kerb, measured at the middle of the street side) and returns the road's geometry, or null.
  function frontage(lot, world, len, out) {
    const seg = lot.frontageSegment ? R.seg(lot.frontageSegment) : null;
    if (!seg) return null;
    const geo = R.geo(seg), mid = world(len / 2, 0), n = G.nearestOnPoly(geo.poly, mid[0], mid[1]);
    out.apron = U.clamp(n.d - R.dims(seg).roadway / 2, 0, 6);
    out.seg = seg;
    return geo;
  }

  // ---- driveways and front walks ---------------------------------------------------------

  const cache = new Map(); // building id -> {version, resolved, value}
  // For a building: null, or {world(u, v), drive, walk, apron, seg, s} where drive and walk are
  // {u0, u1, v0, v1} in the lot's own frame (u along the street side, v into the lot, metres),
  // apron is how far the paving runs on from the lot line to the kerb, and s is where along the
  // frontage road the driveway meets it.
  F.dress = function (b) {
    if (b.designId) return null; // a custom design is laid out by hand: no driveway or front walk is added
    if (F.yard(b) || F.pad(b)) return null; // a works yard or a business lot is paved its own way (see F.yard, F.pad)
    const c = cache.get(b.id);
    if (c && c.version === base && c.resolved === b.resolved && c.yard === b.yard) return c.value;
    let value = held(b, 'dress', () => dress(b));
    // worked out again (any road or lot edit does that) and just the same: the same object, so what
    // is kept by it (the 3D paving, the garden) stays
    const lot = D.get('lots', b.lot), sig = value ? JSON.stringify(value) + JSON.stringify(lot && [lot.polygon, lot.front]) : '';
    if (c && c.sig === sig && c.resolved === b.resolved) value = c.value;
    cache.set(b.id, { version: base, resolved: b.resolved, yard: b.yard, value, sig });
    if (cache.size > 20000) cache.clear();
    return value;
  };
  function dress(b) {
    const fp = b.resolved && b.resolved.footprint, lot = D.get('lots', b.lot);
    if (!fp || fp.length < 3 || !lot || !lot.front || lot.front.length < 2) return null;
    const type = B.type(b.buildingType) || {};
    const { len, u, v, local, world, ext } = B.frontFrame(lot);
    if (len < 2) return null;
    const be = ext(fp), le = ext(lot.polygon);
    const inLot = (r) => [[r.u0 + 0.15, r.v0 + 0.4], [r.u1 - 0.15, r.v0 + 0.4], [r.u1 - 0.15, r.v1 - 0.1], [r.u0 + 0.15, r.v1 - 0.1]].every((q) => {
      const p = world(q[0], q[1]);
      return G.pointInPoly(lot.polygon, p[0], p[1]);
    });
    const out = { world, drive: null, walk: null, apron: 0, seg: null, s: 0, side: 1 };
    const geo = frontage(lot, world, len, out);
    if (b.resolved.home) MB.homePlan.dress(b, out); // (laid out with the rest of its yard: js/home-plan.js)
    else {
    // A driveway runs down whichever side of the house has the room for one.
    // the yard's own choices (yard.js): a side for the driveway, its width, or none at all
    const yard = b.yard || {}, forced = yard.drive === 'left' || yard.drive === 'right';
    const lowIsLeft = u[0] * v[1] - u[1] * v[0] > 0; // seen from the street, is the start of the frontage on the left?
    // (a house on a stair lane, lot.lane: none, no car gets up the steps; its front walk stays)
    const want = yard.drive === 'none' || lot.lane ? 0 : type.driveway || (forced || yard.driveWidth ? 3.5 : 0);
    // A garage built with the house (buildings.js r.garage): the driveway runs up to its doors,
    // straight in front of an attached one, or down the side of the house to a detached one behind.
    const gar = b.resolved.garage;
    if (gar && want > 0 && be.v0 > -0.5 && !forced) {
      const ge = ext(gar.polygon);
      let r = null;
      if (gar.kind === 'attached') r = { u0: ge.u0 + 0.2, u1: ge.u1 - 0.2, v0: 0, v1: ge.v0 };
      else {
        const left = (ge.u0 + ge.u1) / 2 < (be.u0 + be.u1) / 2, w = Math.min(yard.driveWidth || want - 0.5, 4.5);
        const u1 = left ? be.u0 - 0.35 : Math.min(ge.u1 - 0.3, be.u1 + 0.35 + w), u0 = left ? Math.max(ge.u0 + 0.3, u1 - w) : be.u1 + 0.35;
        if (u1 - u0 >= 2.3) r = { u0, u1, v0: 0, v1: ge.v0 };
      }
      if (r && r.u1 - r.u0 >= 2.3 && inLot(r)) out.drive = r;
    }
    // A garage under a row house (type.garageUnder, yard.js Y.garageUnder): a paved apron straight
    // in from the street to its door; a pair's two aprons meet as one
    if (!out.drive && (type.garageUnder || type.carportUnder || type.tuckUnder) && MB.yard && MB.yard.garageUnder && be.v0 > (type.carportUnder || type.tuckUnder ? 0.4 : 1)) {
      const cf = MB.yard.ccw(fp), cp = type.carportUnder || type.tuckUnder ? MB.yard.carportUnder(b, cf) : null;
      if (cp) {
        const us = [cp.a, cp.c].map((p) => local(p)[0]);
        out.drive = { u0: Math.min(...us) - 0.15, u1: Math.max(...us) + 0.15, v0: 0, v1: be.v0, under: true };
      }
      const g = cp || type.carportUnder || type.tuckUnder ? null : MB.yard.garageUnder(b, cf);
      if (g) {
        const p = cf[g.i], q = cf[(g.i + 1) % cf.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const us = [g.s0, g.s1].map((s) => local([p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l])[0]);
        out.drive = { u0: Math.min(...us) - 0.15, u1: Math.max(...us) + 0.15, v0: 0, v1: be.v0, under: true };
      }
    }
    // A Japanese house's paved front (type.frontPad): one car's width of concrete straight in from
    // the street to the house, at one end of its front (seeded), where a lawn would be; only where a
    // kei car (3.4 m) fits
    if (!out.drive && type.frontPad && yard.drive !== 'none' && be.v0 >= 3.7) {
      // at the end of the front away from the door, never across its steps (up to 1.1 m either side
      // of a sliding door, view3d liftedDoors, and a margin)
      const w = Math.min(2.8, be.u1 - be.u0 - 0.6), fdoors = (MB.view3d && MB.view3d.doors ? MB.view3d.doors(b) : []).filter((dr) => -(dr.nx * v[0] + dr.ny * v[1]) > 0.3).map((dr) => local([dr.x, dr.y])[0]);
      const du = fdoors.length ? fdoors[0] : null, left = du == null ? (b.seed >>> 0) % 2 === 0 : du > (be.u0 + be.u1) / 2;
      const pad = (lf) => (lf ? { u0: be.u0 + 0.1, u1: be.u0 + 0.1 + w, v0: 0, v1: be.v0 } : { u0: be.u1 - 0.1 - w, u1: be.u1 - 0.1, v0: 0, v1: be.v0 });
      // (never in front of an open stair up the front corner, Okinawa: view3d outsideStair; the
      // other end then, or no paved front)
      const ost = MB.view3d && MB.view3d.outsideStair ? MB.view3d.outsideStair(b) : null, su = ost ? ost.quad.map((p) => local(p)[0]) : null;
      const offStair = (q) => !su || q.u1 < Math.min(...su) - 0.3 || q.u0 > Math.max(...su) + 0.3;
      let r = pad(left);
      if (!offStair(r)) r = pad(!left);
      if (w >= 2.3 && offStair(r) && (du == null || du < r.u0 - 1.25 || du > r.u1 + 1.25)) out.drive = r;
    }
    if (!out.drive && want > 0 && be.v0 > -0.5) {
      const gapL = be.u0 - le.u0, gapR = le.u1 - be.u1, left = forced ? (yard.drive === 'left') === lowIsLeft : gapL >= gapR;
      const w = Math.min(yard.driveWidth || want - 0.5, (left ? gapL : gapR) - 0.6);
      if (w >= 2.3) {
        const u1 = left ? be.u0 - 0.35 : be.u1 + 0.35 + w;
        const r = { u0: u1 - w, u1, v0: 0, v1: be.v0 + Math.min(want >= 4.5 ? 16 : 9, (be.v1 - be.v0) * 0.6) };
        if (inLot(r)) out.drive = r;
      }
    }
    // A front walk from the street to the door: the door the 3D view draws, whichever of the
    // building's doors most nearly faces the street.
    const doors = MB.view3d && MB.view3d.doors ? MB.view3d.doors(b) : [];
    let door = null, facing = 0.3;
    for (const dr of doors) {
      const dot = -(dr.nx * v[0] + dr.ny * v[1]);
      if (dot > facing) {
        facing = dot;
        door = dr;
      }
    }
    // A row of shops at the sidewalk (r.shops): paving across the whole front, wall to wall, so
    // every shop's door opens on to it; no walk up to one door.
    const row = b.resolved.shops && b.resolved.shops.length && be.v0 > -0.5;
    if (row && yard.walk !== 'none') out.walk = { u0: be.u0, u1: be.u1, v0: 0, v1: Math.max(be.v0, 0.02), row: true };
    else if (door && yard.walk !== 'none') {
      const q = local([door.x, door.y]);
      if (q[1] >= 0.8 && q[1] < 45) {
        const r = { u0: q[0] - 0.6, u1: q[0] + 0.6, v0: 0, v1: q[1] };
        // keep it off the driveway: where they would overlap, the driveway already reaches the street
        const clash = out.drive && r.u1 > out.drive.u0 && r.u0 < out.drive.u1;
        if (!clash && inLot(r)) out.walk = r;
      }
    }
    // Bicycles at the front (feature 'bike-rack', Japan): along the front of the house on the lot,
    // clear of the driveway and the walk, nose-in where there is 1.9 m to the street, else parked
    // along the wall one behind the other, else none. The garden plants round them.
    const feats = b.resolved.features || [];
    if (feats.includes('bike-rack') && be.v0 > 0.8) {
      const nose = be.v0 >= 1.9, depth = nose ? 1.55 : 0.6, step = nose ? 0.6 : 1.9;
      let free = [[Math.max(be.u0, le.u0) + 0.2, Math.min(be.u1, le.u1) - 0.2]];
      // (and clear of an apato's outside stair, which comes down along the front: view3d galleryStair)
      const st = MB.view3d && MB.view3d.galleryStair ? MB.view3d.galleryStair(b) : null;
      const stair = st ? { u0: Math.min(local(st.a)[0], local(st.c)[0]), u1: Math.max(local(st.a)[0], local(st.c)[0]) } : null;
      // (and off the front steps, which run wider than the walk: up to 1.1 m either side of a
      // sliding entry door, view3d liftedDoors)
      const dq = door ? local([door.x, door.y])[0] : null, steps = dq != null ? { u0: dq - 1.15, u1: dq + 1.15 } : null; // (the 0.3 m kept round each below)
      for (const r of [out.drive, out.walk, stair, steps]) if (r) free = free.flatMap(([a, c]) => [[a, Math.min(c, r.u0 - 0.3)], [Math.max(a, r.u1 + 0.3), c]]).filter(([a, c]) => c - a > 0.5);
      free.sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
      const want = 3 + Math.floor(B.rng(b.seed, 'bike-count')() * 5);
      if (free.length) {
        const [a, c] = free[0], n = Math.min(want, Math.floor((c - a) / step));
        const r = { u0: a, u1: a + n * step, v0: be.v0 - 0.15 - depth, v1: be.v0 - 0.15, along: !nose, n };
        if (n >= (nose ? 2 : 1) && inLot(r)) out.bikes = r;
      }
    }
    }
    if (!out.drive && !out.walk) return null;
    if (geo) {
      // measured at each corner, not once for the lot: on a bend, or at the side of a lot, the kerb
      // is nearer or further than at the middle of the frontage
      const dm = R.dims(out.seg);
      const reach = (pu, edge) => { const p = world(pu, 0), n = G.nearestOnPoly(geo.poly, p[0], p[1]); return U.clamp(n.d - edge, 0, 6); };
      // the driveway out to the kerb (ap: how far at u0 and at u1)
      if (out.drive) out.drive.ap = [reach(out.drive.u0, dm.roadway / 2), reach(out.drive.u1, dm.roadway / 2)];
      // the front walk on to the back of the sidewalk, or to the road where there is none
      if (out.walk) {
        const edge = dm.sidewalk > 0 ? dm.total / 2 : dm.roadway / 2;
        out.walk.gap = [reach(out.walk.u0, edge), reach(out.walk.u1, edge)];
      }
    }
    if (out.drive && geo) {
      const p = world((out.drive.u0 + out.drive.u1) / 2, 0), st = R.stationAt(geo, p[0], p[1]);
      out.s = st.s;
      out.side = st.side; // which side of the road the lot is on
    }
    return out;
  }
  // The same, as plain outlines on the map: [{kind: 'drive' | 'walk', polygon}], paving
  // carried on across the sidewalk to the kerb.
  F.shapes = function (b) {
    const d = F.dress(b);
    if (!d) return [];
    const out = [];
    for (const kind of ['drive', 'walk']) {
      const r = d[kind];
      if (!r) continue;
      const e = kind === 'drive' ? r.ap || [d.apron, d.apron] : r.gap || [0, 0];
      out.push({ kind, polygon: [d.world(r.u0, -e[0]), d.world(r.u1, -e[1]), d.world(r.u1, r.v1), d.world(r.u0, r.v1)] });
    }
    return out;
  };
  // Where driveways meet a road: [{s, side}], distance along it and which side. Street trees
  // keep clear of these.
  let cuts = null, mouths = null, fronts = null, cutsVersion = -1, cutsStale = true;
  // (and the stretch of kerb each way in from the road spans, for the curb cut: F.mouthsOn)
  const mouth = (seg, world, u0, u1) => {
    const g = R.geo(seg);
    if (!g || !g.poly || g.poly.length < 2) return;
    const a = R.stationAt(g, ...world(u0, 0)), b = R.stationAt(g, ...world(u1, 0));
    if (!mouths.has(seg.id)) mouths.set(seg.id, []);
    mouths.get(seg.id).push({ s0: Math.min(a.s, b.s), s1: Math.max(a.s, b.s), side: a.side });
  };
  let boards = null, boardsOf = null, paths = new Map();
  F.pathsOn = (segId) => { allCuts(); return paths.get(segId) || []; }; // (homes' front walks along a road: [{ s, side, half }])
  const show = (id, q) => { if (!boards.has(id)) boards.set(id, []); boards.get(id).push(q); };
  // the signs of businesses along a road: [{ s, side, hw }], which its trees stand clear of (treegen.js forSeg)
  // (after the cuts, never with them: a post sign's place asks where the lot's own trees stand, those where the poles
  // stand, and those where the cuts are)
  F.signsOn = (segId) => {
    allCuts();
    if (boardsOf !== cuts) {
      boardsOf = cuts; boards = new Map();
      for (const b of D.list('buildings')) {
        if (!b.lotPlan && !b.frontPlan) continue;
        const pd = F.yard(b) ? null : F.pad(b);
        if (pd && pd.seg) {
          for (const sg of pd.signs) if (sg.t !== 'casino' && sg.t !== 'heart') show(pd.seg.id, { s: pd.s + (sg.u - pd.sU) * (pd.dir || 1), side: pd.side, hw: sg.t === 'googie' ? 1.8 : sg.panels > 1 ? 1.9 : 1.6 });
          if (b.lotPlan) for (const q of pd.walks || []) if (q.v0 < 0.1) show(pd.seg.id, { s: pd.s + ((q.u0 + q.u1) / 2 - pd.sU) * (pd.dir || 1), side: pd.side, hw: -0.8 }); // (nor a trunk where people come in)
          continue;
        }
        // (a shop's sign on its post in the front yard: js/front-plan.js)
        if (b.frontPlan && MB.frontPlan && MB.frontPlan.postOf) { const q = MB.frontPlan.postOf(b); if (q) { const st = R.stationAt(R.geo(q.seg), q.x, q.y); show(q.seg.id, { s: st.s, side: st.side, hw: 0.8 }); } }
      }
    }
    return boards.get(segId) || [];
  };
  const allCuts = () => {
    if (cutsVersion !== version || cutsStale) {
      cuts = new Map();
      mouths = new Map();
      fronts = new Map(); paths = new Map();
      cutsVersion = version;
      cutsStale = false;
      for (const b of D.list('buildings')) {
        // (a theater's marquee: no lamp post, power pole, street tree or bench before it)
        const mq = B.marquee ? B.marquee(b) : 0, lt = mq && D.get('lots', b.lot), sg = lt && lt.frontageSegment ? R.seg(lt.frontageSegment) : null, fd = sg && b.resolved && b.resolved.footprint && b.resolved.frontDir;
        if (fd) { const fp = b.resolved.footprint, far = Math.max(...fp.map((p) => p[0] * fd[0] + p[1] * fd[1])), l = fp.filter((p) => p[0] * fd[0] + p[1] * fd[1] > far - 0.3), st = R.stationAt(R.geo(sg), l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length); if (!fronts.has(sg.id)) fronts.set(sg.id, []); fronts.get(sg.id).push({ s: st.s, side: st.side, half: mq + 0.8 }); if (!cuts.has(sg.id)) cuts.set(sg.id, []); for (let o = -mq; o <= mq + 0.01; o += mq / Math.ceil(mq / 3)) cuts.get(sg.id).push({ s: st.s + o, side: st.side }); }
        const y = F.yard(b);
        if (y && y.gates) {
          if (y.seg) for (const q of y.gates) { mouth(y.seg, y.world, q.u0, q.u1); if (!cuts.has(y.seg.id)) cuts.set(y.seg.id, []); for (let u = q.u0 + 0.6; u < q.u1; u += 2.4) { const p = y.world(u, 0), st = R.stationAt(R.geo(y.seg), p[0], p[1]); cuts.get(y.seg.id).push({ s: st.s, side: st.side }); } }
          continue;
        }
        if (y && y.seg) {
          mouth(y.seg, y.world, y.gate.u0, y.gate.u1);
          // a gateway as wide as a truck turning in: keep the whole of it clear
          if (!cuts.has(y.seg.id)) cuts.set(y.seg.id, []);
          const gw = y.gate.u1 - y.gate.u0;
          for (let o = -gw / 2 + 1; o <= gw / 2 - 1; o += 2.5) cuts.get(y.seg.id).push({ s: y.s + o, side: y.side });
          continue;
        }
        // (a palace casino's gates and its way to the parking: no tree, lamp or pole before either)
        const sh = b.resolved && b.resolved.shore;
        if (sh && (sh.palace || sh.jazz)) {
          const wo = MB.shorePlan.world(sh);
          // (and no tree before an old casino's marquee, or its sign cannot be read)
          if (sh.jazz) { const p = wo(...sh.door), h = R.hitSegment(p[0], p[1], 40, true), sg = h && h.seg; if (sg) { const st = R.stationAt(R.geo(sg), p[0], p[1]); if (!cuts.has(sg.id)) cuts.set(sg.id, []); for (let o = -14; o <= 14; o += 2.8) cuts.get(sg.id).push({ s: st.s + o, side: st.side }); } }
          for (const a of sh.areas) if (a.kind === 'driveway') {
            const [u0, v0, u1] = a.rect, um = (u0 + u1) / 2, p = wo(um, v0), h = R.hitSegment(p[0], p[1], 40, true), sg = h && h.seg; if (!sg) continue;
            const st = R.stationAt(R.geo(sg), p[0], p[1]), half = (u1 - u0) / 2 + (Math.abs(um - sh.door[0]) < 1 ? 3.6 : 1); if (!cuts.has(sg.id)) cuts.set(sg.id, []);
            mouth(sg, (u) => wo(u, v0), u0, u1); for (let o = -half; o <= half + 0.01; o += half / Math.ceil(half / 2)) cuts.get(sg.id).push({ s: st.s + o, side: st.side });
          }
          continue;
        }
        // (the drives of a hospital, a school, a station: what would stand in one stands clear of it, nothing beside it moves.
        // r: how far to each side of s it reaches)
        if (sh && sh.campus) {
          const wo = MB.shorePlan.world(sh);
          for (const a of sh.areas) if (a.kind === 'driveway') {
            const [u0, v0, u1] = a.rect, p = wo((u0 + u1) / 2, v0), h = R.hitSegment(p[0], p[1], 40, true), sg = h && h.seg; if (!sg) continue;
            const st = R.stationAt(R.geo(sg), p[0], p[1]), off = Math.hypot(p[0] - st.n.x, p[1] - st.n.y); if (off > R.dims(sg).total / 2 + 1.5) continue; // (one inside the grounds)
            if (!cuts.has(sg.id)) cuts.set(sg.id, []); cuts.get(sg.id).push({ s: st.s, side: st.side, r: (u1 - u0) / 2 + 0.5 });
          }
        }
        const pd = F.pad(b);
        if (pd && pd.seg) {
          if (!cuts.has(pd.seg.id)) cuts.set(pd.seg.id, []);
          for (const en of pd.entries) mouth(pd.seg, pd.world, en.u0, en.u1);
          for (const en of pd.entries) for (let o = -2.5; o <= 2.5; o += 2.5) cuts.get(pd.seg.id).push({ s: pd.s + ((en.u0 + en.u1) / 2 - pd.sU) * (pd.dir || 1) + o, side: pd.side });
          // (and a casino's pylon or a chapel's heart: no street tree's crown through it)
          for (const sg of pd.signs) if (sg.t === 'casino' || sg.t === 'heart') for (let o = -3; o <= 3; o += 3) cuts.get(pd.seg.id).push({ s: pd.s + (sg.u - pd.sU) * (pd.dir || 1) + o, side: pd.side });
          continue;
        }
        const d = F.dress(b);
        // (where its front walk meets the street: no pole stands in it)
        if (d && d.walk && d.world) { const lt = D.get('lots', b.lot), sg = d.seg || (lt && lt.frontageSegment ? R.seg(lt.frontageSegment) : null); if (sg) { const p = d.world((d.walk.u0 + d.walk.u1) / 2, 0), st = R.stationAt(R.geo(sg), p[0], p[1]); if (!paths.has(sg.id)) paths.set(sg.id, []); paths.get(sg.id).push({ s: st.s, side: st.side, half: Math.abs(d.walk.u1 - d.walk.u0) / 2 + 0.55 }); } }
        if (!d || !d.drive || !d.seg) continue;
        if (!cuts.has(d.seg.id)) cuts.set(d.seg.id, []);
        cuts.get(d.seg.id).push({ s: d.s, side: d.side, house: true });
        mouth(d.seg, d.world, d.drive.u0, d.drive.u1);
      }
    }
  };
  F.cutsOn = function (segId) {
    allCuts();
    return cuts.get(segId) || [];
  };
  // Where a drive, a yard's gateway or a pad's entrance crosses a road's sidewalk: [{s0, s1, side}],
  // the stretch along the road at the lot line (view3d drops the kerb there: a curb cut)
  F.mouthsOn = function (segId) {
    allCuts();
    return mouths.get(segId) || [];
  };

  // ---- industrial yards ---------------------------------------------------------------------

  const SALT_DOMES = new Set(['rjy-road-depot']); // (a road depot's salt dome out back)
  const STORAGE_ROWS = new Set(['rjr-self-storage']); // (rental containers in rows behind a self-storage's sheds)
  const SILO_BARNS = new Set(['rjy-dairy-barn']); // (a Hokkaido dairy barn's round silo)
  const NET_SHEDS = new Set(['rjp-net-shed']); // (nets drying on racks in front: a fishing port's net sheds)
  // A warehouse or works stands back behind a paved truck court (buildings.js leaves the room):
  // the court runs the width of the lot, with a lane down one side to the back, a gateway to
  // the street on the lane side, loading docks along the front wall with trailers backed up to
  // some of them, staff parking along the street at the office end, floodlights on poles, and
  // a chain-link fence round the lot. Worked out, never stored, like driveways.
  //   {world, local, court, lane, gate: {u0, u1}, office: 'lo' | 'hi', docks: [u], trailers:
  //    [{u, len, color}], stalls: [{u0, u1, v0, v1}], lights: [{u, v}], fences: [[points]],
  //    wall: {v, u0, u1}, apron, seg, s}   (u along the street side, v into the lot, metres)
  // A workshop's yard has roll-up bays at ground level instead of docks, no lane, and vans,
  // pallets, a dumpster and maybe a container or two; a factory's has fewer docks and a tank yard
  // out back. Every yard gets parked cars in its stalls.
  //   kind: 'warehouse' | 'workshop' | 'factory', bays: [u], back: {u0, u1, v0, v1} | null,
  //   props: [{t: 'car' | 'van' | 'pickup' | 'box-truck' | 'pallets' | 'dumpster' | 'container' |
  //            'tank', u, v, along (true: long side down the lot's depth), len, w, h, color}]
  F.isYard = (b) => !!b && !b.designId && (!!(b.resolved && b.resolved.industry) || B.WORKS.includes(B.character(B.type(b.buildingType))));
  const ycache = new Map();
  F.yard = function (b) {
    if (!F.isYard(b)) return null;
    const c = ycache.get(b.id);
    // (version, not base: the fence depends on what the neighbours are)
    if (c && c.version === version && c.resolved === b.resolved) return c.value;
    const value = held(b, 'yard', () => yard(b)), lot = D.get('lots', b.lot);
    F.stats.yards++;
    ycache.set(b.id, { version, resolved: b.resolved, value, box: lot && lot.polygon ? G.bbox(lot.polygon, 0) : null });
    if (ycache.size > 20000) ycache.clear();
    return value;
  };
  const CARS = ['#d8d8d4', '#2a2c30', '#8e9296', '#6b1f1f', '#2f4566', '#b8b2a4', '#3f4a3e', '#c9c9c4'];
  const VANS = ['#f0f0ec', '#f0f0ec', '#e8e8e4', '#c9ccd0', '#2f4f7a', '#8a2f2a', '#3d4a3a'];
  const CONTAINERS = ['#8a3a2e', '#2f5a7a', '#5f6f4a', '#a8702f', '#6f7378', '#2f6b5f', '#7a2f3a'];
  const JP_BODIES = ['#c8ccd0', '#c8ccd0', '#d8dadc', '#eeeeea', '#eeeeea', '#b8bcc0']; // (aluminium wing bodies, white vans)
  const JP_CABS = ['#eeeeea', '#eeeeea', '#e8e8e4', '#2f5f9a', '#3a7a4a', '#d8c23a', '#8a2f2a', '#5a8ab8'];
  const TRAILERS = ['#e8e8e4', '#e8e8e4', '#dcdcd6', '#c9ccd0', '#e8e8e4', '#8a2f2a', '#2f4f7a', '#d9d4c3'];
  function yard(b) {
    const fp = b.resolved && b.resolved.footprint, lot = D.get('lots', b.lot);
    if (!fp || fp.length < 3 || !lot || !lot.front || lot.front.length < 2) return null;
    const { len, u, v, local, world, ext } = B.frontFrame(lot);
    if (b.resolved.industry) return planned(b, lot, world, local, len);
    if (len < 8) return null;
    const be = ext(fp), le = ext(lot.polygon);
    const depth = be.v0; // the court: from the lot line to the building's front wall
    if (depth < 9 || be.u1 - be.u0 < (B.BOATS.includes(B.character(B.type(b.buildingType))) || B.FARMS.includes(B.character(B.type(b.buildingType))) ? 5 : 10)) return null;
    const rng = U.mulberry32(B.hash('yard|' + b.id + '|' + (b.seed | 0)));
    const kind = B.character(B.type(b.buildingType)), boat = B.BOATS.includes(kind), farm = B.FARMS.includes(kind), fish = kind === 'fishhouse', shop = kind === 'workshop' || fish || boat || farm;
    const out = { world, local, kind, boat, farm, boatDoors: [], court: null, lane: null, gate: null, office: 'lo', docks: [], bays: [], backBays: [], backV: be.v1, trailers: [], stalls: [], lights: [], fences: [], props: [], back: null, wall: { v: be.v0, u0: be.u0, u1: be.u1 }, apron: 0, seg: null, s: 0, side: 1 };
    const prop = (t, pu, pv, along, len, w, h, color) => out.props.push({ t, u: pu, v: pv, along, len, w, h, color });
    const any = (l) => l[Math.floor(rng() * l.length)];
    const geo = frontage(lot, world, len, out);
    out.geo = geo;
    const works = b.resolved.lot && b.resolved.lot.works; // (a works with its lot laid out as areas: js/works-plan.js)
    if (works) { MB.worksPlan.fill(out, b, rng); return fenced(b, lot, out, len); }
    const lu0 = Math.max(le.u0, 0) + 0.5, lu1 = Math.min(le.u1, len) - 0.5;
    out.court = { u0: lu0, u1: lu1, v0: 0, v1: be.v0 };
    // the lane runs down the wider side of the building; the office is at the other end
    const gapLo = be.u0 - lu0, gapHi = lu1 - be.u1, laneLo = gapLo >= gapHi;
    if (!shop && Math.max(gapLo, gapHi) >= 3.5) out.lane = laneLo ? { u0: lu0, u1: be.u0 - 0.15, v0: be.v0, v1: be.v1 } : { u0: be.u1 + 0.15, u1: lu1, v0: be.v0, v1: be.v1 };
    out.office = laneLo ? 'hi' : 'lo';
    const gw = shop ? Math.min(9, (lu1 - lu0) * 0.5) : Math.min(12, (lu1 - lu0) * 0.4);
    out.gate = laneLo ? { u0: lu0 + 0.5, u1: lu0 + 0.5 + gw } : { u0: lu1 - 0.5 - gw, u1: lu1 - 0.5 };
    if (boat) boatyard(out, b, be, le, lu0, lu1, depth, laneLo, rng, any, prop);
    if (farm) farmyard(out, b, lot, be, le, lu0, lu1, laneLo, rng, any, prop);
    // docks along the front wall, clear of the office end and the corners
    const bw = be.u1 - be.u0, officeW = Math.min(10, bw * 0.28);
    const d0 = laneLo ? be.u0 + 1.6 : be.u0 + officeW + 1, d1 = laneLo ? be.u1 - officeW - 1 : be.u1 - 1.6;
    if (boat || farm) {
      // (a boatyard's doors and boats are laid out by boatyard(), a farm by farmyard())
    } else if (shop) {
      // a workshop: two to four roll-up bays at ground level, with vans and pickups nosed up to some
      const nb = U.clamp(Math.floor((d1 - d0) / 5), 1, 4);
      for (let i = 0; i < nb; i++) out.bays.push(d0 + (d1 - d0) * ((i + 0.5) / nb));
      for (const bu of out.bays) {
        if (rng() < 0.35) continue;
        const t = any(['van', 'van', 'pickup', 'pickup', 'box-truck']), len = t === 'box-truck' ? 7.4 : t === 'van' ? 5.9 : 5.6;
        if (depth - len - 1.5 < 4) continue;
        prop(t, bu + (rng() - 0.5) * 0.6, be.v0 - 1.2 - len / 2 - rng() * 1.5, true, len, t === 'box-truck' ? 2.4 : 2.0, t === 'box-truck' ? 3.2 : t === 'van' ? 2.5 : 1.85, any(VANS));
      }
      // a fishing port's net shed (NET_SHEDS): nets drying on a rack or two in the front court, at
      // the end away from the gate, clear of the bays' doors
      if (NET_SHEDS.has(b.buildingType) && be.v0 > 2.2) {
        const nr = lu1 - lu0 > 12 ? 2 : 1;
        for (let i = 0; i < nr; i++) {
          const cu = laneLo ? lu1 - 2.3 - i * 4.4 : lu0 + 2.3 + i * 4.4;
          if (cu - 1.9 < lu0 || cu + 1.9 > lu1) continue;
          prop('netrack', cu, Math.min(1.2, be.v0 / 2), false, 3.6, 0.9, 2.1, any(['#2f5a46', '#3a5a7a', '#5a6a3a']));
        }
      }
    } else {
      const nd = Math.min(kind === 'factory' ? 6 : bw > 90 ? 28 : 14, Math.floor((d1 - d0) / 4.3));
      for (let i = 0; i < nd; i++) out.docks.push(d0 + (d1 - d0) * ((i + 0.5) / nd));
    }
    // trailers backed up to some docks, if the court is deep enough to swing a truck in. A pack
    // with Japanese trucks (biome.trucks 'jp'): rigid cab-over trucks instead, within Japan's 2.5 m
    // width and 3.8 m height: 10-tonne wing trucks (12 m) and 4-tonne ones (8.4 m); 'jp-port' adds
    // 40 ft container chassis behind cab-over tractors (16.4 m). Each kind: t.kind, t.cab colour.
    const zone = lot.zone && D.get('zones', lot.zone), pk = (MB.zones && B.biome(MB.zones.biomeOf(zone, zone && zone.segment))) || {};
    const jpT = /^jp/.test(pk.trucks || ''), room0 = depth - 6;
    let tl = Math.min(14.6, room0);
    if (jpT) {
      tl = 0;
      const kinds = [['wing10', 12.0], ['wing10', 12.0], ['wing4', 8.4]].concat(pk.trucks === 'jp-port' ? [['chassis40', 16.4], ['chassis40', 16.4]] : []);
      for (const du of out.docks) {
        if (rng() >= 0.45) continue;
        let pick = any(kinds);
        if (pick[1] > room0) pick = kinds.filter((q) => q[1] <= room0).sort((p, q) => q[1] - p[1])[0];
        if (!pick) continue;
        const kind = pick[0];
        out.trailers.push({ u: du, len: pick[1], kind, color: kind === 'chassis40' ? any(CONTAINERS) : any(JP_BODIES), cab: any(JP_CABS) });
        tl = Math.max(tl, pick[1]);
      }
    } else if (tl >= 8) for (const du of out.docks) if (rng() < 0.45) out.trailers.push({ u: du, len: tl, color: TRAILERS[Math.floor(rng() * TRAILERS.length)] });
    // staff parking along the street, at the office end, if trailers leave room in front of them
    const room = depth - (out.trailers.length ? tl : 0) - 8;
    if (room >= 5.6 && !boat && !farm) {
      const sl = laneLo ? out.gate.u1 + 2 : lu0 + 0.8, sr = laneLo ? lu1 - 0.8 : out.gate.u0 - 2;
      const ns = Math.min(lu1 - lu0 > 110 ? 40 : 18, Math.floor(((sr - sl) * 0.6) / 2.7));
      // (not where a workshop's van stands nosed up to its bay)
      const vanAt = (s0) => out.props.some((o) => o.along && Math.abs(o.u - (s0 + 1.35)) < 1.35 + o.w / 2 + 0.2 && o.v - o.len / 2 < 6.5);
      for (let i = 0; i < ns; i++) {
        const s0 = laneLo ? sr - (i + 1) * 2.7 : sl + i * 2.7;
        if (vanAt(s0)) continue;
        out.stalls.push({ u0: s0, u1: s0 + 2.7, v0: 0.8, v1: 6.3 });
        if (rng() < 0.6) prop('car', s0 + 1.35, 3.55 + (rng() - 0.5) * 0.4, true, 4.6, 1.85, 1.5, any(CARS));
      }
    }
    // by the office end of the wall: a dumpster, and pallets stacked against the wall
    const oEnd = out.office === 'lo' ? be.u0 : be.u1, inward = out.office === 'lo' ? 1 : -1;
    if (depth > 10 && !boat && !farm) {
      prop('dumpster', oEnd + inward * 1.6, be.v0 - 1.3, false, 1.9, 1.7, 1.25, any(['#2f5a3a', '#2f4566', '#3a3d42', '#6b4a2a']));
      const np = fish ? 0 : shop ? 1 + Math.floor(rng() * 3) : Math.floor(rng() * 2);
      for (let i = 0; i < np; i++) prop('pallets', oEnd + inward * (3.6 + i * 1.4), be.v0 - 0.75, false, 1.2, 1.0, 0.5 + Math.floor(rng() * 5) * 0.15, '#a88a5c');
    }
    // a lobster pound or bait shop: lobster traps stacked along the front and down a side, an ice
    // chest by the door, a board of buoys on the wall
    if (fish) {
      const nt = 1 + Math.floor(rng() * 3);
      for (let i = 0; i < nt; i++) {
        const tu = oEnd + inward * (4 + i * 2.4);
        if ((inward > 0 && tu + 1.1 > be.u1) || (inward < 0 && tu - 1.1 < be.u0)) break;
        prop('traps', tu, be.v0 - 0.55, false, 2, 0.6, 0.42 * (2 + Math.floor(rng() * 3)), '#3f7a4a');
      }
      const sideGap = laneLo ? gapLo : gapHi, su = laneLo ? be.u0 - 0.6 : be.u1 + 0.6, sl = Math.min(6, be.v1 - be.v0 - 2);
      if (sideGap >= 1.6 && sl >= 2) prop('traps', su, be.v0 + 1 + sl / 2, true, sl, 0.6, 0.42 * 3, '#3f7a4a');
      prop('icebox', (be.u0 + be.u1) / 2 - inward * 2.4, be.v0 - 0.6, false, 1.6, 0.8, 1.0, '#eef2f4');
      prop('buoys', (be.u0 + be.u1) / 2 + inward * 1.6, be.v0 - 0.05, false, Math.min(2.4, (be.u1 - be.u0) / 4), 0.1, 2.5, '#8a7a65');
    }
    pierOf(b, lot, out, be, lu0, lu1, rng);
    // a workshop keeps a container or two down a side of the building, if there is room
    if (shop && !boat && !fish && !farm) {
      const sideGap = laneLo ? gapLo : gapHi, su = laneLo ? be.u0 - 1.4 : be.u1 + 1.4;
      const nc = sideGap >= 3.2 ? Math.min(Math.floor((be.v1 - be.v0) / 6.4), rng() < 0.6 ? 2 : 1) : 0;
      for (let i = 0; i < nc; i++) prop('container', su, be.v0 + 3.3 + i * 6.4, true, 6.06, 2.44, 2.59, any(CONTAINERS));
    }
    // a factory's tank yard: out back, a row of tanks on concrete
    if (kind === 'factory') {
      const bv0 = be.v1 + 1, bv1 = le.v1 - 1.2, dr = bv1 - bv0;
      if (dr >= 5) {
        out.back = { u0: Math.max(lu0, be.u0 - (out.lane ? out.lane.u1 - out.lane.u0 + 0.3 : 0)), u1: Math.min(lu1, be.u1 + 0.3), v0: be.v1 - 0.2, v1: bv1 };
        if (laneLo) out.back.u0 = lu0;
        else out.back.u1 = lu1;
        const rad = Math.min(3.6, dr / 2 - 0.4), pitch = rad * 2 + 1.6, nt = Math.min(5, Math.floor((be.u1 - be.u0 - 2) / pitch));
        const h = 5 + rng() * 7, tk = any(['#d9d9d4', '#c9ccd0', '#e8e8e4', '#9aa3aa']);
        for (let i = 0; i < nt; i++) prop('tank', be.u0 + 1 + pitch * (i + 0.5), (bv0 + bv1) / 2, true, rad * 2, rad * 2, h * (i % 3 === 1 ? 0.85 : 1), tk);
      }
    }
    // a Snow Country road depot's salt and grit dome out back (SALT_DOMES, a type-id set: no
    // migration), behind the plough sheds, its door to the lane's side
    if (SALT_DOMES.has(b.buildingType) && !out.back) {
      const bv0 = be.v1 + 0.8, bv1 = le.v1 - 1.2, dr = bv1 - bv0, bw = be.u1 - be.u0, D = Math.min(12, dr - 0.4, bw - 5);
      if (D >= 5) {
        out.back = { u0: Math.max(lu0, be.u0 - (out.lane ? out.lane.u1 - out.lane.u0 + 0.3 : 0)), u1: Math.min(lu1, be.u1 + 0.3), v0: be.v1 - 0.2, v1: bv1 };
        if (laneLo) out.back.u0 = lu0;
        else out.back.u1 = lu1;
        prop('saltdome', (be.u0 + be.u1) / 2 + (laneLo ? 1 : -1) * 0.8, bv0 + D / 2 + 0.1, true, D, D, D * 0.62, any(['#d8d4c8', '#c8ccc8', '#b8c0c4']));
        out.props[out.props.length - 1].door = laneLo ? -1 : 1;
      }
    }
    // a roadside self-storage (STORAGE_ROWS, a type-id set: no migration): rows of rental
    // containers behind the sheds, long side to the street, doors to an aisle
    if (STORAGE_ROWS.has(b.buildingType)) {
      const bv0 = be.v1 + 0.7, bv1 = le.v1 - 0.7, nr = Math.min(2, Math.floor((bv1 - bv0 + 0.5) / 3.2)), cu0 = Math.max(lu0 + 0.4, be.u0 - 1), cu1 = Math.min(lu1 - 0.4, be.u1 + 1);
      const nc = Math.floor((cu1 - cu0) / 6.3), pal = ['#e8e8e4', '#2f5a7a', '#c84a3a', '#e8c23a', '#3a7a4a'], kc = any(pal);
      if (nr > 0 && nc > 0) {
        out.back = { u0: cu0 - 0.3, u1: cu1 + 0.3, v0: be.v1 - 0.2, v1: bv1 + 0.3 };
        for (let r = 0; r < nr; r++) for (let i = 0; i < nc; i++) prop('container', cu0 + (cu1 - cu0 - nc * 6.3) / 2 + 3.15 + i * 6.3, bv0 + 1.22 + r * 3.2, false, 6.06, 2.44, 2.59, kc);
      }
    }
    // a Hokkaido dairy barn's round silo beside it (SILO_BARNS, a type-id set: no migration), on the
    // side away from the lane, toward the front: concrete staves under a steel dome
    if (SILO_BARNS.has(b.buildingType)) {
      // (else behind the barn, at its end away from the lane, where the lot runs on far enough)
      const gap = laneLo ? gapHi : gapLo, D = Math.min(5, gap - 1.4), H = 11 + rng() * 4, k = any(['#d8d4cc', '#c8c4ba', '#a8483a']);
      const Db = Math.min(5, le.v1 - 1.4 - (be.v1 + 0.6), be.u1 - be.u0 - 1);
      if (D >= 3.4 && be.v1 - be.v0 > D + 1) prop('farmsilo', laneLo ? be.u1 + 0.5 + D / 2 : be.u0 - 0.5 - D / 2, be.v0 + D / 2 + 1.2, true, D, D, H, k);
      else if (Db >= 3.4) prop('farmsilo', laneLo ? be.u1 - 0.5 - Db / 2 : be.u0 + 0.5 + Db / 2, be.v1 + 0.6 + Db / 2, true, Db, Db, H, k);
    }
    // floodlights at the front corners of the court, and one at the back of the lane
    if (farm) {
      // (no floodlights on a farm)
    } else if (shop) out.lights.push(laneLo ? { u: lu0 + 0.6, v: 1.2 } : { u: lu1 - 0.6, v: 1.2 });
    else out.lights.push({ u: lu0 + 0.6, v: 1.2 }, { u: lu1 - 0.6, v: 1.2 });
    if (out.back && out.back.v1 - out.back.v0 > 6) out.lights.push({ u: laneLo ? out.back.u1 - 0.6 : out.back.u0 + 0.6, v: out.back.v1 - 0.6 });
    if (out.lane && be.v1 - be.v0 > 25) out.lights.push({ u: laneLo ? lu0 + 0.6 : lu1 - 0.6, v: be.v1 - 2 });
    return fenced(b, lot, out, len);
  }
  // What a building by the water has out over it. at: { u, v, w } where a planned lot's quay lets it go out
  function pierOf(b, lot, out, be, lu0, lu1, rng, at) {
    const { world } = out, u = B.frontFrame(lot).u, any = (l) => l[Math.floor(rng() * l.length)], prop = (t, pu, pv, along, len, w, h, color) => out.props.push({ t, u: pu, v: pv, along, len, w, h, color });
    // a fish pier (type.waterfront): a wooden pier on piles from behind the shed out past the
    // shoreline, traps and an ice chest on its deck, cleats along it, a lobster boat tied up alongside
    out.pier = null;
    const wty = B.type(b.buildingType);
    if (wty && wty.waterfront) {
      const wb = B.waterBehind(lot);
      // (a ferry terminal's (type.ferry) is the slip: a wide trestle for the cars out past the
      // shore, timber dolphins at its mouth, the ferry in it, bow to the ramp)
      const ferry = !!wty.ferry, shrimp = !ferry && !!wty.shrimp, brk = !ferry && !shrimp && !!wty.breakwater;
      // (a Japanese fish market's (type.breakwater) is a concrete breakwater running well out past
      // the shore: tetrapods piled along its sea side, a small lighthouse at its end, fishing boats
      // moored along its harbour side)
      if (wb) {
        const pw = at ? at.w : ferry ? 14 : shrimp || brk ? 8 : 6.5, cu = at ? at.u : U.clamp((be.u0 + be.u1) / 2, lu0 + pw / 2, lu1 - pw / 2), pv0 = at ? at.v : be.v1 - 0.5;
        const pv1 = ferry ? Math.min(pv0 + 90, Math.max(pv0 + 16, wb.start + 12)) : shrimp ? Math.min(pv0 + 80, Math.max(pv0 + 16, wb.start + 30)) : brk ? Math.min(pv0 + 100, Math.max(pv0 + 30, wb.start + 55)) : Math.min(pv0 + 80, Math.max(pv0 + 12, wb.start + 14 + rng() * 12));
        const poly = [world(cu - pw / 2, pv0), world(cu + pw / 2, pv0), world(cu + pw / 2, pv1), world(cu - pw / 2, pv1)];
        const deck = MB.surfaces.deckLevel({ polygon: poly }, { raised: 1.2 });
        if (deck != null) {
          out.pier = { u0: cu - pw / 2, u1: cu + pw / 2, v0: pv0, v1: pv1, polygon: poly, deck, water: deck - 1.2, angle: (Math.atan2(u[1], u[0]) * 180) / Math.PI };
          // the back wall opens onto the pier: a big garage door where the pier meets it, and a
          // second one, or a person door, beside it if the wall is wide enough
          const bw2 = be.u1 - be.u0, dw = Math.min(3.6, bw2 - 2.4);
          if (dw >= 2.4 && !at) {
            const du = U.clamp(cu, be.u0 + 1 + dw / 2, be.u1 - 1 - dw / 2);
            out.backBays.push({ u: du, w: dw });
            const lo = du - dw / 2 - be.u0, hi = be.u1 - (du + dw / 2), sd = hi >= lo ? 1 : -1, room = Math.max(lo, hi);
            if (room >= dw + 1.6) out.backBays.push({ u: du + sd * (dw + 0.9), w: dw });
            else if (room >= 2) out.backBays.push({ u: du + sd * (dw / 2 + 0.4 + 0.55), w: 0.95, man: true });
          }
          const on = (t, pu, pv, along, l, w, h, color) => { prop(t, pu, pv, along, l, w, h, color); out.props[out.props.length - 1].z = deck; };
          if (ferry) {
            // the ferry: double-ended, about 68 x 17 m (GTA scale), in the slip if there is water
            // for all of it; two dolphins a side at the slip's mouth
            const gulf = wty.ferry === 'gulf', FL = gulf ? 42 : 68, FW = gulf ? 13 : 17, fv = pv1 + FL / 2 + 0.5;
            const wetEnd = B.wetAt(...world(cu, pv1 + FL)) && B.wetAt(...world(cu, fv));
            for (const sd of [-1, 1]) for (const dv of [1.5, 12]) {
              prop('dolphin', cu + sd * (FW / 2 + 1.6), pv1 + dv, false, 2.4, 2.4, 5.2, '#5b4b3a');
              Object.assign(out.props[out.props.length - 1], { z: deck - 3.2 });
            }
            if (wetEnd) {
              prop('ferry', cu, fv, true, FL, FW, gulf ? 9 : 13, '#f2f1ec');
              Object.assign(out.props[out.props.length - 1], { z: deck - 1.2, stand: 'float', style: gulf ? 'gulf' : 'pnw' });
            }
            for (let pv = pv0 + 4; pv < pv1 - 2; pv += 8) for (const sd of [-1, 1]) on('bollard', cu + sd * (pw / 2 - 0.4), pv, false, 0.3, 0.3, 0.9, '#d8c94a'); // (painted posts along the car lanes)
          }
          if (shrimp) {
            // a shrimp dock (type.shrimp): trawlers about 20 m long (GTA scale for 20-25 m) tied up
            // along both sides where the dock stands in water, bows out; ice chests and net bins on
            // the deck; heavier bollards
            const TL = 20, TW = 6;
            for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) {
              const bv = pv1 - TL / 2 - 1 - k * (TL + 2.5);
              if (bv - TL / 2 < wb.start + 1) break;
              if (!B.wetAt(...world(cu + sd * (pw / 2 + TW / 2 + 0.6), bv)) || !B.wetAt(...world(cu + sd * (pw / 2 + TW / 2 + 0.6), bv - TL / 2))) continue;
              prop('boat', cu + sd * (pw / 2 + TW / 2 + 0.6), bv, true, TL, TW, 2.1, any(['#f2efe6', '#f2efe6', '#f2efe6', '#e8e2c8', '#cfe0e8']));
              Object.assign(out.props[out.props.length - 1], { z: deck - 1.2, stand: 'float', style: 'trawler', bow: 1, side: sd });
            }
            for (let pv = pv0 + 3; pv < pv1 - 1; pv += 7) for (const sd of [-1, 1]) on('bollard', cu + sd * (pw / 2 - 0.4), pv, false, 0.35, 0.35, 0.6, '#2a2c30');
            on('icebox', cu - pw / 2 + 1.4, pv0 + 5, false, 1.8, 1.0, 1.1, '#eef2f4');
            on('icebox', cu + pw / 2 - 1.4, pv0 + 9, false, 1.8, 1.0, 1.1, '#e8eef0');
            on('traps', cu + pw / 2 - 1.0, Math.min(pv1 - 4, pv0 + 16), true, 3, 1.2, 0.9, '#2f5a4a'); // (net bins)
          }
          if (brk) {
            out.pier.breakwater = true;
            const sea = rng() < 0.5 ? 1 : -1, water = deck - 1.2;
            // the tetrapods: three staggered rows along the sea side where it stands in water, close enough
            // that their legs interlock and no gap shows (rural Japan phase 8), and round the end
            for (let pv = Math.max(pv0 + 2, wb.start + 1); pv < pv1 + 2.5; pv += 1.75) for (const [row, dv] of [[0, 0], [1, 0.88], [2, 0.3]]) {
              const tu = cu + sea * (pw / 2 + 1.2 + row * 1.6), tv = pv + dv;
              if (!B.wetAt(...world(tu, tv))) continue;
              prop('tetrapod', tu, tv, false, 2.2, 2.2, 1.9, '#b8b4aa');
              Object.assign(out.props[out.props.length - 1], { z: water - 0.9 - row * 0.35, turn: (pv * 1.7 + row * 2.1) % 6.28 });
            }
            for (let k = -1; k <= 1; k++) {
              const tu = cu + k * 2.6, tv = pv1 + 1.6;
              if (B.wetAt(...world(tu, tv))) { prop('tetrapod', tu, tv, false, 2.2, 2.2, 1.9, '#b8b4aa'); Object.assign(out.props[out.props.length - 1], { z: water - 1, turn: k + 2 }); }
            }
            on('lighthouse', cu, pv1 - 2.2, false, 2.4, 2.4, 9, rng() < 0.5 ? '#c8322a' : '#f2f0ec');
            for (let pv = pv0 + 3; pv < pv1 - 5; pv += 7) on('bollard', cu - sea * (pw / 2 - 0.4), pv, false, 0.35, 0.35, 0.6, '#2a2c30');
            on('fishcrates', cu - sea * 1.4, pv0 + 5, true, 2.4, 1.2, 0.9, '#2f6db3');
            on('fishcrates', cu - sea * 1.4, pv0 + 9, true, 2.4, 1.2, 0.6, '#3a7ac0');
            on('icebox', cu + sea * 1.6, pv0 + 6, false, 1.6, 0.8, 1.0, '#eef2f4');
            // fishing boats moored along the harbour side, bows out, where it stands in water
            for (let k = 0; k < 3; k++) {
              const bl = 9 + rng() * 4, bw = bl * 0.24 + 0.5, bu = cu - sea * (pw / 2 + bw / 2 + 0.5), bv = pv1 - 8 - bl / 2 - k * (bl + 3);
              if (bv - bl / 2 < wb.start + 2) break;
              if (!B.wetAt(...world(bu, bv - bl / 2)) || !B.wetAt(...world(bu, bv + bl / 2))) continue;
              prop('boat', bu, bv, true, bl, bw, bl * 0.1 + 0.35, '#f4f4f0');
              Object.assign(out.props[out.props.length - 1], { z: water, stand: 'float', style: 'jp-fishing', squid: rng() < 0.3, bow: 1, side: -sea });
            }
          }
          if (!ferry && !shrimp && !brk) for (let pv = pv0 + 3; pv < pv1 - 1; pv += 6) for (const sd of [-1, 1]) on('bollard', cu + sd * (pw / 2 - 0.35), pv, false, 0.2, 0.2, 0.45, '#2a2c30');
          if (!ferry && !shrimp && !brk) {
          on('traps', cu - pw / 2 + 0.7, Math.min(pv1 - 3, pv0 + 6 + rng() * 8), true, 4, 0.6, 0.42 * (2 + Math.floor(rng() * 2)), '#3f7a4a');
          on('icebox', cu + pw / 2 - 1.1, pv1 - 2.5, false, 1.6, 0.8, 1.0, '#eef2f4');
          // a lobster boat tied up alongside, where the pier stands in the water
          const side = rng() < 0.5 ? 1 : -1, bl = 10 + rng() * 2, bv = Math.max(wb.start + bl / 2 + 2, pv1 - bl / 2 - 1.5);
          if (bv + bl / 2 <= pv1 + 2) {
            prop('boat', cu + side * (pw / 2 + 2.1), bv, true, bl, 3.6, 1.5, any(['#f2efe6', '#f2efe6', '#2f6db3', '#2f8a4a', '#c8302a', '#e3a91c']));
            Object.assign(out.props[out.props.length - 1], { z: deck - 1.2, stand: 'float', style: 'power', bow: 1 });
          }
          }
        }
      }
    }
  }
  // The fence: every side of the lot but the gateway. A side shared with another works yard
  // is fenced once, by the lot with the lower id.
  // (a warehouse or a trucking place with its lot laid out: js/industry-plan.js, js/industry-3d.js)
  // (where on a quay a pier goes out: the middle of its longest stretch between hoists)
  const quayGap = (q) => { const l = [q.rect[0]].concat((q.fit || []).map((r) => (r[0] + r[2]) / 2).sort((x, y) => x - y), q.rect[2]); let best = [l[0], l[1]]; for (let i = 1; i + 1 < l.length; i++) if (l[i + 1] - l[i] > best[1] - best[0] + 0.01) best = [l[i], l[i + 1]]; return (best[0] + best[1]) / 2; };
  function planned(b, lot, world, local, len) {
    const out = { world, local, kind: 'industry', props: [], office: 'lo', apron: 0, seg: null, s: 0, side: 1 }, geo = frontage(lot, world, len, out);
    MB.industry3d.fill(out, b, U.mulberry32(B.hash('yard|' + b.id + '|' + (b.seed | 0))), lot);
    // (a dock's or a ferry landing's quay, and a fish market's or a plant's with a place at the water: the pier, the slip and what lies at them, out from its edge)
    const F0 = out.industry, T0 = B.type(b.buildingType) || {}, wetSide = F0 && F0.family === 'factory' && (/^(dock|ferry)$/.test(F0.kind) || T0.waterfront), q = wetSide && (F0.lot.find((a) => a.kind === 'quay' && a.water !== false) || (/^(dock|ferry)$/.test(F0.kind) ? null : F0.lot.find((a) => a.kind === 'back yard'))), slip = q && F0.kind === 'ferry', rp = slip && q.fit && q.fit[0];
    if (q) { const w = slip ? Math.min(14, q.rect[2] - q.rect[0] - 1) : T0.shrimp || T0.breakwater ? 8 : 6.5, fit = (x) => U.clamp(x, q.rect[0] + w / 2 + 0.3, q.rect[2] - w / 2 - 0.3), be = { u0: q.rect[0], u1: q.rect[2], v0: q.rect[1], v1: q.rect[3] }; pierOf(b, lot, out, be, 0, len, MB.buildings.rng(b.seed | 0, 'pier'), { u: fit(rp ? (rp[0] + rp[2]) / 2 : quayGap(q)), v: q.rect[3] - 0.3, w }); }
    if (geo && out.gate) { const p = world((out.gate.u0 + out.gate.u1) / 2, 0), st = R.stationAt(geo, p[0], p[1]); out.s = st.s; out.side = st.side; } else out.seg = null;
    return out;
  }
  function fenced(b, lot, out, len) {
    const { world, local } = out, geo = out.geo; delete out.geo;
    const ring = MB.poly.area(lot.polygon) < 0 ? lot.polygon.slice().reverse() : lot.polygon, n = ring.length;
    const mid0 = world(len / 2, 0);
    let fi = -1, fd = 1.5;
    for (let i = 0; i < n; i++) {
      const p = ring[i], q = ring[(i + 1) % n], l2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1;
      const t = U.clamp(((mid0[0] - p[0]) * (q[0] - p[0]) + (mid0[1] - p[1]) * (q[1] - p[1])) / l2, 0, 1);
      const d = Math.hypot(p[0] + (q[0] - p[0]) * t - mid0[0], p[1] + (q[1] - p[1]) * t - mid0[1]);
      if (d < fd) {
        fd = d;
        fi = i;
      }
    }
    const rb = G.bbox(ring, 3), near = D.list('lots').filter((o) => o.id !== lot.id && o.id < lot.id && o.polygon && G.boxOverlap(G.boxOf(o.polygon), rb));
    const shared = (p, q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l; // outward for an anticlockwise ring
      const px = mx + nx * 1.5, py = my + ny * 1.5;
      for (const o of near) {
        if (!G.pointInPoly(o.polygon, px, py)) continue;
        return F.isYard(B.onLot(o.id));
      }
      return false;
    };
    let run = [];
    const flush = () => {
      if (run.length > 1) out.fences.push(run);
      run = [];
    };
    for (let k = 0; k < n; k++) {
      const i = fi < 0 ? k : (fi + k) % n, p = ring[i], q = ring[(i + 1) % n];
      if (i === fi && out.farm) {
        // a farm: open to the road (its drives come in where they like), stone walls round the rest
        flush();
        run = [q.slice()];
        continue;
      }
      if (i === fi) {
        // the street side: fenced either side of the gateway
        const lp = local(p), lq = local(q), du = lq[0] - lp[0] || 1;
        const tg0 = U.clamp((out.gate.u0 - lp[0]) / du, 0, 1), tg1 = U.clamp((out.gate.u1 - lp[0]) / du, 0, 1);
        const ta = Math.min(tg0, tg1), tb = Math.max(tg0, tg1), at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        if (ta > 0.02) out.fences.push([p.slice(), at(ta)]);
        run = tb < 0.98 ? [at(tb), q.slice()] : [q.slice()];
        continue;
      }
      if (shared(p, q)) {
        flush();
        run = [q.slice()];
        continue;
      }
      if (!run.length) run.push(p.slice());
      run.push(q.slice());
    }
    flush();
    // a fish pier's yard: no fence across the pier, nor out past the shoreline
    if (out.pier) {
      const wb = B.waterBehind(lot), pr = out.pier;
      const keep = (pt) => { const q = local(pt); return !(wb && q[1] > wb.start - 1) && !(q[0] > pr.u0 - 0.4 && q[0] < pr.u1 + 0.4 && q[1] > pr.v0 - 1); };
      const cut = [];
      for (const line of out.fences) {
        let cur = [];
        for (let i = 0; i < line.length - 1; i++) {
          const p0 = line[i], p1 = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 1));
          for (let j = i ? 1 : 0; j <= n; j++) {
            const pt = [p0[0] + ((p1[0] - p0[0]) * j) / n, p0[1] + ((p1[1] - p0[1]) * j) / n];
            if (keep(pt)) cur.push(pt);
            else { if (cur.length > 1) cut.push(cur); cur = []; }
          }
        }
        if (cur.length > 1) cut.push(cur);
      }
      // (back to corners only: the fence draws a post at every point)
      const corners = (l) => l.filter((pt, i) => {
        if (i === 0 || i === l.length - 1) return true;
        const a2 = l[i - 1], c2 = l[i + 1];
        return Math.abs((pt[0] - a2[0]) * (c2[1] - pt[1]) - (pt[1] - a2[1]) * (c2[0] - pt[0])) > 0.02;
      });
      out.fences = cut.map(corners);
    }
    if (geo) {
      const p = world((out.gate.u0 + out.gate.u1) / 2, 0), st = R.stationAt(geo, p[0], p[1]);
      out.s = st.s;
      out.side = st.side;
    }
    return out;
  }
  // A farm (B.FARMS): a farm stand or barn near the road behind a gravel lot with a few cars, a
  // sign by the gateway, a split-rail fence round it all and the crop filling the rest of the lot:
  //   out.fields: [{u0, u1, v0, v1, k}] ground strips (k: FIELD), drawn under everything else; a
  //     curved terrace adds z and lo / hi, its two edges (u0..v1 then its bounding box)
  //   out.crops: [{u, v, species, scale}] trees and bushes in rows (treegen.js draws them as trees)
  //   props: pumpkins, bins of apples, straw and round bales, a hay wagon, greenhouses, potted shrubs
  const FIELD = { sand: '#bfab84', yard: '#877558', worn: '#8d8068', rut: '#7f7360', court: '#8b8373', paddywater: '#5f7a78', ricegreen: '#6f9440', ricegold: '#b8a250', ricestubble: '#9a8a5a', dirt: '#7a6248', vine: '#5d7a3a', mulch: '#5a4632', hay: '#99955a', stubble: '#85804a', grass: '#6f8f4a', gravel: '#a39d8e', track: '#8a7558', straw: '#c2b27a' };
  F.FIELD = FIELD;
  // What a farm grows in its fields, by kind: the field nearest the stand, then the rest by weight.
  // (A pick-your-own orchard often has its pumpkin patch by the stand; a pumpkin farm grows corn
  // too; a berry farm strawberries and a few apple trees; a hay farm some silage corn.)
  const CROPS = {
    orchard: { front: [['pumpkins', 3], ['apples', 2]], rest: [['apples', 6], ['hay', 1], ['corn', 0.6]] },
    pumpkins: { front: [['pumpkins', 1]], rest: [['pumpkins', 2], ['corn', 2], ['hay', 1.5]] },
    treefarm: { front: [['firs', 1]], rest: [['firs', 6], ['cleared', 1]] },
    berries: { front: [['blueberries', 1]], rest: [['blueberries', 3], ['strawberries', 2], ['apples', 1]] },
    nursery: { front: [['greenhouses', 1]], second: 'shrubs', rest: [['saplings', 3], ['shrubs', 1], ['greenhouses', 0.5]] },
    haybarn: { front: [['hay', 1]], rest: [['hay', 4], ['corn', 1.5]] },
    // a Western ranch: hay meadows and sagebrush pasture
    ranch: { front: [['pasture', 1]], rest: [['hay', 3], ['pasture', 3]] },
    duderanch: { front: [['pasture', 1]], rest: [['pasture', 4], ['hay', 1]] },
    // an Okinawa village's cane farm (OKINAWA_PACKS_PLAN.md phase 4): sugarcane to the edge
    canefield: { front: [['cane', 1]], rest: [['cane', 1]] },
    // a Japanese rice farm (rural Japan): paddies to the edge, a vegetable plot by the house
    paddy: { front: [['rice', 1]], rest: [['rice', 8], ['pumpkins', 0.5]] },
  };
  const TERRACE_SLOPE = 0.04; // (a rice block this steep or more is terraced: farmyard)
  function farmyard(out, b, lot, be, le, lu0, lu1, laneLo, rng, any, prop) {
    const kind = out.kind, world = out.world;
    // (a rural Japan pack's farms: paddies, or persimmons in the orchard; kei trucks, no hay wagons)
    const jpFarm = kind === 'paddy' || /^rj-/.test((b.resolved && b.resolved.biome) || '');
    out.jp = jpFarm;
    // the farmhouse and barn (buildings.js farmstead) stand to one side: the gateway and the farm
    // lane go on the other
    // (a farm laid out as areas, js/farm-plan.js: only its fields are filled here)
    const pl = (b.resolved && b.resolved.farm) || null, holes = pl ? MB.farmPlan.holes(pl) : [];
    const fs = (!pl && b.resolved && b.resolved.farmstead) || null;
    if (fs) laneLo = fs.side > 0;
    const pickW = (l) => {
      let t = rng() * l.reduce((a, x) => a + x[1], 0);
      for (const x of l) if ((t -= x[1]) <= 0) return x[0];
      return l[l.length - 1][0];
    };
    // the gravel lot: in front of the stand and a way to each side, the gateway at one end of it
    const cu0 = Math.max(lu0, be.u0 - 12), cu1 = Math.min(lu1, be.u1 + 12);
    if (!pl) {
    out.court = { u0: cu0, u1: cu1, v0: 0, v1: be.v0 };
    out.gravel = true;
    const gw = Math.min(7, (cu1 - cu0) * 0.4);
    out.gate = laneLo ? { u0: cu0 + 0.5, u1: cu0 + 0.5 + gw } : { u0: cu1 - 0.5 - gw, u1: cu1 - 0.5 };
    // cars nosed in along the front of the stand, clear of the gateway
    const depth = be.v0;
    if (depth >= 8) for (let s0 = cu0 + 0.8; s0 + 2.7 <= cu1 - 0.8; s0 += 2.8) {
      const c = s0 + 1.35;
      if (c > out.gate.u0 - 1.6 && c < out.gate.u1 + 1.6) continue;
      if (jpFarm) { if (rng() < 0.1) prop('pickup', c, depth - 2.6, true, 3.4, 1.48, 1.75, '#ecebe6'); continue; } // (a Japanese farm sells nothing at the gate: a kei truck at most)
      if (rng() < 0.55) prop(rng() < 0.3 ? 'pickup' : 'car', c, depth - 3.2 - rng() * 0.6, true, rng() < 0.3 ? 5.6 : 4.6, 1.9, 1.55, any(['#d8d8d4', '#2a2c30', '#8e9296', '#6b1f1f', '#2f4566', '#b8b2a4', '#3f4a3e']));
    }
    // the farm's sign by the gateway: a board on two posts, facing the road
    const su = laneLo ? out.gate.u1 + 1.6 : out.gate.u0 - 1.6;
    prop('farmsign', su, 1.2, false, 2.2, 0.15, 2.2, any(['#7a2a22', '#2f4a3a', '#ece8dc']));
    }
    // where things may go: inside the lot, 2 m in from its edges, behind the front of the gravel
    // lot, and clear of the building
    const inset = MB.poly.offset([{ polygon: lot.polygon }], -2.2);
    const inLot = (pu, pv) => {
      const p = world(pu, pv);
      return inset.some((sh) => MB.poly.inShape(sh, p[0], p[1]));
    };
    const clearOfBuilding = (pu, pv, m) => (pu < be.u0 - m || pu > be.u1 + m || pv < be.v0 - m || pv > be.v1 + m) && !(fs && pu > fs.u0 - 8 && pu < fs.u1 + 8 && pv < fs.v1 + 8);
    const vStart = pl ? 1 : be.v0 + 1.5, vEnd = le.v1 - 2.2, uA = lu0 + 1.7, uB = lu1 - 1.7;
    const ok = (pu, pv, m) => pl ? pv >= vStart && inLot(pu, pv) && !holes.some((h) => pu > h[0] - 1.2 && pu < h[2] + 1.2 && pv > h[1] - 1.2 && pv < h[3] + 1.2) : pv >= vStart && pv <= vEnd && inLot(pu, pv) && clearOfBuilding(pu, pv, m == null ? 3 : m);
    const crops = (out.crops = []);
    const fields = (out.fields = []);
    const crop = (pu, pv, species, scale) => crops.push({ u: Math.round(pu * 100) / 100, v: Math.round(pv * 100) / 100, species, scale: Math.round(scale * 100) / 100 });
    // a rectangle of ground, cut along its length where it leaves the ground things may go on
    const runs = (u0, u1, v0, v1, m) => {
      const res = [], alongV = v1 - v0 >= u1 - u0, L0 = alongV ? v0 : u0, L1 = alongV ? v1 : u1;
      let start = null;
      for (let t = L0; t <= L1 + 0.01; t += 1) {
        const good = alongV ? ok(u0, t, m) && ok(u1, t, m) : ok(t, v0, m) && ok(t, v1, m);
        if (good && start == null) start = t;
        if ((!good || t + 1 > L1 + 0.01) && start != null) {
          const end = good ? Math.min(t, L1) : t - 1;
          if (end - start >= 2) res.push(alongV ? { u0, u1, v0: start, v1: end } : { u0: start, u1: end, v0, v1 });
          start = null;
        }
      }
      return res;
    };
    // strips down a block at pitch du, w wide, each cut where it leaves the ground
    const strips = (b, du, w, k) => {
      const res = [];
      for (let cu = b.u0 + du / 2; cu <= b.u1 - du / 2 + 0.01; cu += du) for (const r of runs(cu - w / 2, cu + w / 2, b.v0, b.v1, 2)) res.push(Object.assign(r, { k }));
      return res;
    };
    // plants in rows down a block: pitch du across, dv along
    const rows = (b, du, dv, m, each) => {
      let row = 0;
      for (let cu = b.u0 + du / 2; cu <= b.u1 - du / 2 + 0.01; cu += du, row++) {
        let i = 0;
        for (let pv = b.v0 + dv / 2; pv <= b.v1; pv += dv, i++) if (ok(cu, pv, m)) each(cu, pv, row, i);
      }
    };
    // ---- the lanes and fields ----
    // A dirt track from the yard straight back beside the stand, tracks across it every 55-70 m,
    // and the fields between them; a big field is split again with a grassy headland.
    const big = !pl && uB - uA > 60 && vEnd - vStart > 55;
    const iuA = uA + (big ? 3 : 0), iuB = uB - (big ? 3 : 0), ivEnd = vEnd - (big ? 6 : 0);
    const laneU = U.clamp(laneLo ? be.u0 - 5 : be.u1 + 5, iuA + 3, iuB - 3);
    const cross = [];
    if (big) {
      for (const r of runs(laneU - 1.6, laneU + 1.6, be.v0 - 0.5, ivEnd, 1)) fields.push(Object.assign(r, { k: 'track' }));
      for (let cv = vStart + 55 + rng() * 15; cv < ivEnd - 30; cv += 55 + rng() * 15) {
        cross.push(cv);
        for (const r of runs(iuA, iuB, cv - 1.6, cv + 1.6, 1)) fields.push(Object.assign(r, { k: 'track' }));
      }
    }
    const uSegs = [];
    const splitU = (a, b) => {
      if (b - a < 8) return;
      const n = Math.max(1, Math.round((b - a) / 65));
      for (let i = 0; i < n; i++) uSegs.push([a + ((b - a) * i) / n + (i ? 1.5 : 0), a + ((b - a) * (i + 1)) / n - (i < n - 1 ? 1.5 : 0)]);
    };
    if (big) (splitU(iuA, laneU - 2.4), splitU(laneU + 2.4, iuB));
    else splitU(iuA, iuB);
    const vCuts = [vStart, ...cross, ivEnd];
    const blocks = pl ? MB.farmPlan.blocks(pl) : [];
    if (!pl) for (let j = 0; j + 1 < vCuts.length; j++) {
      const v0 = vCuts[j] + (j ? 2.4 : 0), v1 = vCuts[j + 1] - (j + 1 < vCuts.length - 1 ? 2.4 : 0);
      if (v1 - v0 < 8) continue;
      for (const [u0, u1] of uSegs) {
        // (a field mostly outside the lot's ground is no field)
        let n = 0, good = 0;
        for (let a = 0.1; a < 1; a += 0.2) for (let c = 0.1; c < 1; c += 0.2) { n++; if (ok(u0 + (u1 - u0) * a, v0 + (v1 - v0) * c, 2)) good++; }
        if (good / n >= 0.3) blocks.push({ u0, u1, v0, v1 });
      }
    }
    // the field nearest the stand first
    const sc = (be.u0 + be.u1) / 2;
    if (!pl) blocks.sort((p, q) => Math.hypot((p.u0 + p.u1) / 2 - sc, p.v0 - be.v0) - Math.hypot((q.u0 + q.u1) / 2 - sc, q.v0 - be.v0));
    // (a type may name its one crop: type.crop, rural Japan's tea farm)
    const ty = (B.type && B.type(b.buildingType)) || {};
    const plan = ty.crop ? { front: [[ty.crop, 1]], rest: [[ty.crop, 1]] } : jpFarm && kind === 'orchard' ? { front: [['persimmons', 1]], rest: [['persimmons', 1]] } : CROPS[kind] || CROPS.orchard;
    out.blocks = pl ? blocks : blocks.map((b, i) => Object.assign(b, { crop: i === 0 ? pickW(plan.front) : i === 1 && plan.second ? plan.second : pickW(plan.rest) }));
    const PUMPKINS = ['#e07a1f', '#e8862a', '#d96d14', '#e8862a', '#c96512', '#efe6d0'];
    // a rice farm's season, one for the whole farm: just planted in water, green, ripe gold, or cut
    // with the sheaves hung to dry on racks
    const season = kind === 'paddy' ? pickW([['flooded', 2], ['green', 4.5], ['gold', 2], ['cut', 1.5]]) : null;
    out.season = season;
    // (paths and the gravel first: what is planted is laid over them)
    if (pl) MB.farmPlan.fill(pl, { b, out, rng, prop, crop, fields, any, season });
    for (const b of blocks) {
      const c = b.crop;
      if (c === 'rice') {
        // paddies about 16 m by 22 m, each a level sheet of water or crop between grass levees
        // 1.2 m wide (the ground itself shows through between them). On a slope (TERRACE_SLOPE or
        // more across the block, on the painted ground) they are terraced (tanada): narrow strips
        // along the contour, each deep enough for a riser of about a metre, each level at the
        // painted ground's mean over it (field.z; terrain.js levels it, view3d draws its riser)
        const Tn = MB.terrain, hp = (pu, pv) => { const q = world(pu, pv); return Tn.heightAt(q[0], q[1]); };
        let gu = 0, gv = 0;
        if (Tn && Tn.exists && Tn.exists()) {
          gu = (hp(b.u1, b.v0) + hp(b.u1, b.v1) - hp(b.u0, b.v0) - hp(b.u0, b.v1)) / 2 / Math.max(1, b.u1 - b.u0);
          gv = (hp(b.u0, b.v1) + hp(b.u1, b.v1) - hp(b.u0, b.v0) - hp(b.u1, b.v0)) / 2 / Math.max(1, b.v1 - b.v0);
        }
        const terr = Math.hypot(gu, gv) >= TERRACE_SLOPE, acrossU = Math.abs(gu) >= Math.abs(gv), g1 = Math.max(Math.abs(gu), Math.abs(gv));
        const step = U.clamp(1.1 / Math.max(g1, 0.01), 5.5, 16), run = 24;
        // (across a slope never deeper than the step: a riser of about a metre at most)
        const nu = Math.max(1, terr && acrossU ? Math.ceil((b.u1 - b.u0) / step) : Math.round((b.u1 - b.u0) / (terr ? run : 16))), nv = Math.max(1, terr && !acrossU ? Math.ceil((b.v1 - b.v0) / step) : Math.round((b.v1 - b.v0) / (terr ? run : 22)));
        const pu = (b.u1 - b.u0) / nu, pv = (b.v1 - b.v0) / nv;
        if (terr) out.terraced = out.terraced || [];
        if (terr) {
          // the terraces follow the contour exactly: the block's ground sampled on a grid (0.5 m
          // across the slope, 1 m along it), cut at levels dz apart (a riser of about a metre,
          // the terrace 5.5-16 m deep where the slope is the block's mean). Each band between two
          // levels is a terrace, its edges where the ground crosses them column by column, so it
          // curves with the hill, narrows where it steepens and pinches out at the block's edge;
          // a band is cut into paddies about 24 m long by cross levees. field.lo / field.hi are
          // its two edges (matching points down its length; out.terraced the same, with poly)
          const sA = (acrossU ? gu : gv) >= 0 ? 1 : -1, g = Math.hypot(gu, gv);
          const a0 = acrossU ? b.u0 : b.v0, a1 = acrossU ? b.u1 : b.v1, l0 = acrossU ? b.v0 : b.u0, l1 = acrossU ? b.v1 : b.u1;
          const UV = (a, l) => (acrossU ? [a, l] : [l, a]);
          const nA = Math.max(2, Math.ceil((a1 - a0) / 0.5)), nL = Math.max(2, Math.ceil(l1 - l0));
          const colL = (i) => l0 + ((l1 - l0) * i) / nL, colA = (j) => a0 + ((a1 - a0) * j) / nA;
          // (each column's profile as a running maximum, so it only climbs: one crossing per level)
          const grid = [];
          let fmin = Infinity, fmax = -Infinity;
          for (let i = 0; i <= nL; i++) {
            const col = [];
            let m = -Infinity;
            for (let j = 0; j <= nA; j++) col.push((m = Math.max(m, sA * hp(...UV(colA(j), colL(i))))));
            grid.push(col);
            fmin = Math.min(fmin, col[0]);
            fmax = Math.max(fmax, col[nA]);
          }
          const dz = U.clamp(1.1, 5.5 * g, 16 * g), K = Math.max(1, Math.ceil((fmax - fmin) / dz - 0.05));
          const crossCol = (k, i) => {
            const F = fmin + k * dz, col = grid[i];
            if (k <= 0 || col[0] >= F) return a0;
            if (k >= K || col[nA] < F) return a1;
            for (let j = 0; j < nA; j++) if (col[j + 1] >= F) return colA(j) + ((F - col[j]) / Math.max(1e-6, col[j + 1] - col[j])) * (colA(j + 1) - colA(j));
            return a1;
          };
          const cross = [];
          for (let k = 0; k <= K; k++) { const r = []; for (let i = 0; i <= nL; i++) r.push(crossCol(k, i)); cross.push(r); }
          const crossL = (k, l) => { const x = U.clamp(((l - l0) / (l1 - l0)) * nL, 0, nL), i = Math.min(nL - 1, Math.floor(x)), f = x - i; return cross[k][i] + (cross[k][i + 1] - cross[k][i]) * f; };
          let runId = 0;
          for (let k = 0; k < K; k++) {
            // the columns this band is deep enough at (2.5 m of paddy inside its levees) and clear
            const good = [];
            for (let i = 0; i <= nL; i++) {
              const lo = cross[k][i] + 0.6, hi = cross[k + 1][i] - 0.6, l = colL(i);
              good.push(hi - lo >= 2.5 && ok(...UV(lo, l), 2) && ok(...UV(hi, l), 2) && ok(...UV((lo + hi) / 2, l), 2));
            }
            for (let i = 0; i <= nL; ) {
              if (!good[i]) { i++; continue; }
              let e = i;
              while (e + 1 <= nL && good[e + 1]) e++;
              const LA = colL(i), LB = colL(e), span = LB - LA;
              i = e + 1;
              if (span < 6) continue;
              const nP = Math.max(1, Math.round(span / 24));
              for (let q = 0; q < nP; q++) {
                const pA = LA + (span * q) / nP + (q ? 0.6 : 0), pB = LA + (span * (q + 1)) / nP - (q < nP - 1 ? 0.6 : 0);
                const nS = Math.max(1, Math.ceil((pB - pA) / 3)), ls = [];
                for (let t = 0; t <= nS; t++) ls.push(pA + ((pB - pA) * t) / nS);
                const lo = ls.map((l) => UV(crossL(k, l) + 0.6, l)), hi = ls.map((l) => UV(crossL(k + 1, l) - 0.6, l));
                const uv = lo.concat(hi.slice().reverse());
                if (!uv.every(([a, d]) => ok(a, d, 2))) continue;
                let sum = 0, n = 0;
                for (let t = 0; t < ls.length; t++) for (const d of [0.15, 0.5, 0.85]) { sum += hp(lo[t][0] + (hi[t][0] - lo[t][0]) * d, lo[t][1] + (hi[t][1] - lo[t][1]) * d); n++; }
                const fz = Math.round((sum / n) * 100) / 100;
                const us = uv.map((p) => p[0]), vs = uv.map((p) => p[1]);
                const bb = { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
                const st = season === 'cut' && rng() < 0.2 ? 'gold' : season;
                out.terraced.push(Object.assign({ z: fz, band: k, run: runId, lo, hi, poly: uv.map(([a, d]) => world(a, d)) }, bb));
                fields.push(Object.assign({ k: st === 'flooded' ? 'paddywater' : st === 'gold' ? 'ricegold' : st === 'cut' ? 'ricestubble' : 'paddywater', z: fz, lo, hi }, bb));
                const np = out.props.length;
                if (st === 'green' || st === 'gold' || st === 'flooded') {
                  // the rows of rice hills run across the terrace, each from levee to levee
                  const h = st === 'flooded' ? 0.16 : st === 'green' ? 0.55 + rng() * 0.15 : 0.8 + rng() * 0.1;
                  const kk = st === 'gold' ? (rng() < 0.85 ? '#c2a64a' : '#b09444') : st === 'green' ? (rng() < 0.8 ? '#6f9a3c' : '#7fa448') : '#8aa84a';
                  const pitch = st === 'flooded' ? 0.9 : 0.6;
                  for (let l = pA + pitch / 2; l < pB - 0.1; l += pitch) {
                    const rl = crossL(k, l) + 0.75, rh = crossL(k + 1, l) - 0.75;
                    if (rh - rl > 0.5) prop('ricerow', ...UV((rl + rh) / 2, l), !acrossU, rh - rl, st === 'flooded' ? 0.14 : pitch * 0.92, h, kk);
                  }
                } else if (rng() < 0.6 && pB - pA > 8) {
                  // cut: a drying rack down the middle of the terrace, where it is straight enough
                  const L = Math.min(12, pB - pA - 3), lm = (pA + pB) / 2, am = (crossL(k, lm) + crossL(k + 1, lm)) / 2;
                  if ([lm - L / 2, lm + L / 2].every((l) => am > crossL(k, l) + 1.3 && am < crossL(k + 1, l) - 1.3)) prop('hazekake', ...UV(am, lm), acrossU, L, 0.5, 1.7, '#c8b060');
                }
                for (let q2 = np; q2 < out.props.length; q2++) out.props[q2].z = fz; // (on the terrace's level, not the ground under it)
              }
              runId++;
            }
          }
        } else for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          const u0 = b.u0 + i * pu + 0.6, u1 = b.u0 + (i + 1) * pu - 0.6, v0 = b.v0 + j * pv + 0.6, v1 = b.v0 + (j + 1) * pv - 0.6;
          if (![[u0, v0], [u1, v0], [u1, v1], [u0, v1]].every(([a, d]) => ok(a, d, 2))) continue;
          const st = season === 'cut' && rng() < 0.2 ? 'gold' : season;
          let fz = null;
          if (terr) {
            let sum = 0;
            for (const a of [0.1, 0.5, 0.9]) for (const d of [0.1, 0.5, 0.9]) sum += hp(u0 + (u1 - u0) * a, v0 + (v1 - v0) * d);
            fz = Math.round((sum / 9) * 100) / 100;
            out.terraced.push({ u0, u1, v0, v1, z: fz, poly: [world(u0, v0), world(u1, v0), world(u1, v1), world(u0, v1)] });
          }
          const np = out.props.length;
          fields.push(Object.assign({ u0, u1, v0, v1, k: st === 'flooded' ? 'paddywater' : st === 'gold' ? 'ricegold' : st === 'cut' ? 'ricestubble' : 'paddywater' }, fz != null ? { z: fz } : {}));
          if (st === 'green' || st === 'gold' || st === 'flooded') {
            // rows of rice hills 0.6 m apart: ankle high in the water, knee high green, ripe gold
            const h = st === 'flooded' ? 0.16 : st === 'green' ? 0.55 + rng() * 0.15 : 0.8 + rng() * 0.1;
            const k = st === 'gold' ? (rng() < 0.85 ? '#c2a64a' : '#b09444') : st === 'green' ? (rng() < 0.8 ? '#6f9a3c' : '#7fa448') : '#8aa84a';
            const pitch = st === 'flooded' ? 0.9 : 0.6;
            for (let cu = u0 + pitch / 2; cu < u1 - 0.1; cu += pitch) prop('ricerow', cu, (v0 + v1) / 2, true, v1 - v0 - 0.3, st === 'flooded' ? 0.14 : pitch * 0.92, h, k);
          } else {
            // cut: the sheaves hung on a drying rack (hazekake) of poles down the paddy
            if (rng() < 0.6 && v1 - v0 > 8 && u1 - u0 > 4) prop('hazekake', (u0 + u1) / 2 + (rng() - 0.5) * (u1 - u0 - 3), (v0 + v1) / 2, true, Math.min(12, v1 - v0 - 3), 0.5, 1.7, '#c8b060');
          }
          if (fz != null) for (let q = np; q < out.props.length; q++) out.props[q].z = fz; // (on the terrace's level, not the ground under it)
          // a concrete irrigation channel down the levee in the middle of a flat block, beside
          // each paddy of the column before it (terraces are fed down their own risers)
          if (!terr && nu >= 2 && i === Math.floor(nu / 2) - 1) prop('channel', u1 + 0.6, (v0 + v1) / 2, true, v1 - v0 + 1.2, 0.5, 0.09, '#a4a39c');
        }
      } else if (c === 'tea') {
        // a tea field (chabatake): clipped hedge rows 1.4 m wide and knee-to-waist high, 1.8 m
        // apart, on bare ground. On a slope the rows run along the contour (across the steeper of
        // the block's two axes, on the painted ground), each hedge following the ground; a frost
        // fan on a 6.5 m pole in the gap after every twelfth row, one about every 30 m along it
        const Tn = MB.terrain, hp = (pu, pv) => { const q = world(pu, pv); return Tn.heightAt(q[0], q[1]); };
        let gu = 0, gv = 0;
        if (Tn && Tn.exists && Tn.exists()) {
          gu = (hp(b.u1, b.v0) + hp(b.u1, b.v1) - hp(b.u0, b.v0) - hp(b.u0, b.v1)) / 2 / Math.max(1, b.u1 - b.u0);
          gv = (hp(b.u0, b.v1) + hp(b.u1, b.v1) - hp(b.u0, b.v0) - hp(b.u1, b.v0)) / 2 / Math.max(1, b.v1 - b.v0);
        }
        const sloped = Math.hypot(gu, gv) >= 0.02, alongV = sloped ? Math.abs(gu) >= Math.abs(gv) : b.v1 - b.v0 >= b.u1 - b.u0;
        const a0 = alongV ? b.u0 : b.v0, a1 = alongV ? b.u1 : b.v1, l0 = alongV ? b.v0 : b.u0, l1 = alongV ? b.v1 : b.u1, P = 1.8;
        const span = (c0, c1) => (alongV ? runs(c0, c1, l0, l1, 2) : runs(l0, l1, c0, c1, 2));
        let row = 0;
        for (let ca = a0 + P / 2; ca <= a1 - P / 2 + 0.01; ca += P, row++) {
          for (const r of span(ca - P / 2, ca + P / 2)) fields.push(Object.assign(r, { k: 'dirt' }));
          const h = 0.82 + rng() * 0.12, k = rng() < 0.75 ? '#3f6b2f' : '#4a7834';
          for (const r of span(ca - 0.7, ca + 0.7)) {
            const m0 = alongV ? r.v0 : r.u0, m1 = alongV ? r.v1 : r.u1;
            if (m1 - m0 < 3) continue;
            prop('tearow', alongV ? ca : (m0 + m1) / 2, alongV ? (m0 + m1) / 2 : ca, alongV, m1 - m0, 1.4, h, k);
          }
          if (row % 12 === 5 && ca + P < a1) {
            const cg = ca + P / 2;
            for (const r of span(cg - 0.2, cg + 0.2)) {
              const m0 = alongV ? r.v0 : r.u0, m1 = alongV ? r.v1 : r.u1;
              for (let m = m0 + 8; m < m1 - 6; m += 30) {
                const pu = alongV ? cg : m, pv = alongV ? m : cg;
                if (ok(pu, pv, 2)) prop('frostfan', pu, pv, alongV, 0.9, 0.9, 6.5, '#9aa0a4');
              }
            }
          }
        }
      } else if (c === 'persimmons') {
        // a Japanese orchard: persimmons 5 m apart on bare ground under the trees, grass between rows
        fields.push(...strips(b, 5, 2, 'dirt'));
        rows(b, 5, 4.5, 3, (pu, pv) => crop(pu + (rng() - 0.5) * 0.3, pv + (rng() - 0.5) * 0.3, 'persimmon', 0.7 + rng() * 0.3));
      } else if (c === 'apples') {
        // apple trees 6 m apart across, 4.5 m along the rows
        fields.push(...strips(b, 6, 2.2, 'grass'));
        rows(b, 6, 4.5, 3.2, (pu, pv) => crop(pu + (rng() - 0.5) * 0.3, pv + (rng() - 0.5) * 0.3, 'apple', 0.8 + rng() * 0.35));
      } else if (c === 'pumpkins') {
        // a ploughed field with vine rows down it, pumpkins lying among the vines
        fields.push(...strips(b, 4, 4, 'dirt'));
        const vines = strips(b, 2, 1.1, 'vine');
        fields.push(...vines);
        for (const vr of vines) for (let pv = vr.v0 + 0.5; pv < vr.v1 - 0.3; pv += 1.1) {
          if (rng() > 0.45) continue;
          const sz = 0.32 + rng() * 0.26;
          prop('pumpkin', (vr.u0 + vr.u1) / 2 + (rng() - 0.5) * 0.9, pv + (rng() - 0.5) * 0.5, false, sz, sz, sz * 0.75, any(PUMPKINS));
        }
      } else if (c === 'corn') {
        // corn in rows 0.9 m apart, head high, on ploughed ground
        fields.push(...strips(b, 4, 4, 'dirt'));
        for (const r of strips(b, 0.9, 0.45, null)) prop('cornrow', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, true, r.v1 - r.v0, 0.45, 2.1 + rng() * 0.3, '#6f8a3a');
      } else if (c === 'maze') {
        // a corn maze: paths cut through the corn, one way in from the edge nearest the road and one out at the back
        fields.push(...strips(b, 4, 4, 'dirt'));
        const S = 5.4, nu = Math.max(2, Math.floor((b.u1 - b.u0) / S)), nv = Math.max(2, Math.floor((b.v1 - b.v0) / S)), su = (b.u1 - b.u0) / nu, sv = (b.v1 - b.v0) / nv, seen = new Set([0]), stack = [[0, 0]], cut = [], hw = 0.95;
        const mu = (i) => b.u0 + (i + 0.5) * su, mv = (j) => b.v0 + (j + 0.5) * sv, open = (i, j, i2, j2) => cut.push([Math.min(mu(i), mu(i2)) - hw, Math.min(mv(j), mv(j2)) - hw, Math.max(mu(i), mu(i2)) + hw, Math.max(mv(j), mv(j2)) + hw]);
        while (stack.length) { const [i, j] = stack[stack.length - 1], l = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([p, q]) => [i + p, j + q]).filter(([p, q]) => p >= 0 && q >= 0 && p < nu && q < nv && !seen.has(q * nu + p)); if (!l.length) { stack.pop(); continue; } const n = any(l); seen.add(n[1] * nu + n[0]); open(i, j, n[0], n[1]); stack.push(n); }
        for (let e = 0; e < Math.round(nu * nv * 0.06); e++) { const i = Math.floor(rng() * (nu - 1)), j = Math.floor(rng() * nv); open(i, j, i + 1, j); } // (a few ways round)
        const gi = Math.floor(rng() * nu), go = Math.floor(rng() * nu); cut.push([mu(gi) - hw, b.v0 - 1, mu(gi) + hw, mv(0)], [mu(go) - hw, mv(nv - 1), mu(go) + hw, b.v1 + 1]);
        for (const q of cut) fields.push({ u0: Math.max(b.u0, q[0]), u1: Math.min(b.u1, q[2]), v0: Math.max(b.v0, q[1]), v1: Math.min(b.v1, q[3]), k: 'straw' });
        for (const r of strips(b, 0.8, 0.45, null)) { let l = [[r.v0, r.v1]]; for (const q of cut) if (r.u1 > q[0] && r.u0 < q[2]) l = l.flatMap(([p, e]) => (q[3] <= p || q[1] >= e ? [[p, e]] : [[p, q[1]], [q[3], e]])).filter(([p, e]) => e - p > 0.7); for (const [p, e] of l) prop('cornrow', (r.u0 + r.u1) / 2, (p + e) / 2, true, e - p, 0.45, 2.3 + rng() * 0.25, '#6f8a3a'); }
      } else if (c === 'sunflowers') {
        // sunflowers in rows a meter apart, every head turned the same way
        fields.push(...strips(b, 4, 4, 'dirt'));
        const an = rng() * 6.28; for (const r of strips(b, 1, 0.5, null)) { const h = 1.45 + rng() * 0.25; prop('cornrow', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, true, r.v1 - r.v0, 0.5, h, '#5a7a34'); prop('plants', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, true, r.v1 - r.v0, 0.4, 0.36, '#e8b01e'); Object.assign(out.props[out.props.length - 1], { shape: 'sunhead', pitch: 0.5, lift: h + 0.02, turn0: an }); }
      } else if (c === 'wheat') {
        // wheat, ripe: close rows run together, a lane for the sprayer's wheels here and there
        fields.push(...strips(b, 4, 4, 'ricegold'));
        let i = 0; for (const r of strips(b, 0.5, 0.46, null)) { if (i++ % 36 === 17) continue; prop('cornrow', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, true, r.v1 - r.v0, 0.46, 0.82 + rng() * 0.08, rng() < 0.7 ? '#c8a850' : '#bb9a44'); }
      } else if (c === 'beans') {
        // soybeans in rows, knee high
        fields.push(...strips(b, 4, 4, 'dirt'));
        for (const r of strips(b, 0.76, 0.5, null)) prop('cornrow', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, true, r.v1 - r.v0, 0.5, 0.62 + rng() * 0.08, rng() < 0.8 ? '#55803a' : '#628a40');
      } else if (c === 'vegetables') {
        // vegetables: a bed or three of each kind side by side
        fields.push(...strips(b, 4, 4, 'dirt'));
        const VEG = [['vegleaf', '#5f8f45', 0.24, 0.3, 0.5], ['vegleaf', '#86a850', 0.17, 0.2, 0.38], ['vegstake', '#4a7a35', 0.32, 1.35, 0.6], ['potgrass', '#5f8a4a', 0.15, 0.45, 0.28], ['vegleaf', '#7a4a5a', 0.22, 0.26, 0.45], ['potround', '#4a7434', 0.3, 0.5, 0.65]];
        let left = 0, k = VEG[0]; for (const r of strips(b, 1.2, 0.6, null)) { if (left-- <= 0) { left = 2 + Math.floor(rng() * 4); k = any(VEG); } prop('plants', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, true, r.v1 - r.v0, k[2] * 2, k[3], k[1]); Object.assign(out.props[out.props.length - 1], { shape: k[0], pitch: k[4] }); }
      } else if (c === 'cane') {
        // sugarcane in rows 1.2 m apart, 2.5-4 m tall, on red earth, a cut strip here and there
        fields.push(...strips(b, 5, 5, 'dirt'));
        for (const r of strips(b, 1.2, 0.6, null)) prop('cornrow', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, true, r.v1 - r.v0, 0.6, 2.6 + rng() * 1.2, rng() < 0.85 ? '#7a9a48' : '#a8a85a');
      } else if (c === 'hay') {
        // a mown hay field in windrows, round bales left about it
        fields.push(...strips(b, 3.5, 3.5, 'hay'));
        fields.push(...strips(b, 7, 1.2, 'stubble'));
        let nb = Math.round(((b.u1 - b.u0) * (b.v1 - b.v0)) / 700 * (0.6 + rng() * 0.8));
        for (let t = 0; t < nb * 8 && nb > 0; t++) {
          const pu = b.u0 + 2 + rng() * (b.u1 - b.u0 - 4), pv = b.v0 + 2 + rng() * (b.v1 - b.v0 - 4);
          if (!ok(pu, pv, 3)) continue;
          prop('bale', pu, pv, rng() < 0.5, 1.2, 1.5, 1.5, '#c9b273');
          nb--;
        }
      } else if (c === 'pasture') {
        // open range grazing: grass gone thin among clumps of sagebrush
        fields.push(...strips(b, 8, 8, 'grass'));
        const n = Math.round(((b.u1 - b.u0) * (b.v1 - b.v0)) / 45);
        for (let t = 0; t < n; t++) {
          const pu = b.u0 + 1 + rng() * (b.u1 - b.u0 - 2), pv = b.v0 + 1 + rng() * (b.v1 - b.v0 - 2);
          if (ok(pu, pv, 2)) crop(pu, pv, 'sagebrush', 0.7 + rng() * 0.6);
        }
      } else if (c === 'firs' || c === 'cleared') {
        // balsam firs, each field planted in a different year: knee-high to ready to cut, a stump
        // here and there; a cleared field replanted with seedlings
        fields.push(...strips(b, 2.8 * 4, 2.8 * 4 - 0.6, 'grass'));
        if (pl && c === 'cleared') { for (const r of strips(b, 2.6, 0.4, null)) { prop('plants', (r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2, true, r.v1 - r.v0, 0.4, 0.48 + rng() * 0.12, '#3f6b45'); Object.assign(out.props[out.props.length - 1], { shape: 'potcone', pitch: 2.2 }); } continue; } // (seedlings, too small for a tree)
        const age = c === 'cleared' ? 0.22 + rng() * 0.1 : pl ? 0.7 + rng() * 0.6 : 0.4 + rng() * 0.9;
        rows(b, 2.8, 2.6, 2.4, (pu, pv) => {
          if (rng() < (c === 'cleared' ? 0.3 : 0.12)) return;
          crop(pu + (rng() - 0.5) * 0.25, pv + (rng() - 0.5) * 0.25, 'balsam-fir', age * (0.85 + rng() * 0.3));
        });
      } else if (c === 'blueberries') {
        // blueberry bushes 1.3 m apart in rows 3 m apart, on strips of mulch
        fields.push(...strips(b, 3, 1.4, 'mulch'));
        rows(b, 3, 1.3, 2.4, (pu, pv) => crop(pu + (rng() - 0.5) * 0.15, pv, 'blueberry', 0.85 + rng() * 0.35));
      } else if (c === 'strawberries') {
        // low strawberry rows on straw
        fields.push(...strips(b, 1.6, 1.2, 'straw'));
        fields.push(...strips(b, 1.6, 0.55, 'vine'));
      } else if (c === 'greenhouses') {
        // hoop greenhouses side by side on gravel
        fields.push(...strips(b, 4, 4, 'gravel'));
        const hw = 6.5, hl = Math.min(30, b.v1 - b.v0 - 3), hv = (b.v0 + b.v1) / 2;
        if (hl >= 10) for (let cu = b.u0 + hw / 2 + 1; cu <= b.u1 - hw / 2 - 1; cu += hw + 2.5) {
          if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, d]) => ok(cu + (a * hw) / 2, hv + (d * hl) / 2, 2))) continue;
          prop('hoophouse', cu, hv, true, hl, hw, 3.3, '#eef2ee');
        }
      } else if (c === 'shrubs') {
        // rows of potted shrubs on gravel
        fields.push(...strips(b, 4, 4, 'gravel'));
        rows(b, 2.4, 4.4, 2.4, (pu, pv) => prop('pots', pu, pv, true, 4, 1.2, 0.85, any(['#3f6b35', '#4a7a3a', '#5f8f45', '#8fa34a', '#c8526c', '#8f9fd8'])));
      } else if (c === 'saplings') {
        // young trees in rows, balled and ready to sell
        const sp = any(['maple', 'birch', 'oak', 'maple', 'boxwood', 'rhododendron']);
        rows(b, 2.6, 2.6, 2.4, (pu, pv) => crop(pu, pv, sp, 0.3 + rng() * 0.25));
      }
    }
    if (pl) return; // (the rest of it, area by area: js/farm-plan.js)
    // a line of trees along the back and the far side, as along any old New England field edge
    // (out West the valley floor is bare: a few cottonwoods and willows along the back, where a
    // creek would run)
    const west = B.RANCHES.includes(kind);
    if (big && west) {
      for (let pu = uA + 2 + rng() * 10; pu < uB - 2; pu += 9 + rng() * 14) {
        const pv = vEnd - 1.2 - rng() * 2.5;
        if (ok(pu, pv, 2) && rng() < 0.6) crop(pu, pv, any(['narrowleaf-cottonwood', 'willow', 'willow', 'quaking-aspen']), 0.9 + rng() * 0.4);
      }
    } else if (big && !jpFarm) {
      for (let pu = uA + 2 + rng() * 4; pu < uB - 2; pu += 6 + rng() * 5) {
        const pv = vEnd - 1.2 - rng() * 1.5;
        if (ok(pu, pv, 2)) crop(pu, pv, any(['maple', 'oak', 'maple', 'birch', 'oak']), 0.9 + rng() * 0.4);
      }
      const farU = laneLo ? uB - 1.2 : uA + 1.2;
      for (let pv = vStart + 20 + rng() * 10; pv < vEnd - 8; pv += 9 + rng() * 9) if (ok(farU, pv, 2) && rng() < 0.7) crop(farU + (rng() - 0.5), pv, any(['maple', 'oak', 'birch']), 0.85 + rng() * 0.4);
    }
    // ---- the farmstead ----
    if (fs) {
      // a gravel drive in from the road beside the house, and the barnyard between house and barn
      const hs = fs.house, bn = fs.barn;
      const du = fs.side > 0 ? hs.u0 - 3.5 : hs.u1 + 3.5, yv1 = bn ? bn.v0 + 4 : hs.v1 + 10;
      fields.push({ u0: du - 1.7, u1: du + 1.7, v0: 0.3, v1: yv1, k: 'gravel' });
      const yu0 = Math.min(fs.u0, du - 1.7) - 3, yu1 = Math.max(fs.u1, du + 1.7) + 3;
      if (yv1 - hs.v1 > 4) fields.push({ u0: yu0, u1: yu1, v0: hs.v1 + 1.5, v1: yv1, k: 'gravel' });
      // a pickup by the house, a hay wagon in the barnyard, big old maples shading the house
      // (a Japanese farm: a white kei truck, persimmons by the house, no hay wagon)
      if (jpFarm) prop('pickup', du, hs.v0 + 2 + rng() * 3, true, 3.4, 1.48, 1.75, any(['#ecebe6', '#ecebe6', '#d8d8d4', '#9aa0a4']));
      else prop('pickup', du, hs.v0 + 2 + rng() * 3, true, 5.6, 1.9, 1.85, any(['#6b1f1f', '#2f4566', '#d8d8d4', '#3f4a3e', '#8e9296']));
      if (bn && !jpFarm) prop('wagon', (yu0 + yu1) / 2 + (rng() - 0.5) * 4, (hs.v1 + bn.v0) / 2, false, 5.2, 2.2, 1.2, '#7a5a3a');
      for (const [pu, pv] of [[fs.side > 0 ? hs.u1 + 4 : hs.u0 - 4, hs.v0 - 2], [(hs.u0 + hs.u1) / 2 + (rng() - 0.5) * 4, hs.v0 - 5]]) {
        if (inLot(pu, pv) && pv > 1.5 && rng() < 0.85) crop(pu, pv, any(jpFarm ? ['persimmon', 'persimmon', 'japanese-red-pine', 'konara-oak'] : west ? ['narrowleaf-cottonwood', 'quaking-aspen', 'blue-spruce'] : ['maple', 'maple', 'oak', 'elm']), jpFarm ? 0.9 + rng() * 0.25 : 1.15 + rng() * 0.35);
      }
      if (kind === 'haybarn' || kind === 'treefarm' || kind === 'canefield' || jpFarm) {
        // (the barn is the building by the road: bales stacked beside it)
      } else if (bn) for (let i = 0; i < 3; i++) {
        const pu = fs.side > 0 ? bn.u1 + 2 : bn.u0 - 2, pv = bn.v0 + 3 + i * 1.7;
        if (inLot(pu, pv)) prop('bale', pu, pv, true, 1.2, 1.5, 1.5, '#c9b273');
      }
    }
    // ---- by the stand ----
    const byStand = (t, n, len, w, h, color, gap) => {
      for (let i = 0; i < n; i++) {
        const sd = i % 2 ? 1 : -1, k = Math.floor(i / 2), pu = sc + sd * (1.8 + k * (len + (gap || 0.4)) + len / 2);
        if (pu - len / 2 < be.u0 - 3 || pu + len / 2 > be.u1 + 3) continue;
        prop(t, pu, be.v0 - 0.4 - w / 2, false, len, w, h, color);
      }
    };
    const has = (c) => blocks.some((b) => b.crop === c);
    if (has('apples')) byStand('bin', 2 + Math.floor(rng() * 4), 1.2, 1.2, 0.75, '#b8302a');
    if (has('pumpkins')) {
      byStand('strawbale', 2 + Math.floor(rng() * 3), 1.0, 0.5, 0.42, '#d6bd73');
      for (let i = 0; i < 12; i++) {
        const sz = 0.3 + rng() * 0.25;
        prop('pumpkin', sc + (rng() - 0.5) * (be.u1 - be.u0 + 4), be.v0 - 1.6 - rng() * 2.2, false, sz, sz, sz * 0.75, any(PUMPKINS));
      }
    }
    if (kind === 'berries') byStand('bin', 1 + Math.floor(rng() * 2), 1.0, 0.8, 0.6, '#3a4a8a');
    // a hay wagon (rides out to the fields) or a row of bales by a barn
    const wu = laneLo ? be.u1 + 5 : be.u0 - 5;
    if (kind !== 'nursery' && !jpFarm && ok(wu, be.v0 + 3, 1)) prop('wagon', wu, be.v0 + 3, true, 5.2, 2.2, 1.2, '#7a5a3a');
    if (kind === 'haybarn') {
      const ru = laneLo ? be.u1 + 2.2 : be.u0 - 2.2;
      for (let i = 0; i < 4; i++) if (ok(ru, be.v1 + 1.5 + i * 1.7, 0.5)) prop('bale', ru, be.v1 + 1.5 + i * 1.7, true, 1.2, 1.5, 1.5, rng() < 0.3 ? '#e8e6de' : '#c9b273');
    }
    // the windpump, hens, firewood, hives and the rest (js/farm-things.js: rolled apart, so none of the above moves)
    MB.farmThings.yard({ b, out, be, fs, kind, jp: jpFarm, west, blocks, inLot, world, prop });
  }
  // A boatyard (B.BOATS): a tall boat door in the shed's front with a person door beside it, and the
  // gravel yard filled with boats, packed in columns down the lot's depth round a clear way from the
  // gate to the door. Boats: {t: 'boat', u, v, along: true, len, w (beam), h (hull depth), color,
  // style: 'sail' | 'power' | 'skiff' | 'wrap', stand: 'jack' | 'cradle' | 'trailer' | 'horses',
  // mast (height up from the deck, 0 = unstepped), bow: +1 | -1 (the way it points along v)}.
  // A repair shop: sailboats and cruisers on stands, a few winter-wrapped, a pickup at the door.
  // A builder: a long shed, lumber down its side, a hull in frame out front, skiffs and dories on
  // horses. A storage yard: rows and rows, wrapped or on trailers, a dinghy rack and a mast rack.
  const HULLS = ['#f2f1ec', '#f2f1ec', '#ecebe4', '#1f2f4a', '#2f4a3a', '#7a2a24', '#e9e2c9', '#1d2228', '#3c5f7d', '#f2f1ec'];
  const SKIFFS = ['#f0ede4', '#4a6b7a', '#a03a2a', '#e1c56a', '#5b7a52', '#efe9da'];
  // (a Japanese fishing boat's hull: white fibreglass, a few in pale blue or cream)
  const JP_HULLS = ['#f4f4f0', '#f4f4f0', '#f4f4f0', '#eef2f4', '#e8f0f4', '#f2eee0'];
  function boatyard(out, b, be, le, lu0, lu1, depth, laneLo, rng, any, prop) {
    const kind = out.kind, bw = be.u1 - be.u0;
    // the boat door: wide and tall, off the middle toward the gate; a person door on its other side
    const dw = kind === 'boatyard' ? Math.min(3.6, bw - 2.4) : Math.min(kind === 'boatshop' ? 5.6 : 4.8, bw - 3);
    const du = (be.u0 + be.u1) / 2 + (laneLo ? -1 : 1) * Math.max(0, (bw - dw) / 2 - 2.4) * 0.5;
    if (dw >= 2.4) out.boatDoors.push({ u: du, w: dw, man: du + (laneLo ? 1 : -1) * (dw / 2 + 1.1) });
    const taken = []; // [u0, u1, v0, v1] kept clear of boats
    const free = (u0, u1, v0, v1) => !taken.some((t) => u0 < t[1] && u1 > t[0] && v0 < t[3] && v1 > t[2]);
    // the way in: from the gate to the door, and a working strip along the shed's front
    taken.push([out.gate.u0 - 0.6, out.gate.u1 + 0.6, -1, be.v0]);
    const ap = kind === 'boatyard' ? 4 : 5.5;
    taken.push([Math.min(out.gate.u0, du - dw / 2) - 0.6, Math.max(out.gate.u1, du + dw / 2) + 0.6, be.v0 - ap, be.v0 + 0.5]);
    taken.push([du - dw / 2 - 0.8, du + dw / 2 + 0.8, 0, be.v0 + 0.5]);
    // a pickup or a car or two by the door, a boat trailer empty beside it
    const parkU = laneLo ? Math.max(du + dw / 2 + 2.2, be.u0 + 1.4) : Math.min(du - dw / 2 - 2.2, be.u1 - 1.4);
    // (a rural Japan boatyard: a white kei truck, Japanese fishing boats on their stands, no mast rack)
    const jp = /^rj-/.test((b.resolved && b.resolved.biome) || '');
    if (depth > 12 && rng() < 0.85) {
      const t = jp ? 'pickup' : rng() < 0.6 ? 'pickup' : 'car', l = jp ? 3.4 : t === 'pickup' ? 5.6 : 4.6;
      if (free(parkU - 1.1, parkU + 1.1, be.v0 - 1.2 - l, be.v0 - 1.2)) prop(t, parkU, be.v0 - 1.2 - l / 2, true, l, jp ? 1.48 : 1.9, jp ? 1.75 : t === 'pickup' ? 1.85 : 1.5, jp ? '#ecebe6' : any(VANS));
      taken.push([parkU - 1.4, parkU + 1.4, be.v0 - 1.4 - l, be.v0]);
    }
    // a builder: lumber stacked down a side of the shed, a hull in frame in front of the door
    const sideGap = laneLo ? be.u0 - lu0 : lu1 - be.u1, su = laneLo ? be.u0 - 1.1 : be.u1 + 1.1;
    const otherGap = laneLo ? lu1 - be.u1 : be.u0 - lu0, ou = laneLo ? be.u1 + 1.1 : be.u0 - 1.1;
    if (kind === 'boatbuild') {
      const lg = otherGap >= 2.2 ? ou : sideGap >= 2.2 ? su : null;
      if (lg != null) {
        for (let i = 0, v = be.v0 + 1; v + 5 < be.v1 && i < 4; i++, v += 5.6) prop('lumber', lg, v + 2.5, true, 5 + rng() * 0.6, 1.2, 0.5 + rng() * 0.7, '#b58f5e');
        taken.push([lg - 1, lg + 1, be.v0, be.v1]);
      }
      const fl = Math.min(9, depth - ap - 2.5);
      if (fl >= 5.5) {
        const fu = (lu0 + lu1) / 2 + (laneLo ? 1 : -1) * Math.min(4, (lu1 - lu0) * 0.15), fv = be.v0 - ap - 1 - fl / 2;
        if (free(fu - 1.6, fu + 1.6, fv - fl / 2, fv + fl / 2)) {
          out.props.push({ t: 'frame', u: fu, v: fv, along: true, len: fl, w: fl * 0.3, h: fl * 0.16, color: '#c49a64', bow: rng() < 0.5 ? 1 : -1 });
          taken.push([fu - 2.2, fu + 2.2, fv - fl / 2 - 1, fv + fl / 2 + 1]);
        }
      }
    }
    // a storage yard or repair shop: a rack of dinghies and kayaks, and the masts laid on trestles
    if (kind !== 'boatbuild') {
      const ru = laneLo ? lu1 - 1 : lu0 + 1, rl = Math.min(6, depth - 3);
      if (rl >= 4 && free(ru - 1.1, ru + 1.1, 1, 1 + rl)) {
        prop('dinghy-rack', ru, 1.2 + rl / 2, true, rl, 2, 2.3, '#8a7a66');
        taken.push([ru - 1.4, ru + 1.4, 0.5, 1.5 + rl]);
      }
      if (kind === 'boatyard' && otherGap >= 2 && !jp) {
        const ml = Math.min(14, be.v1 - be.v0 + 2);
        if (ml > 6) {
          prop('mast-rack', ou + (laneLo ? 0.2 : -0.2), (be.v0 + be.v1) / 2, true, ml, 1.4, 0.9, '#c9ccd0');
          taken.push([ou - 1.1, ou + 1.1, (be.v0 + be.v1) / 2 - ml / 2 - 0.5, (be.v0 + be.v1) / 2 + ml / 2 + 0.5]);
        }
      }
    }
    // the boats, packed in columns down the depth: each column as wide as its first boat
    const mix = jp ? [['jp-fishing', 6], ['wrap', 1]] : kind === 'boatyard' ? [['wrap', 4], ['power', 3], ['sail', 3]] : kind === 'boatshop' ? [['sail', 5], ['power', 3.5], ['wrap', 1.5]] : [['sail', 3], ['skiff', 5], ['power', 1]];
    const tot = mix.reduce((t, m) => t + m[1], 0);
    const style = () => {
      let t = rng() * tot;
      for (const m of mix) if ((t -= m[1]) < 0) return m[0];
      return mix[0][0];
    };
    const make = (st, maxW) => {
      const skiff = st === 'skiff', jpf = st === 'jp-fishing';
      let len = skiff ? 4.2 + rng() * 2.6 : jpf ? 5.6 + rng() * 3.4 : kind === 'boatyard' ? 6 + rng() * 6 : 7 + rng() * 6;
      let beam = skiff ? 1.35 + len * 0.1 : jpf ? len * 0.24 + 0.5 : len * 0.29 + 0.5;
      if (maxW && beam > maxW) {
        beam = maxW;
        len = Math.min(len, skiff ? beam * 3.4 : (beam - 0.5) / 0.29);
      }
      const sailish = !jp && (st === 'sail' || (st === 'wrap' && rng() < 0.5));
      const stand = skiff ? 'horses' : st === 'power' && rng() < (kind === 'boatyard' ? 0.55 : 0.25) ? 'trailer' : sailish ? (rng() < 0.6 ? 'cradle' : 'jack') : 'jack';
      const mast = st === 'sail' && kind !== 'boatyard' && rng() < 0.55 ? len * (1.25 + rng() * 0.25) : 0;
      return { t: 'boat', style: st, keel: sailish, len, w: beam, h: skiff ? 0.55 : sailish ? len * 0.09 + 0.45 : len * 0.1 + 0.35, color: st === 'wrap' ? '#f4f6f7' : jpf ? any(JP_HULLS) : skiff ? any(SKIFFS) : any(HULLS), stand: jpf ? 'jack' : stand, mast, squid: jpf && rng() < 0.3, bow: rng() < 0.5 ? 1 : -1, along: true };
    };
    const pack = (u0, u1, v0, v1) => {
      let u = u0;
      while (u < u1 - 1.5) {
        const first = make(style());
        const cw = first.w + (first.stand === 'trailer' ? 1.8 : 1.4);
        if (u + cw > u1) break;
        let v = v0, o = first, guard = 0;
        while (guard++ < 12) {
          const gap = o.stand === 'trailer' ? 2.2 : 1.3;
          if (v + o.len + gap > v1 + 0.6) break;
          const cu = u + cw / 2, cv = v + gap / 2 + o.len / 2;
          if (free(u, u + cw, v, v + o.len + gap)) {
            out.props.push(Object.assign(o, { u: cu + (rng() - 0.5) * 0.3, v: cv }));
            v += o.len + gap;
          } else v += 1.2;
          o = make(style(), cw - 1.4);
        }
        u += cw;
      }
    };
    pack(lu0 + 0.4, lu1 - 0.4, 0.6, be.v0 - 0.4);
    // and beside and behind the shed, where it leaves room
    const bv1 = Math.min(le.v1 - 1, be.v1 + 40);
    out.gravelAreas = [];
    if (be.u0 - lu0 > 3) (pack(lu0 + 0.4, be.u0 - 1.2, be.v0, bv1), out.gravelAreas.push([lu0, be.u0, be.v0 - 0.1, bv1]));
    if (lu1 - be.u1 > 3) (pack(be.u1 + 1.2, lu1 - 0.4, be.v0, bv1), out.gravelAreas.push([be.u1, lu1, be.v0 - 0.1, bv1]));
    if (le.v1 - be.v1 > 6) (pack(be.u0 - 0.5, be.u1 + 0.5, be.v1 + 1, le.v1 - 1), out.gravelAreas.push([be.u0, be.u1, be.v1, le.v1 - 1]));
    out.gravel = true;
  }
  // The yard's paving as outlines for the map: [{kind: 'court' | 'lane' | 'trailer' | 'stall', polygon}]
  F.yardShapes = function (b) {
    const y = F.yard(b);
    if (!y) return [];
    const box = (u0, u1, v0, v1) => [y.world(u0, v0), y.world(u1, v0), y.world(u1, v1), y.world(u0, v1)];
    const out = [];
    for (const f of y.fields || []) out.push({ kind: 'field', color: FIELD[f.k] || '#7a8a4a', polygon: f.lo ? f.lo.concat(f.hi.slice().reverse()).map(([a, d]) => y.world(a, d)) : box(f.u0, f.u1, f.v0, f.v1) });
    if (y.court) out.push({ kind: 'court', polygon: box(y.court.u0, y.court.u1, y.court.v0, y.court.v1) });
    for (const s of (y.paved || []).concat(y.pads || [])) out.push({ kind: 'court', polygon: box(s.u0, s.u1, s.v0, s.v1) });
    if (y.apron > 0.05) for (const q of y.gates || [y.gate]) out.push({ kind: 'court', polygon: box(q.u0, q.u1, -y.apron, 0) });
    if (y.lane) out.push({ kind: 'lane', polygon: box(y.lane.u0, y.lane.u1, y.lane.v0 - 0.2, y.lane.v1) });
    for (const s of y.stalls) out.push({ kind: 'stall', polygon: box(s.u0 + 0.06, s.u1 - 0.06, s.v0, s.v1) });
    if (y.back) out.push({ kind: 'court', polygon: box(y.back.u0, y.back.u1, y.back.v0, y.back.v1) });
    if (y.pier) out.push({ kind: 'pier', polygon: y.pier.polygon });
    for (const t of y.trailers) out.push({ kind: 'trailer', polygon: box(t.u - 1.3, t.u + 1.3, y.wall.v - 0.5 - t.len, y.wall.v - 0.5) });
    for (const o of y.props) {
      if (o.t === 'tank' || o.t === 'saltdome' || o.t === 'farmsilo') {
        const r = o.len / 2, ring = [];
        for (let i = 0; i < 14; i++) ring.push(y.world(o.u + Math.cos((i / 14) * 2 * Math.PI) * r, o.v + Math.sin((i / 14) * 2 * Math.PI) * r));
        out.push({ kind: 'prop', color: o.color, polygon: ring });
        continue;
      }
      const hu = (o.along ? o.w : o.len) / 2, hv = (o.along ? o.len : o.w) / 2;
      out.push({ kind: 'prop', color: o.color, polygon: box(o.u - hu, o.u + hu, o.v - hv, o.v + hv) });
    }
    return out;
  };
  F.yardFences = function () {
    const out = [];
    for (const b of D.list('buildings')) {
      const y = F.yard(b);
      // (a boatyard has a weathered board fence)
      // (a farm a split-rail fence)
      // (a farm: split rail along the road, an old dry stone wall round the fields)
      // (a Western ranch: buck-and-rail all round)
      const farmStyle = (points) => {
        if (B.RANCHES.includes(y.kind)) return 'buck-and-rail';
        const m = points[Math.floor((points.length - 1) / 2)], n = points[Math.floor((points.length - 1) / 2) + 1] || m;
        return y.local([(m[0] + n[0]) / 2, (m[1] + n[1]) / 2])[1] < 2 ? 'split-rail' : 'stone-wall';
      };
      // (a police station's yard: js/station-carve.js)
      const sh = b.resolved && b.resolved.shore; if (sh && sh.fences) sh.fences.forEach((points, i) => out.push({ id: 'station-' + b.id + '-' + i, points, style: sh.navybase ? 'base-fence' : sh.firehouse || sh.airport ? 'chain-link' : 'wrought-iron', height: sh.navybase ? 2.7 : sh.airport ? 2.1 : sh.firehouse ? 1.8 : 2.2, yard: true }));
      if (y && y.pens) y.pens.forEach((q, i) => out.push({ id: 'pen-' + b.id + '-' + i, points: q.points, style: q.style, height: q.height, yard: true })); // (a farm's pens and gardens: js/farm-plan.js)
      if (y && y.jp) continue; // (a Japanese farm stands open to the road)
      if (y) y.fences.forEach((points, i) => {
        const style = y.farm ? farmStyle(points) : y.boat ? 'privacy' : 'chain-link';
        out.push({ id: 'yard-' + b.id + '-' + i, points, style, height: style === 'buck-and-rail' ? 1.15 : style === 'split-rail' ? 1.1 : style === 'stone-wall' ? 0.9 : y.boat ? 1.8 : 2.4, yard: true });
      });
    }
    if (MB.garden) out.push(...MB.garden.fences()); // home gardens' fences (garden.js)
    return out;
  };


  // A funaya (type.boathouse, rural Japan's Fishing Port Towns) on a lot running down to the water:
  // the ground floor open to the water at the back (view3d backDoors, the bay open), a concrete
  // slipway from it down into the water and the family's boat at its foot, bow out.
  // {world, local, props, slip: {u0, u1, v0, v1, water}, bay: {u, w}, backV, shed: {u0, u1, v0, v1}}
  const bhCache = new Map();
  F.boathouse = function (b) {
    const ty = b && B.type(b.buildingType);
    if (!ty || !ty.boathouse || !b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) return null;
    const lot = D.get('lots', b.lot);
    if (!lot || !lot.front || lot.front.length < 2) return null;
    const c = bhCache.get(b.id);
    if (c && c.version === version && c.resolved === b.resolved) return c.value;
    let value = null;
    const wb = B.waterBehind(lot);
    if (wb) {
      const { local, world, ext } = B.frontFrame(lot), be = ext(b.resolved.footprint);
      const sw = Math.min(3.4, be.u1 - be.u0 - 1.4), cu = (be.u0 + be.u1) / 2, sv0 = be.v1, sv1 = Math.max(be.v1 + 2.5, wb.start + 3);
      const deck = sw >= 2.4 && sv1 - sv0 < 30 ? MB.surfaces.deckLevel({ polygon: [world(cu - 2, sv1), world(cu + 2, sv1), world(cu + 2, sv1 + 6), world(cu - 2, sv1 + 6)] }, { raised: 1.2 }) : null;
      if (deck != null) {
        const water = deck - 1.2, rng = U.mulberry32(B.hash('funaya|' + b.id)), props = [];
        const bl = 6.5 + rng() * 2.5, bw = bl * 0.24 + 0.5, bv = sv1 - 0.6 + bl / 2;
        if (B.wetAt(...world(cu, bv - bl / 2 + 0.3)) && B.wetAt(...world(cu, bv + bl / 2))) props.push({ t: 'boat', u: cu, v: bv, along: true, len: bl, w: bw, h: bl * 0.1 + 0.35, color: '#f4f4f0', style: 'jp-fishing', stand: 'float', z: water, bow: 1 });
        // the boat shed built out over the water from the back wall: a lean-to on posts in the
        // sea, over the slipway and the boat, as wide as the house allows (view3d draws it)
        const hw = Math.min(sw / 2 + 0.9, (be.u1 - be.u0) / 2 - 0.2), shed = props.length ? { u0: cu - hw, u1: cu + hw, v0: be.v1, v1: Math.min(sv1 + 11, props[0].v + props[0].len / 2 + 0.6) } : { u0: cu - hw, u1: cu + hw, v0: be.v1, v1: sv1 + 1 };
        value = { world, local, props, slip: { u0: cu - sw / 2, u1: cu + sw / 2, v0: sv0, v1: sv1, water }, bay: { u: cu, w: sw }, backV: be.v1, shed };
      }
    }
    bhCache.set(b.id, { version, resolved: b.resolved, value });
    if (bhCache.size > 20000) bhCache.clear();
    return value;
  };
  // For the 3D view: each fish pier as a wooden dock surface (surfaces.js draws its deck and piles)
  F.pierSurfaces = function () {
    const out = [];
    for (const b of D.list('buildings')) {
      const t = B.type(b.buildingType);
      if (!t || !t.waterfront) continue;
      const y = F.yard(b);
      if (y && y.pier) out.push({ polygon: y.pier.polygon, holes: [], angle: y.pier.angle, _type: y.pier.breakwater ? { pat: 'concrete', color: '#a9a69e', raised: 1.2, wall: true } : { pat: 'plank', color: '#8a6d4b', raised: 1.2 } });
    }
    return out;
  };

  // A New Orleans courtyard house's court (buildings.js r.carriageway): paved in flagstone or old
  // brick, wall to wall behind the house
  F.courtSurfaces = function () {
    const out = [];
    for (const b of D.list('buildings')) {
      const c = b.resolved && b.resolved.carriageway;
      if (!c || !c.court) continue;
      const brick = B.rng(b.seed, 'court-paving')() < 0.4;
      out.push({ polygon: c.court, holes: [], _type: brick ? { pat: 'brick', color: '#94604c' } : { pat: 'flag', color: '#9a958b' } });
    }
    return out;
  };

  // ---- business lots -------------------------------------------------------------------------

  // A shop, restaurant, bank or gas station back from the street (B.PADS) stands on a paved lot:
  // a planted strip along the street broken by one or two entries, a walk along the shop front,
  // rows of stalls (some with cars), a sign by the street in the business's colour (B.brand),
  // lights, a dumpster enclosure; a drive-through runs down the wider side and round the back; a
  // restaurant has a railed patio (prop 'terrace': away = +1 or -1, the way out from the wall along u) with tables on it.
  //   {world, local, kind, brand, paved: [rects], walk, entries: [{u0, u1}], stalls: [{u0, u1, v0, v1}],
  //    lane: {side: 'lo' | 'hi', u, v0, v1, back, w} | null, window: {u, v} | null, signs: [{t, u, v, h}],
  //    lights: [{u, v, h}], props, wall: {v, u0, u1, v1}, apron, seg, s, sU, side}
  // (a design has one only if it asks for it: design.parking, as the premade police stations,
  // fire stations and hospitals do)
  const GOOGIE = /^(lv-|la-|desert-southwest|sd-)/;
  // Las Vegas casinos' pylons (pad signs t 'casino': view3d.js casinoGeo, close-props.js casinoSign):
  // w the span between the legs, h the height range; made-up names, the screen's line
  const CASINO_SIGN = { 'lvs-resort-tower': { w: 5.5, h: [19, 23] }, 'lvs-casino-podium': { w: 5.5, h: [17, 21] }, 'lvv-locals-casino': { w: 4.4, h: [12, 15] } };
  const CASINO_NAMES = ['MOONSTONE', 'DESERT CROWN', 'SUNSPUR', 'VELVET ACE', 'STARCREST', 'LUCKY MESA', 'GILDED SAGE', 'ROYAL JUBILEE', 'SILVER COYOTE', 'CRYSTAL DUNES', 'TOPAZ', 'COPPER BELL'];
  const CHAPEL_NAMES = ['EVERLOVE', 'JUNIPER HEART', 'MOONLIT VOWS', 'ROSEWOOD', 'VOWS & VELVET', 'FOREVER CANYON', 'TRUE BLUE', 'LUCKY IN LOVE'];
  const CASINO_SHOWS = ['LIVE TONITE', 'POKER ROOM', 'BUFFET 24 HRS', 'LOOSE SLOTS', 'KENO & BINGO', 'FREE PARKING', 'BLACKJACK', 'COMEDY NITE'];
  // (or any type with parking: true, as a Las Vegas casino hall: its sea of stalls out front)
  F.isPad = (b) => !!b && (b.resolved && b.resolved.shore ? true : b.designId ? !!(B.design(b.designId) || {}).parking : B.PADS.includes(B.character(B.type(b.buildingType))) || !!(B.type(b.buildingType) || {}).parking || !!(b.resolved && b.resolved.lot && !b.resolved.lot.works)); // (or an office with its lot laid out, js/lot-plan.js)
  // the stand-out colour of a public building's sign
  const LOT_CARS = ['#f4f2ec', '#f4f2ec', '#c8ccd0', '#1e2124', '#b8202a', '#2a5aa8', '#e8c43a', '#3a7a4a', '#8a8f96', '#f0f0ea'];
  const CIVIC_SIGN = { police: '#1f3f6e', hospital: '#1d5fa6', firehouse: '#a8302a', clubhouse: '#2f5a3a', yachtclub: '#22344e' };
  // A golf clubhouse (character 'clubhouse'): golf carts parked side by side along one end wall,
  // nosed in, and a flagpole out front. Laid out from the building itself, not the lot, so it is
  // there whether or not the clubhouse has a parking lot of its own (a course's parking is often
  // painted by hand). A yacht club has the flagpole and no carts. {world(u, v), props}: u along the front, v into the building.
  const ccache = new Map();
  F.club = function (b) {
    if (!b || !b.resolved || b.resolved.shore || !/^(clubhouse|yachtclub)$/.test(B.character(B.type(b.buildingType)))) return null;
    const c = ccache.get(b.id);
    if (c && c.version === base && c.resolved === b.resolved) return c.value;
    const value = held(b, 'club', () => club(b));
    ccache.set(b.id, { version: base, resolved: b.resolved, value });
    return value;
  };
  function club(b) {
    const fp = b.resolved.footprint, fd = b.resolved.frontDir;
    if (!fp || fp.length < 3 || !fd) return null;
    const o0 = MB.poly.centroid(fp), v = [-fd[0], -fd[1]], u = [-v[1], v[0]];
    const local = (p) => [(p[0] - o0[0]) * u[0] + (p[1] - o0[1]) * u[1], (p[0] - o0[0]) * v[0] + (p[1] - o0[1]) * v[1]];
    const world = (pu, pv) => [o0[0] + u[0] * pu + v[0] * pv, o0[1] + u[1] * pu + v[1] * pv];
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of fp) {
      const q = local(p);
      u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]);
    }
    const rng = U.mulberry32(B.hash('club|' + b.id + '|' + (b.seed | 0)));
    const out = { world, local, props: [] };
    const prop = (t, pu, pv, along, l, w, h, color, extra) => out.props.push(Object.assign({ t, u: pu, v: pv, along, len: l, w, h, color }, extra));
    // the carts: along the end wall at the back half, nosed in to it, a club colour or white
    const side = rng() < 0.5 ? 1 : -1, cu = side > 0 ? u1 + 1.5 : u0 - 1.5;
    const cartK = rng() < 0.6 ? '#f2f1ec' : rng() < 0.5 ? '#2f5a3a' : '#c9b98f';
    const n = B.character(B.type(b.buildingType)) === 'yachtclub' ? 0 : U.clamp(Math.floor((v1 - v0 - 2) / 1.55), 2, 10);
    for (let i = 0; i < n; i++) if (rng() > 0.12) prop('golfcart', cu, v1 - 1.2 - i * 1.55, false, 2.4, 1.2, 1.86, cartK, { nose: -side });
    // the flagpole: out in front, toward the other end
    prop('flag', (u0 + u1) / 2 - side * Math.min(10, (u1 - u0) * 0.3), v0 - 7, false, 0.2, 0.2, 9.5, '#2f4566');
    return out;
  }
  const pcache = new Map();
  // forget everything worked out (tests: cached against cold)
  F.forget = () => {
    for (const m of [cache, ycache, ccache, pcache]) m.clear();
    cutsVersion = -1;
  };
  // A paved lot's light poles in the world (view3d buildPads draws the plain pole, close-props.js
  // lotPole the whole one): where each stands, its height, the way its head reaches (toward the
  // building, or both ways for an island's twin heads)
  F.padLights = function (b, y) {
    y = y || F.pad(b);
    if (!y) return [];
    return y.lights.map((L) => {
      const p = y.world(L.u, L.v), s = Math.sign(y.wall.v - L.v) || 1, q = y.world(L.u, L.v + s), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return { x: p[0], y: p[1], nx: (q[0] - p[0]) / l, ny: (q[1] - p[1]) / l, h: L.h || 7.5, twin: !!L.twin };
    });
  };
  F.pad = function (b) {
    if (!F.isPad(b)) return null;
    const c = pcache.get(b.id);
    if (c && c.version === base && c.resolved === b.resolved) return c.value;
    const value = held(b, 'pad', () => {
      const out = b.resolved && b.resolved.shore ? (b.resolved.shore.rest ? MB.restPlan : b.resolved.shore.campus ? MB.campusPlan : MB.shorePlan).pad(b, frontage) : b.resolved && b.resolved.lot ? MB.lotPlan.pad(b, frontage) : pad(b); // (a lot laid out as areas: js/lot-plan.js)
      if (out) shadeRows(b, out);
      if (out) routedSigns(b, out);
      return out;
    });
    pcache.set(b.id, { version: base, resolved: b.resolved, value });
    if (pcache.size > 20000) pcache.clear();
    return value;
  };
  // Jackson's business signs (the town's sign code: no lit plastic, no tall pylons): a lot's monument
  // or pylon becomes a routed wooden board between two log posts under a little gable, on a river-rock
  // planter, the name cut in and painted cream (sign {t: 'routed', u, v, h, w, name, line}); the
  // name made up from the valley's words and the business's own (never a real business)
  const JH_SIGN_RE = /^jh-/;
  const JH_WORDS = ['ELKHORN', 'ANTLER', 'SAGEBRUSH', 'COTTONWOOD', 'BUCKSKIN', 'WAPITI', 'LODGEPOLE', 'HAYSTACK', 'ROUNDUP', 'SADDLEBACK', 'TWO RIVERS', 'HIGH COUNTRY', 'BUCK RAIL', 'SILVER SAGE', 'ASPEN GROVE', 'BIG SKY'];
  const JH_TRADE = { hotel: ['LODGE', 'MOTEL', 'INN', 'CABINS'], fastfood: ['BURGERS', 'DRIVE IN', 'GRILL'], donut: ['BAKERY', 'COFFEE'], gas: ['FUEL', 'GAS & GROCERY'], bank: ['BANK', 'STATE BANK'], pharmacy: ['DRUG', 'PHARMACY'], convenience: ['MARKET', 'MERCANTILE'], strip: ['TRADING POST', 'MERCANTILE'], restaurant: ['STEAKHOUSE', 'CAFE', 'SUPPER CLUB'], bigbox: ['HARDWARE', 'SUPPLY'], shack: ['SNACKS', 'ICE CREAM'] };
  function routedSigns(b, out) {
    if (!JH_SIGN_RE.test((b.resolved && b.resolved.biome) || '')) return;
    const rng = U.mulberry32(B.hash('routed|' + b.id + '|' + (b.seed | 0)));
    for (const sg of out.signs) {
      if (sg.t !== 'monument' && sg.t !== 'pylon') continue;
      const words = JH_TRADE[out.kind] || ['OUTFITTERS', 'COMPANY', 'SUPPLY'];
      const pre = JH_WORDS[Math.floor(rng() * JH_WORDS.length)], word = words[Math.floor(rng() * words.length)];
      sg.t = 'routed';
      sg.name = pre;
      sg.line = word;
      sg.w = 2.8;
      sg.h = sg.h > 3 ? 3.2 : 2.0; // (a pylon's spot gets a taller pair of posts, never a pylon)
      sg.panels = 1;
    }
  }
  // A desert pack's parking (biome.garden 'desert'): steel shade canopies over most runs of stalls,
  // prop {t: 'shade', u, v, len, w, h, color, posts: [u]}: a deck over the row on T-frames, their
  // posts on the stall lines between the cars at the row's middle. A run is the stalls of one row
  // side by side; its ends stay clear of the islands' trees, and no canopy goes over a light pole.
  const SHADE_COLORS = ['#d8d3c4', '#c9c2b0', '#2f6f73', '#d8d3c4', '#7a8a6a'];
  function shadeRows(b, out) {
    const bio = MB.buildings.biome && MB.buildings.biome((b.resolved && b.resolved.biome) || '');
    if (!bio || bio.garden !== 'desert' || out.kind === 'apartments' || out.kind === 'townhomes' || !out.stalls.length) return;
    const rng = U.mulberry32(B.hash('shade|' + b.id + '|' + (b.seed | 0)));
    const rows = new Map();
    for (const st of out.stalls) { const key = st.v0.toFixed(2) + '|' + st.v1.toFixed(2); (rows.get(key) || rows.set(key, []).get(key)).push(st); }
    const color = SHADE_COLORS[Math.floor(rng() * SHADE_COLORS.length)];
    for (const list of rows.values()) {
      list.sort((p, q) => p.u0 - q.u0);
      const runs = [];
      for (const st of list) { const last = runs[runs.length - 1]; if (last && Math.abs(last[last.length - 1].u1 - st.u0) < 0.05) last.push(st); else runs.push([st]); }
      for (let run of runs) {
        const v0 = run[0].v0, v1 = run[0].v1, vm = (v0 + v1) / 2;
        // (the ends clear of the islands' trees: their crowns)
        while (run.length && (out.trees || []).some((t) => t.u > run[0].u0 - 4.2 && t.u < run[0].u1 + 0.1 && Math.abs(t.v - vm) < 7)) run = run.slice(1);
        while (run.length && (out.trees || []).some((t) => t.u < run[run.length - 1].u1 + 4.2 && t.u > run[run.length - 1].u0 - 0.1 && Math.abs(t.v - vm) < 7)) run = run.slice(0, -1);
        if (run.length < 5 || rng() > 0.8) continue;
        const u0 = run[0].u0 + 0.2, u1 = run[run.length - 1].u1 - 0.2;
        if ((out.lights || []).some((l) => l.u > u0 - 0.6 && l.u < u1 + 0.6 && l.v > v0 - 0.6 && l.v < v1 + 0.6)) continue;
        if (out.props.some((q) => q.t !== 'car' && q.u > u0 - 0.5 && q.u < u1 + 0.5 && q.v > v0 - 0.5 && q.v < v1 + 0.5)) continue;
        const posts = [];
        for (let i = 1; i < run.length; i += 3) posts.push(run[i].u0);
        if (!posts.length) continue;
        out.props.push({ t: 'shade', u: (u0 + u1) / 2, v: vm, along: false, len: u1 - u0, w: v1 - v0 - 0.3, h: 3.1, color, posts });
      }
    }
  }
  // A shopping centre's lot (buildings.js retailCenter: a strip plaza or an enclosed mall with its
  // anchors and pads): paved from side to side, a drive along the street and down the sides,
  // entries in from the street, and the parking in double rows across the lot with drive aisles
  // between, broken by planted islands (a tree in each, a light pole in every other) wherever the
  // rows meet a building's drive or run long. The buildings keep a fire lane along their fronts,
  // a ring road round them (a mall) or a truck lane behind (a plaza), and the pads a drive round
  // them. Cars are thickest near the doors. Shopping cart corrals stand in the rows near the
  // anchors; pylon signs by the entries. The same shape as F.pad's, with islands and trees:
  //   islands: [{u0, u1, v0, v1}], trees: [{u, v}]
  function center(b, lot, len, world, local, ext) {
    const c = b.resolved.center;
    if (!c || !c.main) return null;
    const le = ext(lot.polygon), main = c.main;
    const rng = U.mulberry32(B.hash('center|' + b.id + '|' + (b.seed | 0)));
    const any = (l) => l[Math.floor(rng() * l.length)];
    const lu0 = Math.max(le.u0, 0) + 0.6, lu1 = Math.min(le.u1, len) - 0.6, lv1 = le.v1 - 0.8, strip = 2.4;
    const out = { world, local, kind: c.kind, brand: c.anchors.length ? c.anchors[0].color : B.brand(b), strip, loop: null, paved: [], walk: null, entries: [], stalls: [], lane: null, window: null, signs: [], lights: [], props: [], islands: [], trees: [], wall: { v: main.v0, u0: main.u0, u1: main.u1, v1: main.v1 }, apron: 0, seg: null, s: 0, sU: 0, side: 1 };
    const prop = (t, pu, pv, along, l, w, h, color) => out.props.push({ t, u: pu, v: pv, along, len: l, w, h, color });
    const geo = frontage(lot, world, len, out);
    out.paved.push({ u0: lu0, u1: lu1, v0: strip, v1: lv1 });
    // the walk along the shop fronts (a plaza's runs on in front of its grocery)
    const fronts = c.kind === 'plaza' ? [main, ...c.anchors] : [main];
    out.walk = { u0: Math.min(...fronts.map((e) => e.u0)) - 0.4, u1: Math.max(...fronts.map((e) => e.u1)) + 0.4, v0: main.v0 - 4, v1: main.v0 };
    // entries in from the street, away from the pads
    const W2 = lu1 - lu0, ew = 9;
    for (const t of c.kind === 'mall' ? [0.22, 0.5, 0.78] : [0.3, 0.7]) {
      let cu = lu0 + W2 * t;
      for (const pd of c.pads) if (cu > pd.u0 - 8 - ew / 2 && cu < pd.u1 + 8 + ew / 2) cu = cu < (pd.u0 + pd.u1) / 2 ? pd.u0 - 8 - ew / 2 : pd.u1 + 8 + ew / 2;
      cu = U.clamp(cu, lu0 + ew / 2 + 2, lu1 - ew / 2 - 2);
      if (!out.entries.some((en) => Math.abs((en.u0 + en.u1) / 2 - cu) < ew * 2)) out.entries.push({ u0: cu - ew / 2, u1: cu + ew / 2 });
    }
    // what the parking keeps clear of: each building and the drive round it
    const keep = [];
    for (const e of [main, ...c.anchors]) keep.push({ u0: e.u0 - 8, u1: e.u1 + 8, v0: Math.min(e.v0, main.v0) - 4 - 7.5, v1: e.v1 + (c.kind === 'mall' ? 9 : 14) });
    for (const e of c.pads) keep.push({ u0: e.u0 - 7, u1: e.u1 + 7, v0: e.v0 - 7, v1: e.v1 + 7 });
    const sw = 2.7, sd = 5.4, aisle = 7.2, edge = 7, every = 16;
    // the doors, where the cars gather: the middle of each store's front, and the pads
    const doors = [...fronts.map((e) => [(e.u0 + e.u1) / 2, e.v0]), ...c.anchors.map((e) => [(e.u0 + e.u1) / 2, e.v0 < main.v0 ? e.v0 : e.v1]), ...c.pads.map((e) => [(e.u0 + e.u1) / 2, (e.v0 + e.v1) / 2])];
    const fill = c.kind === 'mall' ? 0.7 : 0.85;
    const nearDoor = (pu, pv) => Math.min(...doors.map(([du, dv]) => Math.hypot(du - pu, dv - pv)));
    const grocery = c.kind === 'plaza' && c.anchors.length ? c.anchors[0] : null;
    let nIsland = 0;
    const island = (u0, u1, v0, v1) => {
      out.islands.push({ u0, u1, v0, v1 });
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
      if (v1 - v0 > 6) out.trees.push({ u: cu, v: cv + (nIsland % 2 ? 2 : -2) });
      if (nIsland++ % 2 === 0) out.lights.push({ u: cu, v: v1 - v0 > 6 ? cv + (nIsland % 4 < 2 ? -2.5 : 2.5) * -1 : cv, h: 10, twin: true });
    };
    // double rows across the lot, front to back: two rows of stalls nose to nose, then an aisle
    for (let va = strip + edge; va + 2 * sd <= lv1 - edge; va += 2 * sd + aisle) {
      const vb = va + 2 * sd;
      // the stretches of this band clear of the buildings' ground
      let runs = [[lu0 + edge, lu1 - edge]];
      for (const k of keep) {
        if (k.v1 <= va || k.v0 >= vb) continue;
        runs = runs.flatMap(([a, z]) => (k.u1 <= a || k.u0 >= z ? [[a, z]] : [[a, k.u0], [k.u1, z]].filter(([p, q]) => q - p > 0.1)));
      }
      for (const [a, z] of runs) {
        const n = Math.floor((z - a) / sw);
        if (n < 4) continue;
        const u0r = a + (z - a - n * sw) / 2;
        for (let i = 0; i < n; i++) {
          const s0 = u0r + i * sw, s1 = s0 + sw;
          // an island at each end of the run and every so many stalls along it
          if (i === 0 || i === n - 1 || (i % every === 0 && n - i > 4)) {
            island(s0 + 0.15, s1 - 0.15, va + 0.2, vb - 0.2);
            continue;
          }
          for (const [v0, v1] of [[va, va + sd], [va + sd, vb]]) {
            const cu = (s0 + s1) / 2, cv = (v0 + v1) / 2;
            // a cart corral now and then in the rows before the grocery or a store
            if (grocery || c.kind === 'mall') {
              const near = nearDoor(cu, cv);
              if (near < 70 && i % every === Math.floor(every / 2) && v0 === va) {
                prop('corral', cu, cv, true, 4.8, 1.6, 1.05, '#8b8e94');
                continue;
              }
            }
            out.stalls.push({ u0: s0, u1: s1, v0, v1 });
            const p = fill * U.clamp(0.95 - nearDoor(cu, cv) / 160, 0.06, 0.92);
            if (rng() < p) prop('car', cu, cv + (rng() - 0.5) * 0.3, true, 4.6, 1.85, 1.5, any(CARS));
          }
        }
      }
    }
    // dumpsters at the back of the shops and the stores
    for (const e of [main, ...c.anchors]) {
      if (lv1 - e.v1 < 4) continue;
      prop('enclosure', e.u1 - 4, e.v1 + 2, false, 3.2, 2.8, 1.9, '#9a948a');
      out.props[out.props.length - 1].open = [0, 1];
    }
    // pylon signs by the entries: the centre's name and its stores' panels
    const ens = c.kind === 'mall' ? [out.entries[0], out.entries[out.entries.length - 1]] : [out.entries[0]];
    for (const en of ens) if (en) out.signs.push({ t: 'pylon', u: en.u1 + 4 > lu1 - 2 ? en.u0 - 4 : en.u1 + 4, v: 1.2, h: c.kind === 'mall' ? 13 : 9.5, panels: c.kind === 'mall' ? 3 : 5 });
    // a walk in from the street through the rows of cars (a center made since: js/lot-rules.js Q.PATHS), as near the
    // middle of the shops as the islands, the pads and the driveways leave room for
    if (b.lotPlan) {
      const w2 = 1.2, mid = (main.u0 + main.u1) / 2, no = out.entries.concat(out.signs.map((q) => ({ u0: q.u - 2.2, u1: q.u + 2.2 })), c.pads.map((e) => ({ u0: e.u0 - 3, u1: e.u1 + 3 })), out.islands.filter((q) => q.v0 < out.walk.v0));
      let u = null; for (let k = 0; k < 400 && u == null; k++) { const x = mid + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.45; if (x - w2 > out.walk.u0 && x + w2 < out.walk.u1 && !no.some((q) => q.u0 < x + w2 + 0.3 && q.u1 > x - w2 - 0.3)) u = x; }
      if (u != null) {
        const on = (q, h) => q > u - w2 - h && q < u + w2 + h;
        out.stalls = out.stalls.filter((q) => !(q.v0 < out.walk.v0 && q.u0 < u + w2 && q.u1 > u - w2)); out.props = out.props.filter((q) => !((q.t === 'car' || q.t === 'corral') && q.v < out.walk.v0 && on(q.u, 1.35)));
        layPath(out, { u0: u - w2, u1: u + w2 }, strip);
      }
    }
    // lights along the street drive too
    for (let pu = lu0 + 20; pu < lu1 - 10; pu += 45) if (!out.entries.some((en) => pu > en.u0 - 2 && pu < en.u1 + 2) && !(b.lotPlan && (out.walks || []).some((q) => pu > q.u0 - 1 && pu < q.u1 + 1))) out.lights.push({ u: pu, v: strip + 0.6, h: 10 });
    if (geo) {
      const p = world((lu0 + lu1) / 2, 0), st = R.stationAt(geo, p[0], p[1]);
      out.s = st.s;
      out.sU = (lu0 + lu1) / 2;
      const p2 = world((lu0 + lu1) / 2 + 1, 0);
      out.dir = R.stationAt(geo, p2[0], p2[1]).s >= out.s ? 1 : -1;
      out.side = st.side;
    }
    return out;
  }
  // A housing complex's ground (buildings.js homesComplex): the spine drive in from the street,
  // the parking courts or private streets off it, stalls with islands at the row ends, carports
  // over some rows, each townhome's driveway, the pool by the clubhouse, a cluster mailbox, a
  // monument sign at the entry, lamp posts, lawn trees. The same shape as F.pad's.
  function homesLot(b, lot, len, world, local, ext) {
    const c = b.resolved.center;
    if (!c || !c.main || !c.spine) return null;
    const main = c.main, sp = c.spine, strip = 2.4;
    const rng = U.mulberry32(B.hash('homes|' + b.id + '|' + (b.seed | 0)));
    const any = (l) => l[Math.floor(rng() * l.length)];
    const out = { world, local, kind: c.kind, brand: '#2f4a3a', strip, loop: null, paved: [], walk: null, entries: [], stalls: [], lane: null, window: null, signs: [], lights: [], props: [], islands: [], trees: c.trees.slice(), wall: { v: main.v0, u0: main.u0, u1: main.u1, v1: main.v1 }, apron: 0, seg: null, s: 0, sU: 0, side: 1 };
    const prop = (t, pu, pv, along, l, w, h, color) => out.props.push({ t, u: pu, v: pv, along, len: l, w, h, color });
    const geo = frontage(lot, world, len, out);
    out.paved.push({ u0: sp.u - sp.w / 2, u1: sp.u + sp.w / 2, v0: strip, v1: sp.v1 });
    for (const r of c.paved) out.paved.push(r);
    for (const d of c.driveways) out.paved.push({ u0: d.u0, u1: d.u1, v0: d.v0, v1: d.v1 });
    out.entries.push({ u0: sp.u - 4.5, u1: sp.u + 4.5 });
    out.walk = { u0: main.u0 - 0.4, u1: main.u1 + 0.4, v0: main.v0 - 1.8, v1: main.v0 };
    // the stalls: islands at the ends of each row, carports over some
    const sw = 2.7;
    for (const r of c.stallRows) {
      const n = Math.floor((r.u1 - r.u0) / sw);
      if (n < 4) continue;
      const u0 = r.u0 + (r.u1 - r.u0 - n * sw) / 2;
      out.islands.push({ u0: u0 + 0.15, u1: u0 + sw - 0.15, v0: r.v0 + 0.2, v1: r.v1 - 0.2 }, { u0: u0 + (n - 1) * sw + 0.15, u1: u0 + n * sw - 0.15, v0: r.v0 + 0.2, v1: r.v1 - 0.2 });
      for (let i = 1; i < n - 1; i++) {
        const s0 = u0 + i * sw;
        out.stalls.push({ u0: s0, u1: s0 + sw, v0: r.v0, v1: r.v1 });
        if (rng() < 0.6) prop('car', s0 + sw / 2, (r.v0 + r.v1) / 2 + (rng() - 0.5) * 0.3, true, 4.6, 1.85, 1.5, any(CARS));
      }
      if (r.carport) for (let a = u0 + sw; a < u0 + (n - 1) * sw - 8; a += 10 * sw) {
        const z = Math.min(a + 10 * sw, u0 + (n - 1) * sw);
        prop('carport', (a + z) / 2, (r.v0 + r.v1) / 2 + 0.3, false, z - a - 0.2, 6.0, 2.6, '#5a5d60');
      }
      // a dumpster enclosure at the end of the row, if that end is not on the spine
      if (Math.abs(r.u1 + 2.2 - sp.u) > sp.w / 2 + 3.5) {
        prop('enclosure', r.u1 + 2.2, (r.v0 + r.v1) / 2, true, 3.2, 2.8, 1.9, '#9a948a');
        out.props[out.props.length - 1].open = [-1, 0];
      }
    }
    // a car or two in the townhomes' driveways
    for (const d of c.driveways) if (rng() < 0.55) prop('car', (d.u0 + d.u1) / 2, (d.v0 + d.v1) / 2, true, 4.6, 1.85, 1.5, any(CARS));
    if (c.pool) {
      const p = c.pool;
      prop('pool', (p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2, false, p.u1 - p.u0, p.v1 - p.v0, 1.2, '#4fa3cf');
    }
    // the mailboxes by the clubhouse or pavilion, on the spine's side
    const mu = sp.u < main.u0 ? main.u0 - 2.2 : main.u1 + 2.2;
    prop('mailboxes', mu, main.v0 - 3, false, 1.8, 0.6, 1.7, '#5a5348');
    out.signs.push({ t: 'monument', u: sp.u + (sp.u < (main.u0 + main.u1) / 2 ? -9 : 9), v: strip + 1.4, h: 1.6, panels: 1 });
    for (const L of c.lamps) out.lights.push({ u: L.u, v: L.v, h: 6 });
    out.lights.push({ u: sp.u + sp.w / 2 + 0.8, v: strip + 6, h: 6 });
    if (geo) {
      const p = world(sp.u, 0), st = R.stationAt(geo, p[0], p[1]);
      out.s = st.s;
      out.sU = sp.u;
      const p2 = world(sp.u + 1, 0);
      out.dir = R.stationAt(geo, p2[0], p2[1]).s >= out.s ? 1 : -1;
      out.side = st.side;
    }
    return out;
  }
  // The bounds of a lot's polygon pl (in its front frame) that stay inside it: the sides' innermost
  // reach over the depth from the street to the building's back (be), the back's nearest over the
  // width between them (a lot pulled in at one corner is paved to that corner, not past it).
  // (sampled half a metre in from each end, so a lot's own straight sides give its own extents)
  // Sampled every metre; on a rectangle, its own extents.
  function innerBounds(pl, u0, u1, v1, be) {
    const cross = (fixU, t) => {
      const out = [];
      for (let i = 0; i < pl.length; i++) {
        const p = pl[i], q = pl[(i + 1) % pl.length], a = fixU ? p[0] : p[1], c = fixU ? q[0] : q[1];
        if ((a <= t && c > t) || (c <= t && a > t)) { const k = (t - a) / (c - a); out.push(fixU ? p[1] + (q[1] - p[1]) * k : p[0] + (q[0] - p[0]) * k); }
      }
      return out;
    };
    let lo = u0, hi = u1;
    const vTo = Math.min(v1, Math.max(be.v1, be.v0 + 1));
    for (let v = 0.5; v <= vTo; v += 1) {
      const xs = cross(false, v);
      if (xs.length < 2) continue;
      lo = Math.max(lo, Math.min(...xs)); hi = Math.min(hi, Math.max(...xs));
    }
    let top = v1;
    for (let u = lo + 0.5; u <= hi - 0.5; u += 1) {
      const ys = cross(true, u);
      if (ys.length >= 2) top = Math.min(top, Math.max(...ys));
    }
    return { u0: lo, u1: hi, v1: top };
  }
  // The sign by the street of a lot laid out as areas (js/lot-plan.js): what its kind has, as pad() below gives an older one
  F.signFor = (b, kind, rng) => {
    const vill = !!B.type(b.buildingType).hug;
    if (!vill && GOOGIE.test((b.resolved && b.resolved.biome) || '') && (kind === 'fastfood' || kind === 'donut') && rng() < 0.6) return { t: 'googie', h: 7.5 + rng() * 2, style: ['arrow', 'star', 'board'][Math.floor(rng() * 3)], hotel: false, seed: Math.floor(rng() * 1e6) };
    if (!vill && /^(fastfood|donut|strip)$/.test(kind)) return { t: 'pylon', h: kind === 'fastfood' ? 9 + rng() * 4 : kind === 'donut' ? 6 + rng() * 2 : 7.5, panels: kind === 'strip' ? 3 : 1 };
    return { t: 'monument', h: 1.6, panels: 1 };
  };
  // A way in on foot across an older sort of lot: from the sidewalk to the front walk, near the door, clear of the
  // driveways, the lane, the pumps and what stands there. { u0, u1 } or null; its lights moved out of the driveways.
  const PATH = 1.6;
  function pathIn(b, out, more) {
    const w = out.walk, door = (out.wall.u0 + out.wall.u1) / 2, no = out.entries.concat(out.lane ? [{ u0: out.lane.u - out.lane.w / 2, u1: out.lane.u + out.lane.w / 2 }] : [], out.signs.map((s) => ({ u0: s.u - 1.9, u1: s.u + 1.9 })), out.props.filter((p) => p.t !== 'car' && p.v < w.v0).map((p) => ({ u0: p.u - Math.max(p.len, 0.6) / 2, u1: p.u + Math.max(p.len, 0.6) / 2 })), more || []);
    let got = null; for (let k = 0; k < 120 && !got; k++) { const u = door + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4; if (u - PATH / 2 >= w.u0 && u + PATH / 2 <= w.u1 && !no.some((q) => q.u0 < u + PATH / 2 + 0.3 && q.u1 > u - PATH / 2 - 0.3)) got = { u0: u - PATH / 2, u1: u + PATH / 2 }; }
    return got;
  }
  // (once the stalls are in: raised between two rows of them, painted across where cars go)
  function layPath(out, q, v0) {
    out.walks = out.walks || []; out.marks = out.marks || [];
    const rows = out.stalls.filter((s) => !s.across && s.v0 < out.walk.v0 && s.u1 > q.u0 - 3.2 && s.u0 < q.u1 + 3.2).map((s) => [s.v0, s.v1]).sort((a, b) => a[0] - b[0]), isl = out.loop && out.loop.island;
    if (isl) rows.unshift([isl.v0, isl.v1]);
    let v = v0; out.walks.push({ u0: q.u0, u1: q.u1, v0: 0, v1: v0 });
    for (const [a, c] of [...rows, [out.walk.v0, out.walk.v0]]) { if (a > v + 0.05) { out.marks.push({ t: 'zebra', u0: q.u0, u1: q.u1, v0: v, v1: a }); v = a; } if (c > v + 0.05) { out.walks.push({ u0: q.u0, u1: q.u1, v0: v, v1: c }); v = c; } }
  }
  // (a light post stands beside a driveway or the path, never in it)
  const offWays = (out, q) => { const no = out.entries.concat(q ? [q] : []), dv = out.loop ? 1 : 0; for (const l of out.lights) for (let k = 0; k < 4; k++) { const e = no.find((w) => l.u > w.u0 - 0.5 && l.u < w.u1 + 0.5 && l.v < Math.max(w.v1 || 0, out.strip) + 1); if (!e) break; const m = (out.wall.u0 + out.wall.u1) / 2; l.u = (e.u0 + e.u1) / 2 < m ? e.u1 + 0.7 : e.u0 - 0.7; if (dv) l.v = out.strip + 0.4; } };
  function pad(b) {
    const fp = b.resolved && b.resolved.footprint, lot = D.get('lots', b.lot);
    if (!fp || fp.length < 3 || !lot || !lot.front || lot.front.length < 2) return null;
    const { len, u, v, local, world, ext } = B.frontFrame(lot);
    if (len < 10) return null;
    // (a design's sections standing on the ground are part of what the lot is laid round)
    const ground = (b.resolved.sections || []).filter((s) => !(s.z > 0) && !s.detached && s.footprint && s.footprint.length > 2);
    const be = ext(fp.concat(...ground.map((s) => s.footprint))), le = ext(lot.polygon);
    if (be.v0 < 6) return null; // nothing in front to pave
    const kind = B.character(B.type(b.buildingType));
    if (kind === 'plaza' || kind === 'mall') return center(b, lot, len, world, local, ext);
    if (kind === 'apartments' || kind === 'townhomes') return homesLot(b, lot, len, world, local, ext);
    const rng = U.mulberry32(B.hash('pad|' + b.id + '|' + (b.seed | 0)));
    // a Las Vegas casino's pylon by the street (CASINO_SIGN): on a hotel's drop-off island, or a
    // hall's between its two entries, the stalls kept off it (taken, below)
    const csn = CASINO_SIGN[b.buildingType], crng = U.mulberry32(B.hash('casino|' + b.id + '|' + (b.seed | 0)));
    const casinoSign = (cu, v) => ({ t: 'casino', u: cu, v, w: csn.w, h: csn.h[0] + crng() * (csn.h[1] - csn.h[0]), seed: Math.floor(crng() * 1e6), name: CASINO_NAMES[Math.floor(crng() * CASINO_NAMES.length)], show: CASINO_SHOWS[Math.floor(crng() * CASINO_SHOWS.length)] });
    const any = (l) => l[Math.floor(rng() * l.length)];
    // (the lot's inner bounds, not its box: a corner pulled in brings the paving in with it)
    const ib = innerBounds(lot.polygon.map(local), Math.max(le.u0, 0), Math.min(le.u1, len), le.v1, be);
    const lu0 = ib.u0 + 0.6, lu1 = ib.u1 - 0.6, lv1 = Math.min(ib.v1 - 0.8, b.lotPlan && kind === 'gas' ? be.v1 + 7 : 1e9), strip = 1.8; // (a gas station made since: no more paving behind it than a truck needs)
    const out = { world, local, kind, brand: CIVIC_SIGN[kind] || B.brand(b), strip, loop: null, paved: [], walk: null, entries: [], stalls: [], lane: null, window: null, signs: [], lights: [], props: [], wall: { v: be.v0, u0: be.u0, u1: be.u1, v1: be.v1 }, apron: 0, seg: null, s: 0, sU: 0, side: 1 };
    const prop = (t, pu, pv, along, l, w, h, color) => out.props.push({ t, u: pu, v: pv, along, len: l, w, h, color });
    const geo = frontage(lot, world, len, out);
    // paving: in front of the building, down both sides and behind it (not under it)
    const back = Math.max(be.v1, Math.min(lv1, be.v1 + 0.2));
    out.paved.push({ u0: lu0, u1: lu1, v0: strip, v1: be.v0 });
    if (be.u0 - lu0 > 0.5) out.paved.push({ u0: lu0, u1: be.u0, v0: be.v0, v1: back });
    if (lu1 - be.u1 > 0.5) out.paved.push({ u0: be.u1, u1: lu1, v0: be.v0, v1: back });
    if (lv1 - be.v1 > 0.8) out.paved.push({ u0: lu0, u1: lu1, v0: be.v1, v1: lv1 });
    // a drive-through: down the wider side, round the back, its window on that side
    const gapLo = be.u0 - lu0, gapHi = lu1 - be.u1, drive = B.drives(b, kind); // (B.DRIVE_ODDS: food always, a bank or a pharmacy most often)
    if (drive && Math.max(gapLo, gapHi) >= 4 && lv1 - be.v1 >= 4) {
      // (down the wider side; a village pad's, type.hug, down its narrow one, the parking the other)
      const hug = !!B.type(b.buildingType).hug && Math.min(gapLo, gapHi) >= 4, hi = hug ? gapHi < gapLo : gapHi >= gapLo, gap = hi ? gapHi : gapLo;
      let w = Math.min(4, gap - 0.3), n = 1, atm = false;
      // (a bank: one to three lanes side by side under the canopy, 3.2 m each, as many as the side
      // takes; the window lane by the wall, the others served by tube kiosks on islands between them,
      // the outermost often a drive-up ATM's: INTERIORS_GUIDE.md 1.9. Rolled on the building's seed)
      if (kind === 'bank') {
        const lr = B.rng(b.seed | 0, 'drivelanes'), t = lr();
        n = Math.max(1, Math.min(t < 0.35 ? 1 : t < 0.8 ? 2 : 3, Math.floor((gap - 0.3) / 3.2)));
        atm = n >= 2 && lr() < 0.5;
        if (n > 1) w = n * 3.2;
      }
      out.lane = { side: hi ? 'hi' : 'lo', u: hi ? be.u1 + 0.15 + w / 2 : be.u0 - 0.15 - w / 2, v0: be.v0 - 1.5, v1: be.v1 + 0.15 + Math.min(4, lv1 - be.v1 - 0.3) / 2, back: hi ? be.u0 + 1 : be.u1 - 1, w, n, atm };
      // (the window on the building's own side wall facing the lane, from its front corner by the
      // shared plan, K.drivePlan: on the wall even where the building stands at an angle to its lot;
      // n, the wall's outward normal in the lot's frame)
      const lf = fp.map(local), sgn = hi ? 1 : -1;
      let best = null;
      for (let i = 0; i < lf.length; i++) {
        const p = lf[i], q = lf[(i + 1) % lf.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l < 4 || Math.abs(q[1] - p[1]) / l < 0.7) continue;
        const sc = (sgn * (p[0] + q[0])) / 2;
        if (!best || sc > best.sc) best = { sc, p, q, l };
      }
      if (best) {
        const [f0, f1] = best.p[1] < best.q[1] ? [best.p, best.q] : [best.q, best.p], d = [(f1[0] - f0[0]) / best.l, (f1[1] - f0[1]) / best.l];
        let nr = [d[1], -d[0]];
        if (nr[0] * sgn < 0) nr = [-nr[0], -nr[1]];
        const pr = lf.map((p) => p[0] * nr[0] + p[1] * nr[1]), at = MB.interiorKinds.drivePlan(kind, best.l, Math.max(...pr) - Math.min(...pr)).at;
        out.window = { u: f0[0] + d[0] * at, v: f0[1] + d[1] * at, n: nr };
      } else out.window = { u: hi ? be.u1 : be.u0, v: be.v0 + MB.interiorKinds.drivePlan(kind, be.v1 - be.v0, be.u1 - be.u0).at };
    }
    // the walk along the front, and entries through the planted strip
    out.walk = { u0: be.u0 - 0.4, u1: be.u1 + 0.4, v0: be.v0 - 1.8, v1: be.v0 };
    const W = lu1 - lu0, ew = 7.2;
    if (kind === 'hotel') {
      // a guest drop-off: in at one end, along the front under the porte-cochere, out at the other,
      // round a planted island with the sign and flags on it
      const lv = be.v0 - 1.8, la = Math.max(strip, lv - 6), ew2 = 6.5;
      const du0 = Math.max(lu0, be.u0 - 7), du1 = Math.min(lu1, be.u1 + 7);
      out.paved[0] = { u0: du0, u1: du1, v0: la, v1: lv };
      if (be.u0 - 0.4 - du0 > 0.3) out.paved.push({ u0: du0, u1: be.u0 - 0.4, v0: lv, v1: be.v0 });
      if (du1 - be.u1 - 0.4 > 0.3) out.paved.push({ u0: be.u1 + 0.4, u1: du1, v0: lv, v1: be.v0 });
      out.entries.push({ u0: du0, u1: du0 + ew2, v1: la + 0.1, way: 1 }, { u0: du1 - ew2, u1: du1, v1: la + 0.1, way: -1 });
      out.loop = { u0: du0 + ew2 / 2, u1: du1 - ew2 / 2, v: (la + lv) / 2, island: la - strip > 2 && du1 - du0 - 2 * ew2 > 3 ? { u0: du0 + ew2, u1: du1 - ew2, v0: strip, v1: la } : null };
      const isl = out.loop.island;
      if (isl) {
        const mu = (isl.u0 + isl.u1) / 2;
        const big = csn && isl.u1 - isl.u0 > 3.4 && isl.v1 - isl.v0 > csn.w + 1.6;
        out.signs.push(big ? casinoSign(mu, strip + 0.3) : { t: 'monument', u: mu, v: strip + 1.1, h: 1.6, panels: 1 });
        if (isl.v1 - isl.v0 > (big ? csn.w + 5 : 4.5)) for (const o of [-1.6, 0, 1.6]) prop('flag', mu + o, isl.v1 - 1.2, false, 0.2, 0.2, 8.5 + (o === 0 ? 0.8 : 0), o === 0 ? out.brand : o < 0 ? '#2f4566' : '#e8e8e4');
      }
    } else if (kind === 'firehouse') {
      // a fire station's apron runs straight out from its engine doors to the street, kerb cut the width of it
      out.entries.push({ u0: Math.max(lu0, be.u0 - 1), u1: Math.min(lu1, be.u1 + 1) });
    } else if (W >= 44) out.entries.push({ u0: lu0 + W * 0.22 - ew / 2, u1: lu0 + W * 0.22 + ew / 2 }, { u0: lu0 + W * 0.78 - ew / 2, u1: lu0 + W * 0.78 + ew / 2 });
    else {
      // one entry, away from the drive-through's exit side if there is one
      // (a village pad's on the aisle down its parking side)
      const cu = out.lane && B.type(b.buildingType).hug ? (out.lane.side === 'hi' ? lu0 + 5.4 + 3.2 : lu1 - 5.4 - 3.2) : out.lane ? (out.lane.side === 'hi' ? lu0 + W * 0.3 : lu0 + W * 0.7) : lu0 + W * (rng() < 0.5 ? 0.3 : 0.7);
      out.entries.push({ u0: Math.max(lu0, cu - ew / 2), u1: Math.min(lu1, cu + ew / 2) });
    }
    // (a used-car lot's entry is a single gate, 5.2 m)
    if (kind === 'carlot') for (const en of out.entries) { const m = (en.u0 + en.u1) / 2; en.u0 = m - 2.6; en.u1 = m + 2.6; }
    const sw = 2.7, sd = 5.4, aisle = 6.4, front = be.v0 - 1.8 - strip;
    // what is set out before the parking, which the stalls then keep clear of: the drive-through
    // lane, a restaurant's patio, the dumpster enclosure
    const taken = [];
    const hit = (u0, u1, v0, v1) => taken.some((r) => u0 < r.u1 + 0.3 && u1 > r.u0 - 0.3 && v0 < r.v1 + 0.3 && v1 > r.v0 - 0.3);
    if (out.lane) taken.push({ u0: out.lane.u - out.lane.w / 2, u1: out.lane.u + out.lane.w / 2, v0: out.lane.v0, v1: out.lane.v1 });
    const nets = !!B.type(b.buildingType).nets; // (a batting centre's net cage stands behind it: nothing parks under it)
    if (nets) taken.push({ u0: lu0, u1: lu1, v0: be.v1, v1: lv1 + 1 });
    if (csn && kind !== 'hotel' && W >= 30) {
      const cu = (lu0 + lu1) / 2, v = strip - 1.4;
      if (!out.entries.some((en) => en.u0 < cu + 2 && en.u1 > cu - 2) && be.v0 - v > csn.w + 6) {
        out.signs.push(casinoSign(cu, v));
        taken.push({ u0: cu - 1.2, u1: cu + 1.2, v0: 0, v1: v + csn.w + 1.5 });
      }
    }
    // a restaurant's patio: a paved, railed terrace against the wider side wall from the front
    // corner back, its tables (each under an umbrella 2.5 m across) 3.2 m or more apart; parking down that
    // side only if an aisle and a row still fit beside it
    let patioSide = null;
    if (kind === 'restaurant') {
      const hi = gapHi >= gapLo, gap = hi ? gapHi : gapLo, room = gap - 0.9;
      const tw = room >= sd + aisle + 3.2 ? Math.min(7.2, room - sd - aisle) : Math.min(7.2, room);
      const td = Math.min(be.v1 - be.v0 - 0.6, 9.4);
      if (tw >= 3.2 && td >= 3.2) {
        patioSide = { hi, keepsStalls: room - tw >= sd + aisle };
        const wallU = hi ? be.u1 : be.u0, dir = hi ? 1 : -1, tu0 = hi ? wallU : wallU - tw, tu1 = hi ? wallU + tw : wallU;
        const t = { u0: tu0, u1: tu1, v0: be.v0, v1: be.v0 + td };
        taken.push(t);
        out.props.push({ t: 'terrace', u: (tu0 + tu1) / 2, v: (t.v0 + t.v1) / 2, along: false, len: tw, w: td, h: 0.9, color: '#b9b1a2', away: dir });
        const nu = Math.max(1, Math.floor((tw - 0.4) / 3.2)), nv = Math.max(1, Math.floor((td - 0.4) / 3.2));
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          const pu = wallU + dir * ((tw * (i + 0.5)) / nu), pv = t.v0 + (td * (j + 0.5)) / nv;
          prop('table', pu, pv, false, 1.0, 1.0, 2.4, out.brand);
          Object.assign(out.props[out.props.length - 1], { terrace: true, chairs: true });
        }
      }
    }
    // a seafood shack or an ice cream stand (Coastal New England): picnic tables on the wider side,
    // and at a seafood shack lobster traps stacked along the other side and a board of buoys by the door
    if (kind === 'shack') {
      const trade = b.resolved.trade, hi = gapHi >= gapLo, gap = hi ? gapHi : gapLo, wallU = hi ? be.u1 : be.u0, dir = hi ? 1 : -1;
      const tw = Math.min(9, gap - 1), td = Math.min(Math.max(be.v1 - be.v0 + 4, 6), lv1 - be.v0 - 0.5);
      if (tw >= 2.6 && td >= 2.6) {
        patioSide = { hi, keepsStalls: gap - tw >= sd + aisle };
        const t = { u0: hi ? wallU : wallU - tw, u1: hi ? wallU + tw : wallU, v0: be.v0 - 1, v1: be.v0 - 1 + td };
        taken.push(t);
        const nu = Math.max(1, Math.floor((tw - 0.6) / 2.6)), nv = Math.max(1, Math.floor((td - 0.6) / 2.8));
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) prop('picnic', wallU + dir * ((tw * (i + 0.5)) / nu), t.v0 + (td * (j + 0.5)) / nv, false, 1.8, 2.0, 0.8, trade === 'icecream' ? any(['#c8302a', '#2f6db3', '#2f8a4a', '#e3a91c']) : '#8a6a48');
      }
      if (trade === 'seafood') {
        const ou = hi ? be.u0 : be.u1, od = hi ? -1 : 1, room = hi ? gapLo : gapHi;
        if (room >= 1.2) {
          const l = Math.min(4, be.v1 - be.v0 - 1);
          if (l >= 1) {
            prop('traps', ou + od * 0.4, be.v0 + 0.6 + l / 2, true, l, 0.6, 0.42 * (2 + Math.floor(rng() * 2)), '#3f7a4a');
            taken.push({ u0: ou + Math.min(0, od) * 0.8, u1: ou + Math.max(0, od) * 0.8, v0: be.v0, v1: be.v0 + l + 0.6 });
          }
        }
        prop('buoys', (be.u0 + be.u1) / 2 + (hi ? -1 : 1) * Math.min(2.2, (be.u1 - be.u0) / 4), be.v0 - 0.05, false, Math.min(2.4, (be.u1 - be.u0) / 3), 0.1, 2.5, '#8a7a65');
      }
    }
    // a dumpster enclosure at a back corner, clear of the lane
    {
      const encHi = out.lane ? out.lane.side === 'lo' : rng() < 0.5;
      let enc = null;
      if (lv1 - be.v1 >= 3.4 && !out.lane && !nets) enc = { u: encHi ? be.u1 - 1.8 : be.u0 + 1.8, v: be.v1 + 1.75, along: false, open: [0, 1] };
      else if ((encHi ? gapHi : gapLo) >= 3.4) enc = { u: encHi ? be.u1 + 1.75 : be.u0 - 1.75, v: be.v1 - 1.8, along: true, open: [encHi ? 1 : -1, 0] };
      if (enc) {
        prop('enclosure', enc.u, enc.v, enc.along, 3.2, 2.8, 1.9, '#9a948a');
        out.props[out.props.length - 1].open = enc.open;
        const hu = enc.along ? 1.4 : 1.6, hv = enc.along ? 1.6 : 1.4;
        // (the open side needs room for the truck to reach in)
        taken.push({ u0: enc.u - hu + Math.min(0, enc.open[0]) * 2, u1: enc.u + hu + Math.max(0, enc.open[0]) * 2, v0: enc.v - hv, v1: enc.v + hv + Math.max(0, enc.open[1]) * 2 });
      }
    }
    // a way in on foot (js/lot-rules.js Q.PATHS: a place made since)
    const gc = kind === 'gas' ? [{ u0: (be.u0 + be.u1) / 2 - 7.4, u1: (be.u0 + be.u1) / 2 + 7.4 }] : [];
    const way = b.lotPlan && !MB.buildings.leftHandPack(MB.buildings.biome((b.resolved && b.resolved.biome) || '')) ? pathIn(b, kind === 'gas' ? Object.assign({}, out, { walk: { u0: lu0, u1: lu1, v0: out.walk.v0 } }) : out, gc.concat(taken.filter((r) => r.v0 < out.walk.v0 - 0.1))) : null;
    if (way) taken.push({ u0: way.u0, u1: way.u1, v0: 0, v1: out.walk.v0 });
    // stalls: a row nosed up to the front walk, a row along the street strip if deep enough, one
    // along the back if there is room behind the building (and behind the lane) for it and an aisle
    const row = (ua, ub, v0, v1, skip) => {
      const n = Math.floor((ub - ua) / sw);
      for (let i = 0; i < n; i++) {
        const s0 = ua + (ub - ua - n * sw) / 2 + i * sw;
        if ((skip && skip(s0, s0 + sw)) || hit(s0, s0 + sw, v0, v1)) continue;
        out.stalls.push({ u0: s0, u1: s0 + sw, v0, v1 });
        if (rng() < (kind === 'carlot' ? 0.95 : 0.55)) prop('car', s0 + sw / 2, (v0 + v1) / 2 + (rng() - 0.5) * 0.3, true, 4.6, 1.85, 1.5, any(kind === 'carlot' ? LOT_CARS : CARS)); // (a used-car lot: nearly full, brighter paint)
      }
    };
    const door = (be.u0 + be.u1) / 2, laneBlock = (s0, s1) => out.lane && Math.abs((s0 + s1) / 2 - out.lane.u) < out.lane.w / 2 + 1.4;
    const gas = kind === 'gas' || kind === 'firehouse'; // (nothing parks on a fire station's apron)
    if (kind === 'hotel' && lv1 - be.v1 >= sd + aisle) row(lu0 + 0.5, lu1 - 0.5, lv1 - sd, lv1); // guest parking out back
    // a used-car lot (character 'carlot'): the whole apron packed with rows of cars nosed to the
    // street, back to back, a walk left to the office door and the entry kept clear
    if (kind === 'carlot') for (let v = strip + 0.2; v + sd <= be.v0 - 1.8 + 0.01; v += sd + 0.6) row(lu0 + 0.5, lu1 - 0.5, v, v + sd, (s0, s1) => out.entries.some((en) => s0 < en.u1 + 0.5 && s1 > en.u0 - 0.5) || (v + sd > be.v0 - 3 && s0 < door + 1.2 && s1 > door - 1.2));
    if (!gas && kind !== 'hotel' && kind !== 'carlot' && front >= sd + aisle) row(Math.max(lu0, be.u0 - (out.lane ? 0 : 6)), Math.min(lu1, be.u1 + (out.lane ? 0 : 6)), be.v0 - 1.8 - sd, be.v0 - 1.8, (s0, s1) => (s0 < door + 1.2 && s1 > door - 1.2) || laneBlock(s0, s1));
    if (kind !== 'hotel' && kind !== 'carlot' && front >= 2 * sd + aisle) row(lu0 + 0.5, lu1 - 0.5, strip + 0.2, strip + 0.2 + sd, (s0, s1) => out.entries.some((en) => s0 < en.u1 + 0.5 && s1 > en.u0 - 0.5) || laneBlock(s0, s1) || (gas && s0 < be.u1 + 4 && s1 > be.u0 - 4));
    const behind = out.lane ? out.lane.v1 + out.lane.w / 2 : be.v1; // (the lane's run round the back)
    if (kind !== 'hotel' && kind !== 'gas' && !nets && lv1 - behind >= sd + aisle) row(lu0 + 0.5, lu1 - 0.5, lv1 - sd, lv1);
    // side stalls on a side without the lane, if there is room for them and an aisle (on the
    // patio's side, only if the patio leaves that room)
    for (const hi of [false, true]) {
      const gap = hi ? gapHi : gapLo;
      if (gap < sd + (kind === 'carlot' ? 0.4 : aisle) || (out.lane && (out.lane.side === 'hi') === hi)) continue; // (a used-car lot packs them down its sides too)
      if (patioSide && patioSide.hi === hi && !patioSide.keepsStalls) continue;
      // (a village pad's, type.hug: a second row facing it across the aisle, against the building,
      // when the side takes both: its parking is all down that side)
      // (a village pad's run the lot's whole depth, from the planted strip to its back)
      const vh = !!B.type(b.buildingType).hug, va = vh ? strip + 0.4 : be.v0 + 0.5, n = Math.floor(((vh ? lv1 - 0.2 : be.v1 - 0.5) - va) / sw), rows = [hi ? lu1 - sd : lu0];
      if (vh && gap >= 2 * sd + aisle + 0.6) rows.push(hi ? be.u1 + 0.6 : be.u0 - 0.6 - sd);
      for (const u0 of rows) for (let i = 0; i < n; i++) {
        const v0s = va + i * sw;
        if (hit(u0, u0 + sd, v0s, v0s + sw)) continue;
        out.stalls.push({ u0, u1: u0 + sd, v0: v0s, v1: v0s + sw, across: true });
        if (rng() < (kind === 'carlot' ? 0.95 : 0.5)) {
          prop('car', u0 + sd / 2, v0s + sw / 2, false, 4.6, 1.85, 1.5, any(kind === 'carlot' ? LOT_CARS : CARS));
          out.props[out.props.length - 1].face = (u0 === rows[0]) === hi ? 1 : -1; // nosed in toward the lot's edge (the second row toward the building)
        }
      }
    }
    // a police station's cars are mostly cruisers, and its lot fuller; a hospital keeps two
    // ambulances in the stalls nearest its door
    if (kind === 'police') {
      for (const o of out.props) if (o.t === 'car' && rng() < 0.45) o.shape = 'police';
      for (const st of out.stalls) {
        const cu = (st.u0 + st.u1) / 2, cv = (st.v0 + st.v1) / 2;
        if (out.props.some((o) => o.t === 'car' && Math.abs(o.u - cu) < 1 && Math.abs(o.v - cv) < 1) || rng() > 0.3) continue;
        prop('car', cu, cv, !st.across, 4.6, 1.85, 1.5, any(CARS));
        const o = out.props[out.props.length - 1];
        o.shape = 'police';
        if (st.across) o.face = st.u0 > (be.u0 + be.u1) / 2 ? 1 : -1;
      }
      // never fewer than four cruisers (or one a stall, on a tiny lot)
      const want = Math.min(4, out.stalls.length);
      for (const o of out.props) if (out.props.filter((q) => q.shape === 'police').length < want && o.t === 'car' && !o.shape) o.shape = 'police';
    } else if (kind === 'hospital') {
      const near = out.stalls.filter((st) => !st.across && Math.abs(st.v1 - (be.v0 - 1.8)) < 0.2).sort((p, q) => Math.abs((p.u0 + p.u1) / 2 - door) - Math.abs((q.u0 + q.u1) / 2 - door)).slice(0, 2);
      for (const st of near) {
        const cu = (st.u0 + st.u1) / 2, cv = (st.v0 + st.v1) / 2;
        out.props = out.props.filter((o) => !(o.t === 'car' && Math.abs(o.u - cu) < 1 && Math.abs(o.v - cv) < 1));
        prop('car', cu, cv, true, 5.3, 2.0, 2.2, '#f1f0ea');
        out.props[out.props.length - 1].shape = 'ambulance';
      }
    }
    // the sign, by the street at the corner away from the entry
    const eu = (out.entries[0].u0 + out.entries[0].u1) / 2, su = eu > (lu0 + lu1) / 2 ? lu0 + 1.6 : lu1 - 1.6;
    // (the Southwest and the West Coast's motels and drive-ins: a tall mid-century sign of their own,
    // view3d.js googieSign and close-props.js googie; style 'arrow', 'star' or 'board')
    const gPack = GOOGIE.test((b.resolved && b.resolved.biome) || '');
    const casinoUp = out.signs.some((sg) => sg.t === 'casino');
    const googie = !casinoUp && gPack && (kind === 'hotel' || ((kind === 'fastfood' || kind === 'donut' || kind === 'shack') && rng() < 0.6));
    if (googie) out.signs.push({ t: 'googie', u: su + (su < (lu0 + lu1) / 2 ? 1.8 : -1.8), v: 0, h: kind === 'hotel' ? 10 + rng() * 3 : 7.5 + rng() * 2, style: ['arrow', 'star', 'board'][Math.floor(rng() * 3)], hotel: kind === 'hotel', seed: Math.floor(rng() * 1e6) });
    if (kind === 'hotel' && !out.signs.length) out.signs.push({ t: 'monument', u: (lu0 + lu1) / 2, v: 0.9, h: 1.6, panels: 1 });
    // (a village pad's, type.hug: a low monument by the walk, as a New England town allows; never a pylon)
    const vill = !!B.type(b.buildingType).hug, tall = !vill && (kind === 'fastfood' || kind === 'donut' || kind === 'gas' || kind === 'strip');
    // (a Las Vegas wedding chapel's: a neon heart over a board on two posts, facing the street)
    if (b.buildingType === 'lvs-wedding-chapel' && !casinoUp) out.signs.push({ t: 'heart', u: su + (su < (lu0 + lu1) / 2 ? 0.4 : -0.4), v: 0.9, h: 5.2 + crng() * 0.8, seed: Math.floor(crng() * 1e6), name: CHAPEL_NAMES[Math.floor(crng() * CHAPEL_NAMES.length)] });
    else if (kind !== 'hotel' && !googie && !casinoUp) out.signs.push({ t: tall ? 'pylon' : 'monument', u: su, v: 0.9, h: vill ? 1.6 : kind === 'fastfood' ? 9 + rng() * 4 : kind === 'donut' ? 6 + rng() * 2 : kind === 'gas' ? 6.5 : kind === 'strip' ? 7.5 : 1.6, panels: kind === 'strip' ? 3 : 1 });
    // lights: at the front corners of the lot, and one at the back
    out.lights.push({ u: lu0 + 0.5, v: strip + 0.4, h: 7.5 }, { u: lu1 - 0.5, v: strip + 0.4, h: 7.5 });
    if (lv1 - be.v1 > 3) out.lights.push({ u: out.lane && out.lane.side === 'lo' ? lu1 - 0.5 : lu0 + 0.5, v: lv1 - 0.4, h: 7.5 });
    if (way) { if (kind === 'gas') { out.walk.u0 = Math.min(out.walk.u0, way.u0); out.walk.u1 = Math.max(out.walk.u1, way.u1); } layPath(out, way, strip); }
    if (b.lotPlan) offWays(out, way);
    // what stands by the door
    if (kind === 'convenience' || kind === 'gas') {
      const side = door + (be.u1 - be.u0) * 0.3;
      prop('icebox', side, be.v0 - 0.5, false, 1.6, 0.8, 1.3, '#eef2f4');
      if (kind === 'convenience') prop('propane', side + 2.0, be.v0 - 0.5, false, 1.3, 0.8, 1.7, '#e8e8e4');
    }
    if (kind === 'convenience' || kind === 'fastfood' || kind === 'donut' || kind === 'pharmacy' || kind === 'bigbox') for (let pu = out.walk.u0 + 1; pu < out.walk.u1 - 0.5; pu += 2.4) prop('bollard', pu, out.walk.v0 + 0.15, false, 0.2, 0.2, 1.0, '#e3b21c');
    if (geo) {
      const p = world((lu0 + lu1) / 2, 0), st = R.stationAt(geo, p[0], p[1]);
      out.s = st.s;
      out.sU = (lu0 + lu1) / 2;
      // the frontage may run against the road's drawing direction: distances along the road then fall as u rises
      const p2 = world((lu0 + lu1) / 2 + 1, 0);
      out.dir = R.stationAt(geo, p2[0], p2[1]).s >= out.s ? 1 : -1;
      out.side = st.side;
    }
    return out;
  }
  // The lot's paving as outlines for the map
  F.padShapes = function (b) {
    const y = F.pad(b);
    if (!y) return [];
    const box = (u0, u1, v0, v1) => [y.world(u0, v0), y.world(u1, v0), y.world(u1, v1), y.world(u0, v1)];
    const out = [];
    for (const r of y.paved) out.push({ kind: 'lot', polygon: box(r.u0, r.u1, r.v0, r.v1) });
    for (const q of y.polys || []) out.push({ kind: q.k === 'asphalt' ? 'lot' : 'walk', polygon: q.polygon.map((p) => y.world(...p)), holes: (q.holes || []).map((h) => h.map((p) => y.world(...p))) });
    for (const en of y.entries) out.push({ kind: 'lot', polygon: box(en.u0, en.u1, -y.apron, (en.v1 || y.strip) + 0.1) });
    out.push({ kind: 'walk', polygon: box(y.walk.u0, y.walk.u1, y.walk.v0, y.walk.v1) });
    for (const w of y.walks || []) out.push({ kind: 'walk', polygon: box(w.u0, w.u1, w.v0, w.v1) });
    for (const s of y.stalls) out.push({ kind: 'stall', polygon: box(s.u0 + 0.06, s.u1 - 0.06, s.v0, s.v1) });
    for (const s of y.islands || []) out.push({ kind: 'field', color: '#7f9a5c', polygon: box(s.u0, s.u1, s.v0, s.v1) });
    if (y.plan === 'campus' && !y.rest) out.push(...MB.campusPlan.games(b));
    // (a rest area's: the sides of its spaces, its canopies)
    for (const l of y.lines || []) { const x = l.b[0] - l.a[0], z = l.b[1] - l.a[1], n = Math.hypot(x, z) || 1, w = Math.max(0.16, l.w) / 2, q = [(-z / n) * w, (x / n) * w]; out.push({ kind: 'field', color: l.k === 'blue' ? '#4a78c4' : '#d9d9d2', polygon: [[l.a[0] + q[0], l.a[1] + q[1]], [l.b[0] + q[0], l.b[1] + q[1]], [l.b[0] - q[0], l.b[1] - q[1]], [l.a[0] - q[0], l.a[1] - q[1]]].map((p) => y.world(...p)) }); }
    for (const f of y.fuels || []) out.push({ kind: 'prop', color: f.colors.wash, polygon: box(f.canopy[0], f.canopy[2], f.canopy[1], f.canopy[3]) });
    if (y.lane) out.push({ kind: 'lane', polygon: box(y.lane.u - y.lane.w / 2, y.lane.u + y.lane.w / 2, y.lane.v0, y.lane.v1) });
    for (const o of y.props) {
      const hu = (o.along ? o.w : o.len) / 2, hv = (o.along ? o.len : o.w) / 2;
      if (o.t === 'car' || o.t === 'enclosure' || o.t === 'terrace' || o.t === 'table' || o.t === 'picnic' || o.t === 'traps') out.push({ kind: 'prop', color: o.color, polygon: box(o.u - hu, o.u + hu, o.v - hv, o.v + hv) });
    }
    return out;
  };

  V.addLayer({
    id: 'driveways', name: 'Driveways', order: 55,
    draw(ctx) {
      const z = V.cam.zoom;
      if (z < 1.2) return;
      const b = V.bounds(), pad = 60;
      V.worldSpace(ctx);
      for (const bl of D.list('buildings')) {
        const fp = bl.resolved && bl.resolved.footprint;
        if (!fp || !fp.length || fp[0][0] < b[0] - pad || fp[0][0] > b[2] + pad || fp[0][1] < b[1] - pad || fp[0][1] > b[3] + pad) continue;
        for (const sh of [...F.yardShapes(bl), ...F.padShapes(bl)]) {
          ctx.beginPath();
          V.tracePoly(ctx, sh.polygon);
          ctx.closePath();
          for (const h of sh.holes || []) { V.tracePoly(ctx, h); ctx.closePath(); }
          ctx.fillStyle = sh.kind === 'prop' || sh.kind === 'field' ? sh.color : sh.kind === 'pier' ? '#8a6d4b' : sh.kind === 'trailer' ? '#d9d9d4' : sh.kind === 'stall' ? '#6c6f75' : sh.kind === 'walk' ? '#b3b0a8' : sh.kind === 'lot' ? '#63666c' : '#5c5f64';
          ctx.fill('evenodd');
          if (sh.kind === 'trailer' || sh.kind === 'stall' || sh.kind === 'prop' || sh.kind === 'pier') {
            ctx.strokeStyle = sh.kind === 'stall' ? '#d9d9d2' : '#3a3936';
            ctx.lineWidth = 0.8 / z;
            ctx.stroke();
          }
        }
        for (const sh of F.shapes(bl)) {
          ctx.beginPath();
          V.tracePoly(ctx, sh.polygon);
          ctx.closePath();
          ctx.fillStyle = sh.kind === 'drive' ? '#63666c' : '#b3b0a8';
          ctx.fill();
        }
        // a detached garage built with the house (buildings.js r.garage), in its roof colour
        const dg = bl.resolved && bl.resolved.garage;
        if (dg && dg.kind !== 'attached') {
          ctx.beginPath();
          V.tracePoly(ctx, dg.polygon);
          ctx.closePath();
          ctx.fillStyle = bl.resolved.roofColor || '#777';
          ctx.fill();
          ctx.strokeStyle = '#3a3936';
          ctx.lineWidth = 0.9 / z;
          ctx.stroke();
        }
        // porches, carports and garages from the yard options
        const ex = MB.yard ? MB.yard.extras(bl) : null; // (automatic porches too)
        for (const o of ex ? ex.outlines : []) {
          ctx.beginPath();
          V.tracePoly(ctx, o.polygon);
          ctx.closePath();
          ctx.fillStyle = o.kind === 'porch' ? '#d2ccbd' : o.kind === 'garage' ? bl.resolved.roofColor || '#777' : 'rgba(215,215,210,0.75)';
          ctx.fill();
          ctx.strokeStyle = '#3a3936';
          ctx.lineWidth = 0.9 / z;
          ctx.stroke();
        }
      }
      V.screenSpace(ctx);
    },
  });

  // ---- utility poles ---------------------------------------------------------------------

  // Poles along a road: [{x, y, nx, ny, s, lamp, wires, wide, post, jp, i}] where (nx, ny) points
  // from the pole across the road. Ordinary streets get wooden poles down one side carrying wires
  // and a street light on every other one; wide roads get light poles down both sides. A pack with
  // Japanese poles (biome.poles 'jp-concrete') gets tall concrete poles closer together, on the lot
  // edge where the street has no sidewalk, every one of them wired (p.jp; i counts along the street).
  F.polesOn = (seg) => held(seg, 'poles', () => polesOn(seg), R.SEGS) || [];
  function polesOn(seg) {
    const t = R.type(seg);
    if (t.service || t.ring || t.surface === 'dirt' || t.noCars || t.snowShed) return []; // (a snow shed's road: no poles under its roof)
    const g = R.geo(seg), d = R.dims(seg, t);
    const t0 = V.roadTrim(seg, seg.from, g.len) + 5, t1 = V.roadTrim(seg, seg.to, g.len) + 5;
    const usable = g.len - t0 - t1;
    if (usable < 4) return [];
    const wide = d.lanes >= 4 || (t.median || 0) > 0 || !!t.divided;
    // a regional pack with lamps of its own (biome.streetLamps: 'gas' | 'acorn'): on its ordinary
    // streets, cast-iron lamp posts at the kerb down both sides and no wooden poles or wires
    const pack = MB.zones && B ? B.biome(MB.zones.streetPack(seg.id)) || {} : {};
    // (a pack's shopping streets may have their own lamps instead: biome.shopLamps, Tokyo's old low
    // city's lily-of-the-valley lamps, where most of the street's zones are commercial)
    const zs = pack.shopLamps && !wide ? D.list('zones').filter((z) => z.segment === seg.id) : [];
    const shop = zs.length && zs.filter((z) => z.use === 'commercial').length * 2 > zs.length ? pack.shopLamps : null;
    const jp = !wide && !shop && pack.poles === 'jp-concrete';
    const post = !wide && !jp ? shop || pack.streetLamps || null : null;
    const both = wide || !!post, spacing = wide ? 48 : post ? 26 : jp ? 30 : 42;
    const n = Math.max(1, Math.round(usable / spacing));
    // (a pack whose shop streets have arcades over the lots' fronts, Snow Country's gangi: with no
    // sidewalk the lamps stand at the road's edge, clear of the arcade: biome.shopLampKerb)
    const off = d.roadway / 2 + (post ? (d.sidewalk > 0 ? d.verge + 0.45 : shop && pack.shopLampKerb ? 0.15 : 0.9) : d.verge > 0 || seg.walk === 'wide' ? 0.55 : d.sidewalk > 0 ? Math.max(0.3, d.sidewalk - 0.4) : jp ? 0.3 : 1.3);
    const cuts = F.cutsOn(seg.id), shows = fronts.get(seg.id) || [], paths2 = F.pathsOn(seg.id);
    const onGround = MB.levels && MB.levels.groundTest(seg); // none on bridges, in cuts or tunnels
    // nor on another road's asphalt (a ramp running in alongside a highway, say)
    const box = G.bbox(g.poly, off + 2);
    const others = D.list(R.SEGS).filter((o) => o.id !== seg.id && G.boxOverlap(box, R.geo(o).bbox));
    const onRoad = (x, y) => others.some((o) => G.nearestOnPoly(R.geo(o).poly, x, y).d < R.dims(o).roadway / 2 + 0.6);
    // nor under an elevated line's deck (the Tokyo viaduct is 6-8 m up: a pole would go into it);
    // the wires break there and take up again beyond it
    const decks = MB.rail ? D.list('rail.segments').filter((r) => { const rg = MB.rail.geo(r); return rg && G.boxOverlap(box, G.bbox(rg.poly, MB.rail.bedHalf(r) + 3)) && MB.levels && MB.levels.bridgeRuns(r, MB.rail).length; }) : [];
    const underDeck = (x, y) => decks.some((r) => {
      const rg = MB.rail.geo(r), q = G.nearestOnPoly(rg.poly, x, y);
      if (q.d > MB.rail.bedHalf(r) + 2.4) return false;
      const along = rg.cum ? rg.cum[q.i] + q.f * (rg.cum[q.i + 1] - rg.cum[q.i]) : 0;
      return MB.rail.gradeAt(r, along) === 'elevated';
    });
    const out = [];
    for (let i = 0; i < n; i++) {
      const s0 = t0 + (usable * (i + 0.5)) / n, p0 = G.polyAt(g.poly, g.cum, s0);
      // a pole never stands in a driveway: it steps along the street to the nearest clear spot
      const side0 = -p0.ty * 0.34 + p0.tx * 0.94 >= 0 ? 1 : -1;
      const blocked = (q) => cuts.some((c) => (both || c.side === side0) && Math.abs(c.s - q) < (c.r || 2.6)) || shows.some((c) => (both ? n === 1 || c.side === (i % 2 ? -1 : 1) : c.side === side0) && Math.abs(c.s - q) < c.half) || (decks.length && (() => { const pq = G.polyAt(g.poly, g.cum, q); return underDeck(pq.x, pq.y) || underDeck(pq.x - pq.ty * off, pq.y + pq.tx * off) || underDeck(pq.x + pq.ty * off, pq.y - pq.tx * off); })());
      // (nor in a home's front walk, where there is anywhere else for it)
      const inWalk = (q) => paths2.some((c) => (both ? n === 1 || c.side === (i % 2 ? -1 : 1) : c.side === side0) && Math.abs(c.s - q) < c.half);
      let s = s0;
      for (let k = 1; k <= 26 && (blocked(s) || inWalk(s)); k++) s = U.clamp(s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.9, t0, g.len - t1);
      // (a lamp hemmed in: the driveways across the street are not in its way)
      const own = (q) => cuts.some((c) => c.side === (i % 2 ? -1 : 1) && Math.abs(c.s - q) < 2) || shows.some((c) => c.side === (i % 2 ? -1 : 1) && Math.abs(c.s - q) < c.half);
      let set = false; if (both && n > 1 && !decks.length && (blocked(s) || inWalk(s))) for (let k = 0; k <= 26 && !set; k++) { const q = U.clamp(s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.9, t0, g.len - t1); if (!own(q) && !inWalk(q)) { s = q; set = true; } }
      if (!set && (blocked(s) || inWalk(s))) s = s0;
      for (let k = 1; k <= 14 && !set && blocked(s); k++) s = U.clamp(s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5, t0, g.len - t1);
      if ((!set && blocked(s)) || (onGround && !onGround(s))) continue;
      const p = G.polyAt(g.poly, g.cum, s);
      // one side of the street for the whole neighbourhood, whichever way a segment was drawn
      const pick = -p.ty * 0.34 + p.tx * 0.94 >= 0 ? 1 : -1;
      for (const side of both ? [1, -1] : [pick]) {
        if (both && side < 0 && n > 1 && i % 2 === 0) continue; // staggered down a wide road
        if (both && side > 0 && n > 1 && i % 2 === 1) continue;
        const nx = -p.ty * side, ny = p.tx * side;
        if (others.length && onRoad(p.x + nx * off, p.y + ny * off)) continue;
        out.push({ x: p.x + nx * off, y: p.y + ny * off, nx: -nx, ny: -ny, s, lamp: both || i % 2 === 0, wires: !both, wide, post, jp, i });
      }
    }
    // (view3d strings no wire to a pole across a deck from the one before: p.breakBefore)
    if (decks.length) for (let i = 1; i < out.length; i++) {
      const a = out[i - 1], b = out[i];
      for (let u = 0.1; u < 0.95; u += 0.1) if (underDeck(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u)) { b.breakBefore = true; break; }
    }
    return out;
  };
  // Snow Country's arrow poles (biome.arrowPoles): at the road's edge every 30 m or so down both
  // sides, staggered, on the streets that are not shopping streets; never in a driveway, at a pole
  // or a street tree. [{x, y, nx, ny (to the road), s, side}]
  const arrowCache = new Map();
  F.arrowPolesOn = (seg) => held(seg, 'arrows', () => arrowPolesOn(seg), R.SEGS) || [];
  function arrowPolesOn(seg) {
    const t = R.type(seg);
    if (t.service || t.ring || t.noCars || t.arcade || t.snowShed) return [];
    const pack = MB.zones && B ? B.biome(MB.zones.streetPack(seg.id)) || {} : {};
    if (!pack.arrowPoles) return [];
    const d = R.dims(seg, t), g = R.geo(seg);
    const zs = D.list('zones').filter((z) => z.segment === seg.id);
    const sig = version + '|' + zver + '|' + d.roadway + '|' + d.sidewalk + '|' + (pack.id || '') + '|' + zs.map((z) => z.use + z.density + z.side).join(',');
    const c = arrowCache.get(seg.id);
    if (c && c.g === g && c.sig === sig) return c.out;
    const out = [];
    if (!(zs.length && zs.filter((z) => z.use === 'commercial').length * 2 > zs.length)) {
      const t0 = V.roadTrim(seg, seg.from, g.len) + 6, t1 = g.len - (V.roadTrim(seg, seg.to, g.len) + 6);
      const cuts = F.cutsOn(seg.id), poles = F.polesOn(seg), trees = MB.treegen && MB.treegen.forSeg ? MB.treegen.forSeg(seg) : [];
      const off = d.roadway / 2 + (d.sidewalk > 0 || d.verge > 0 ? 0.25 : 0.3);
      const onGround = MB.levels && MB.levels.groundTest(seg);
      let i = 0;
      for (let s0 = t0 + 8; s0 < t1; s0 += 15, i++) {
        const side = i % 2 ? -1 : 1;
        let s = s0, ok = false;
        for (let k = 0; k < 8 && !ok; k++) {
          s = s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.2;
          if (s < t0 || s > t1 || (onGround && !onGround(s))) continue;
          const p = G.polyAt(g.poly, g.cum, s), nx = -p.ty * side, ny = p.tx * side, x = p.x + nx * off, y = p.y + ny * off;
          if (cuts.some((q) => q.side === side && Math.abs(q.s - s) < (q.r || 3))) continue;
          if (poles.some((q) => Math.hypot(q.x - x, q.y - y) < 1.6) || trees.some((q) => Math.hypot(q.x - x, q.y - y) < 1.4)) continue;
          out.push({ x, y, nx: -nx, ny: -ny, s, side, h: d.roadway > 8 ? 5 : 4.2 });
          ok = true;
        }
      }
    }
    arrowCache.set(seg.id, { g, sig, out });
    return out;
  };
  // Snow Country's snow fences (fubuki-saku, SNOW_FENCE_PACKS, a pack-id set): along the open side
  // of a country road, the side facing the winter wind off the Japan Sea (the north-west; none
  // where the road itself runs that way), 3 m out past the road's edge: tall steel posts every 4 m
  // carrying louvred boards from 1.2 m up, the gap under them letting the wind sweep the road clear.
  // Only where that side has no zone and no lot within 6 m, broken at driveways, other roads and
  // water, and at the junctions. [{n: [nx, ny] (to the road), posts: [[x, y], ...]}] (runs of 3+ posts)
  const SNOW_FENCE_PACKS = new Set(['rj-snow']);
  const fenceCache = new Map();
  F.snowFencesOn = (seg) => held(seg, 'snow', () => snowFencesOn(seg), R.SEGS) || [];
  function snowFencesOn(seg) {
    const t = R.type(seg);
    if (t.service || t.ring || t.noCars || t.arcade || t.snowShed || t.rail) return [];
    const pack = MB.zones ? MB.zones.streetPack(seg.id) : null;
    if (!SNOW_FENCE_PACKS.has(pack)) return [];
    const d = R.dims(seg, t), g = R.geo(seg);
    const zs = D.list('zones').filter((z) => z.segment === seg.id);
    const sig = version + '|' + zver + '|' + D.list('lots').length + '|' + D.list(R.SEGS).length + '|' + zs.map((z) => z.side).join(',');
    const c = fenceCache.get(seg.id);
    if (c && c.g === g && c.sig === sig) return c.out;
    const out = [];
    // the windward side: its outward normal toward the north-west
    const mid = G.polyAt(g.poly, g.cum, g.len / 2), nw = [-Math.SQRT1_2, Math.SQRT1_2], dt = -mid.ty * nw[0] + mid.tx * nw[1];
    const side = dt > 0.35 ? 1 : dt < -0.35 ? -1 : 0;
    if (side && !zs.some((z) => z.side === side) && g.len > 40) {
      const off = d.roadway / 2 + (d.sidewalk || 0) + (d.verge || 0) + 3;
      const t0 = V.roadTrim(seg, seg.from, g.len) + 8, t1 = g.len - (V.roadTrim(seg, seg.to, g.len) + 8);
      const cuts = F.cutsOn(seg.id), lots = D.list('lots'), segs = D.list(R.SEGS).filter((o) => o.id !== seg.id);
      const lb = lots.map((l) => ({ l, bb: G.bbox(l.polygon) }));
      const near = (x, y) => lb.some(({ l, bb }) => x > bb[0] - 6 && x < bb[2] + 6 && y > bb[1] - 6 && y < bb[3] + 6 && (G.pointInPoly(l.polygon, x, y) || G.nearestOnPoly([...l.polygon, l.polygon[0]], x, y).d < 6));
      const onRoad = (x, y) => segs.some((o) => { const og = R.geo(o), bb = og.bbox; if (x < bb[0] - 15 || x > bb[2] + 15 || y < bb[1] - 15 || y > bb[3] + 15) return false; return G.nearestOnPoly(og.poly, x, y).d < R.dims(o).total / 2 + 3; });
      const wet = (x, y) => (MB.treegen && MB.treegen.wet ? MB.treegen.wet(x, y) : false);
      let run = [];
      const flush = () => { if (run.length >= 3) out.push({ n: run.n, posts: run.slice() }); run = []; };
      for (let s = t0; s <= t1; s += 4) {
        const p = G.polyAt(g.poly, g.cum, s), nx = -p.ty * side, ny = p.tx * side, x = p.x + nx * off, y = p.y + ny * off;
        if (cuts.some((q) => q.side === side && Math.abs(q.s - s) < (q.r || 4)) || near(x, y) || onRoad(x, y) || wet(x, y)) { flush(); continue; }
        if (!run.length) run.n = [-nx, -ny];
        run.push([x, y]);
      }
      flush();
    }
    fenceCache.set(seg.id, { g, sig, out });
    return out;
  };
  // American street furniture (US_CLOSE_DETAIL_PLAN.md phase B): what stands on a sidewalk in any
  // pack that is not Japanese. [{k, x, y, nx, ny, s, side, i}], (nx, ny) pointing from the piece
  // to the road. k:
  //   'hydrant'  at the kerb near each corner, then every ~100 m, alternating sides (any street
  //              with a sidewalk or a grass strip);
  //   'trash'    a can at the kerb end of each corner of a shopping or office side;
  //   'newsbox'  a cluster of two to four boxes at one corner of a shopping side (n, seed: their
  //              colours), their fronts to the sidewalk;
  //   'mailbox'  a blue collection box at the other corner of some shopping sides;
  //   'meter'    parking meters every 6.5 m along the kerb of a shopping side with parking;
  //   'postbox'  a house's own mailbox on a post at the kerb beside its drive, in the packs whose
  //              mail comes to the kerb (KERB_MAIL; style, seed: its look: 'wood', 'steel', 'rural',
  //              or in the Midwest some 'lamp', a lamp post with the box on its arm).
  // Nothing in a driveway, at a utility pole, a lamp post or a street tree, on a bridge, under a
  // monorail station or on another road's carriageway.
  const propCache = new Map();
  // New Orleans' iron gallery columns along the kerbs, from the 3D view's own layout of them (view3d.js
  // V3.galleryPosts); worked out again when a building changes
  let galleryPts = null, galleryGen = 0;
  const galleryPosts = () => {
    if (galleryPts) return galleryPts;
    galleryGen++;
    const V3 = MB.view3d;
    galleryPts = V3 && V3.galleryPosts ? D.list('buildings').flatMap((b) => V3.galleryPosts(b)) : [];
    return galleryPts;
  };
  F.streetPropsOn = (seg) => held(seg, 'props', () => streetPropsOn(seg), R.SEGS) || [];
  function streetPropsOn(seg) {
    const t = R.type(seg);
    if (t.service || t.ring || t.surface === 'dirt' || t.noCars) return [];
    const pack = MB.zones && B ? B.biome(MB.zones.streetPack(seg.id)) || {} : {};
    if (B && B.leftHandPack && B.leftHandPack(pack)) return []; // (the Japanese packs have their own)
    const d = R.dims(seg, t);
    if (!(d.sidewalk > 0 || d.verge > 0)) return [];
    const g = R.geo(seg);
    const zs = D.list('zones').filter((z) => z.segment === seg.id);
    galleryPosts();
    const sig = version + '|' + zver + '|' + galleryGen + '|' + d.roadway + '|' + d.sidewalk + '|' + d.verge + '|' + (pack.id || '') + '|' + zs.map((z) => z.use + z.side + (z.from || 0) + (z.to || 1)).join(',');
    const c = propCache.get(seg.id);
    if (c && c.g === g && c.t === t && c.sig === sig) return c.out;
    const out = streetProps(seg, t, d, g, zs, pack.id || '');
    propCache.set(seg.id, { g, t, sig, out });
    return out;
  };
  // The fixtures in a kerbed street's roadway (REGION_PACK_GUIDE.md 8b): a storm drain inlet in the
  // gutter at each end of the block on both sides (its grate in the gutter, its throat in the kerb),
  // off any curb cut, and a manhole cover down the middle of a lane every 40-60 m.
  // [{k: 'drain' | 'manhole', x, y, nx, ny (to the kerb), tx, ty}]
  const fixCache = new Map();
  F.roadFixturesOn = (seg) => held(seg, 'fixtures', () => roadFixturesOn(seg), R.SEGS) || [];
  function roadFixturesOn(seg) {
    const t = R.type(seg);
    if (t.service || t.ring || t.surface === 'dirt' || t.noCars || t.arcade) return [];
    const d = R.dims(seg, t);
    if (!(d.sidewalk > 0 || d.verge > 0) || d.roadway < 5) return [];
    const g = R.geo(seg), sig = version + '|' + d.roadway;
    const c = fixCache.get(seg.id);
    if (c && c.g === g && c.sig === sig) return c.out;
    const out = [], kerb = d.roadway / 2, rng = U.mulberry32(B.hash('road-fixtures|' + seg.id));
    // (past the corner's curb return: the corner props' start, plus a little)
    const t0 = V.roadTrim(seg, seg.from, g.len) + 4.5, t1 = g.len - (V.roadTrim(seg, seg.to, g.len) + 4.5);
    if (t1 - t0 > 6) {
      const cuts = F.cutsOn(seg.id);
      const at = (s, side, off) => { const p = G.polyAt(g.poly, g.cum, s), nx = -p.ty * side, ny = p.tx * side; return { x: p.x + nx * off, y: p.y + ny * off, nx, ny, tx: p.tx, ty: p.ty }; };
      for (const side of [1, -1]) for (const [s0, dir] of [[t0, 1], [t1, -1]]) {
        let s = s0;
        // (first past where the street beside it at a sharp fork still covers its kerb)
        const beside = R.segsAt(dir > 0 ? seg.from : seg.to).filter((o) => o.id !== seg.id), covered = (v) => { const q = at(v, side, kerb + 0.3); return beside.some((o) => G.nearestOnPoly(R.geo(o).poly, q.x, q.y).d < R.dims(o).roadway / 2 + 0.2); };
        while (covered(s) && s > t0 - 1 && s < t1 + 1) s += dir * 0.8;
        if (s < t0 - 0.01 || s > t1 + 0.01) continue;
        const s1 = s;
        while (cuts.some((q) => q.side === side && Math.abs(q.s - s) < (q.r || 3)) && Math.abs(s - s1) < 12) s += dir * 0.8;
        if (cuts.some((q) => q.side === side && Math.abs(q.s - s) < (q.r || 3))) continue;
        out.push(Object.assign({ k: 'drain', s, side }, at(s, side, kerb - 0.32)));
      }
      const lanes = Math.max(1, Math.round(d.roadway / 3.4)), lw = d.roadway / lanes;
      for (let s = t0 + 12 + rng() * 15; s < t1 - 8; s += 40 + rng() * 20) {
        const li = Math.floor(rng() * lanes), off = -kerb + lw * (li + 0.5);
        out.push(Object.assign({ k: 'manhole', s, side: 1, rot: rng() * Math.PI }, at(s, 1, off)));
      }
    }
    fixCache.set(seg.id, { g, sig, out });
    return out;
  };
  // a hydrant's paint by city: [body, bonnet and caps] (red with a white top, nationwide)
  const HYDRANT = [[/^nyc-/, 0x8f9498, 0x2c3a2e], [/^sf-/, 0xe8e4d8, 0x3a6ab8], [/^(la-|sd-|lv-|hnl-|desert-)/, 0xe0b62a, 0xe0b62a], [/^chi-/, 0xc23a2c, 0xe0b62a], [/^dc-/, 0xc23a2c, 0xa8aaa6]];
  // snow country (Jackson): a marker rod on every hydrant so the plough finds it, and bear-proof cans
  const SNOW_RE = /^jh-/;
  const BIKE_RE = /^(pacific-northwest|dense-downtown|sf-|chi-|bos-|dc-)/; // (packs with bike racks on the shopping walks)
  const PLANTER_RE = /^(dense-downtown|dc-downtown|dc-federal)/; // (packs with planters on the wide walks)
  // where the mail carrier drives the route and each house has its own box at the kerb (the older
  // cities' houses take it through a slot in the door or a box on the porch)
  const KERB_MAIL = /^(suburban-midwest|southern-gulf|desert-southwest|pacific-northwest|coastal-new-england|northeast-colonial|lv-valley|jh-valley|jh-village|rural-)/;
  function streetProps(seg, t, d, g, zs, packId) {
    const hyd = (HYDRANT.find(([re]) => re.test(packId)) || [0, 0xc0302a, 0xece8e0]).slice(1), snow = SNOW_RE.test(packId), hitchRails = !!(B.biome(packId) || {}).hitchRails;
    const t0 = V.roadTrim(seg, seg.from, g.len) + 3.5, t1 = g.len - (V.roadTrim(seg, seg.to, g.len) + 3.5);
    if (t1 - t0 < 4) return [];
    const rng = U.mulberry32(B.hash('street-props|' + seg.id));
    const kerb = d.roadway / 2, walkIn = kerb + d.verge; // (the sidewalk starts at walkIn)
    const shopSide = (side) => {
      const own = zs.filter((z) => z.side === side);
      return own.length > 0 && own.filter((z) => z.use === 'commercial' || z.use === 'office').length * 2 >= own.length;
    };
    const cuts = F.cutsOn(seg.id);
    const poles = F.polesOn(seg), trees = MB.treegen && MB.treegen.forSeg ? MB.treegen.forSeg(seg) : [];
    const onGround = MB.levels && MB.levels.groundTest(seg);
    const box = G.bbox(g.poly, d.total / 2 + 2);
    const others = D.list(R.SEGS).filter((o) => o.id !== seg.id && G.boxOverlap(box, R.geo(o).bbox));
    const onRoad = (x, y) => others.some((o) => G.nearestOnPoly(R.geo(o).poly, x, y).d < R.dims(o).roadway / 2 + 0.8);
    const monoKeep = MB.rail && MB.rail.monorailStation ? D.list('rail.stations').map((st) => MB.rail.monorailStation(st)).filter(Boolean).flatMap((L) => L.keepOut) : [];
    const cols = galleryPosts().filter((q) => q[0] > box[0] && q[0] < box[2] && q[1] > box[1] && q[1] < box[3]);
    const corner = F.cornerPropsOn(seg.id);
    const out = [];
    // a spot at s on a side, off metres from the centre line, if it is clear (r: the piece's reach)
    const place = (k, s, side, off, r, extra) => {
      if (s < t0 || s > t1) return null;
      if (cuts.some((c) => c.side === side && Math.abs(c.s - s) < (c.r || 2.4) + r)) return null;
      if (onGround && !onGround(s)) return null;
      const p = G.polyAt(g.poly, g.cum, s), nx = -p.ty * side, ny = p.tx * side, x = p.x + nx * off, y = p.y + ny * off;
      if (poles.some((q) => Math.hypot(q.x - x, q.y - y) < 0.7 + r)) return null;
      if (trees.some((q) => Math.hypot(q.x - x, q.y - y) < 1.0 + r)) return null; // (and its tree pit)
      if (cols.some((q) => Math.hypot(q[0] - x, q[1] - y) < 0.5 + r)) return null;
      if (out.some((q) => Math.hypot(q.x - x, q.y - y) < (q.r || 0.3) + r + 0.15)) return null;
      if (others.length && onRoad(x, y)) return null;
      if (monoKeep.some((pg) => G.pointInPoly(pg, x, y))) return null;
      if (corner.some((q) => Math.hypot(q.x - x, q.y - y) < (q.r || 0.3) + r + 0.2)) return null; // (the signals and signs at the corners)
      const o = Object.assign({ k, x, y, nx: -nx, ny: -ny, s, side, r, tx: p.tx * side, ty: p.ty * side }, extra || {});
      out.push(o);
      return o;
    };
    // slid along the street (by up to `reach` metres, away from the corner) to the nearest clear spot
    const slide = (k, s, side, off, r, dir, reach, extra) => {
      for (let j = 0; j <= reach; j += 0.6) { const o = place(k, s + dir * j, side, off, r, extra); if (o) return o; }
      return null;
    };
    const hydOff = kerb + (d.verge > 0 ? Math.min(0.7, d.verge * 0.5) : 0.55);
    const binOff = walkIn + (d.verge > 0 ? 0.45 : 0.6);
    // the hydrants: one at a corner, then down the street every ~100 m, side to side
    const side0 = rng() < 0.5 ? 1 : -1, nH = Math.max(1, Math.round((t1 - t0) / 100));
    for (let i = 0; i < nH; i++) {
      const s = nH === 1 ? t0 + 1.5 : t0 + 1.5 + ((t1 - t0 - 3) * i) / (nH - 1);
      slide('hydrant', s, i % 2 ? -side0 : side0, hydOff, 0.3, i === nH - 1 && nH > 1 ? -1 : 1, 12, snow ? { body: hyd[0], cap: hyd[1], flag: true } : { body: hyd[0], cap: hyd[1] });
    }
    // each house's mailbox on its post at the kerb, just past the far side of its drive's curb cut
    // (or the near side, if that is taken), its door to the road
    if (KERB_MAIL.test(packId)) {
      const mo = F.mouthsOn(seg.id), r = 0.28, off = kerb + (d.verge > 0 ? Math.min(0.45, d.verge * 0.4) : 0.4);
      for (const c of cuts) {
        if (!c.house) continue;
        const m = mo.find((q) => q.side === c.side && q.s0 - 0.1 <= c.s && q.s1 + 0.1 >= c.s);
        const hi = Math.max(m ? m.s1 + 0.6 + r : 0, c.s + 2.5 + r), lo = Math.min(m ? m.s0 - 0.6 - r : Infinity, c.s - 2.5 - r);
        const h = B.hash('postbox|' + seg.id + '|' + Math.round(c.s * 10));
        const extra = { seed: h, style: /^(rural-|jh-)/.test(packId) ? 'rural' : /^suburban-midwest/.test(packId) && (h >> 5) % 4 === 0 ? 'lamp' : (h >> 3) % 3 === 0 ? 'steel' : 'wood' };
        if (!place('postbox', (h & 1 ? hi : lo), c.side, off, r, extra)) place('postbox', (h & 1 ? lo : hi), c.side, off, r, extra);
      }
    }
    for (const side of [1, -1]) {
      if (!shopSide(side)) continue;
      // a can at each corner
      slide('trash', t0 + 0.6, side, binOff, snow ? 0.5 : 0.33, 1, 10, snow ? { bear: true } : null);
      slide('trash', t1 - 0.6, side, binOff, snow ? 0.5 : 0.33, -1, 10, snow ? { bear: true } : null);
      // the newspaper boxes at one corner, the mailbox at the other
      const lo = rng() < 0.5, n = 2 + Math.floor(rng() * 3);
      // (at the other corner if this one is crowded)
      const nseed = Math.floor(rng() * 1e6);
      if (t1 - t0 > 16 && !slide('newsbox', lo ? t0 + 3.2 : t1 - 3.2, side, binOff + 0.05, 0.3 + n * 0.27, lo ? 1 : -1, 14, { n, seed: nseed })) slide('newsbox', lo ? t1 - 3.2 : t0 + 3.2, side, binOff + 0.05, 0.3 + n * 0.27, lo ? -1 : 1, 14, { n, seed: nseed });
      if (t1 - t0 > 24 && rng() < 0.6) slide('mailbox', lo ? t1 - 3.4 : t0 + 3.4, side, binOff, 0.36, lo ? -1 : 1, 8);
      // a bus stop on a wide shopping street, one side of the block or the other: the stop's sign on
      // its pole at the kerb and a glass shelter with a bench behind it, open to the kerb (it stands
      // on the walk's kerb half, its back to the shops; one where the walk is wide enough)
      if (d.roadway >= 10 && t1 - t0 > 40 && (B.hash('bus|' + seg.id) + (side > 0 ? 0 : 1)) % 2 === 0) {
        const shelter = d.sidewalk >= 3.0;
        slide('busstop', t1 - 12, side, walkIn + (shelter ? 0.95 : 0.4), shelter ? 1.7 : 0.4, -1, 10, { shelter, route: 1 + (B.hash('route|' + seg.id) % 89) });
      }
      // a bench on the walk mid-block (REGION_PACK_GUIDE.md 8b: it faces the walk and the shops,
      // its back to the kerb)
      if (t1 - t0 > 30 && rng() < 0.7) slide('bench', (t0 + t1) / 2 + (rng() - 0.5) * 8, side, walkIn + 0.55, 1.0, rng() < 0.5 ? 1 : -1, 10, null);
      // a hitching rail along the kerb every block or so (biome.hitchRails: Jackson's town square),
      // set before the meters so they make room for it
      if (hitchRails && t1 - t0 > 14) for (let s = t0 + 8 + rng() * 4; s < t1 - 6; s += 22 + rng() * 10) slide('hitch', s, side, kerb + 0.6, 1.5, 1, 4, null);
      // a ski rack on the walk in the ski village (Jackson's village), one a block: an A-frame of
      // timber with skis leaned both sides
      if (/^jh-village/.test(packId) && t1 - t0 > 20 && rng() < 0.85) slide('skirack', t0 + (t1 - t0) * (0.3 + rng() * 0.4), side, walkIn + 0.65, 1.4, rng() < 0.5 ? 1 : -1, 10, { seed: Math.floor(rng() * 1e6) });
      // a bike rack on the walk (the Northwest's, the downtowns'): three steel staples square to
      // the kerb, one block in two or so
      if (BIKE_RE.test(packId) && d.sidewalk >= 1.8 && t1 - t0 > 24 && rng() < 0.6) slide('bikerack', t0 + (t1 - t0) * (0.2 + rng() * 0.6), side, walkIn + d.sidewalk / 2, 1.3, rng() < 0.5 ? 1 : -1, 10, { n: 2 + Math.floor(rng() * 3), seed: Math.floor(rng() * 1e6) });
      // planters on the wide downtown walks (the generic downtown's precast troughs, DC's round
      // stone bowls on the avenues and the security planters before the federal fronts): on the
      // kerb half of a walk 2.4 m or wider with no grass verge, one every 16-20 m or so
      if (PLANTER_RE.test(packId) && d.sidewalk >= 2.4 && d.verge < 0.5 && t1 - t0 > 26 && rng() < 0.75) {
        const style = /^dc-federal/.test(packId) ? 'security' : /^dc-/.test(packId) ? 'bowl' : 'trough', pseed = Math.floor(rng() * 1e6);
        let i = 0;
        for (let s = t0 + 7 + rng() * 4; s < t1 - 7 && i < 4; s += 16 + rng() * 5, i++) slide('planter', s, side, walkIn + 0.7, style === 'bowl' ? 0.6 : 1.0, rng() < 0.5 ? 1 : -1, 5, { style, seed: pseed + i * 17 });
      }
      // meters along the kerb where cars park on this side
      // (both sides: with parking down one only, which side it is turns on the way traffic keeps)
      if (d.parkSides === 2 && d.parkStyle === 'parallel' && t1 - t0 > 20) {
        let i = 0;
        for (let s = t0 + 7; s < t1 - 7; s += 6.5) place('meter', s, side, kerb + 0.42, 0.14, { i: i++ });
      }
    }
    // New York: the night's rubbish out at the kerb, black and clear bags heaped in front of every
    // few buildings (both sides of any street with buildings on it)
    if (/^nyc-/.test(packId)) for (const side of [1, -1]) {
      if (!zs.some((z) => z.side === side && z.use !== 'industrial')) continue;
      for (let s = t0 + 9 + rng() * 6; s < t1 - 6; s += 16 + rng() * 14) {
        const n = 3 + Math.floor(rng() * 5);
        slide('bags', s, side, binOff + 0.1, 0.45 + n * 0.08, 1, 6, { n, seed: Math.floor(rng() * 1e6) });
      }
    }
    return out;
  }
  // Ishiganto (Okinawa): where a street ends at a T, a small inscribed stone set in the wall or the
  // lot's edge across the road from it, facing straight down the street that ends there (spirits
  // travel in straight lines and break on it). Only where the stem street's pack has
  // biome.ishiganto. [{x, y, nx, ny}], (nx, ny) the way its face looks.
  F.ishiganto = function () {
    const out = [];
    for (const nd of D.list(R.NODES)) {
      const arms = R.junction(nd.id);
      if (arms.length !== 3) continue;
      const stem = arms.filter((a) => !a.partner);
      if (stem.length !== 1) continue;
      const st = stem[0], thru = arms.find((a) => a.partner);
      const pack = MB.zones && B ? B.biome(MB.zones.streetPack(st.seg.id)) || {} : {};
      if (!pack.ishiganto || R.type(st.seg).noCars) continue;
      const dm = R.dims(thru.seg), off = dm.roadway / 2 + (dm.sidewalk || 0) + (dm.verge || 0) + 0.12;
      out.push({ x: nd.x - st.dir[0] * off, y: nd.y - st.dir[1] * off, nx: st.dir[0], ny: st.dir[1], node: nd.id });
    }
    return out;
  };

  // ---- intersections (US_PACK_DETAIL_AUDIT.md, shared 1) -------------------------------------------
  // What stands at an American street corner: traffic signals, stop signs and the street-name blades.
  // Nothing is stored; it follows from the road classes meeting at each junction:
  //   two or more arms a collector or bigger                 -> signals on every approach;
  //   a small street meeting a bigger one                    -> a stop sign on the small one;
  //   small streets only: four or more arms -> all-way stop (the West: two-way, the longer street
  //   through); a T -> a stop sign on the stem.
  // Manhattan and the brownstone blocks signal every crossing. Items (each carries `node`, `seg`):
  //   {k: 'tsig', style, x, y (the pole's foot), nx, ny (the arm's reach, over the road), tx, ty (the
  //    way the heads face: at the traffic coming), arm (m), heads: [m along the arm], name, pole,
  //    head, blade, letter}      a signal pole (style 'mast' | 'nyc' | 'post');
  //   {k: 'tspan', x, y, a, b (the two poles), heads: [{x, y, fx, fy}], pole, head}  a span wire
  //    over the junction between two wooden poles at opposite corners, a head to each approach;
  //   {k: 'stop', x, y, tx, ty (the face's way), nx, ny, allway, names: [] | [a, b], blade, letter};
  //   {k: 'finger', x, y, boards: [{dx, dy (the way it points), name, mi}]}  a New England fingerpost.
  // A signal or stop pole stands at the kerb on the right of the traffic it serves: a signal at the
  // far side of the junction (over the lanes leaving it), a stop sign at the near side.
  const SIG_STYLE = [[/^nyc-/, 'nyc'], [/^(la-|sd-|lv-|hnl-|desert-|pacific-)/, 'mast'], [/^(southern-gulf|nola-|suburban-midwest|rural-|chi-bungalow)/, 'span']];
  // paint: [pole, head housing, blade, blade lettering]
  const SIG_PAINT = [[/^jh-/, 0x4a3a2c, 0x2a2c2e, 0x5a3e28, 0xf0e8d8], [/^(bos-|dc-|northeast-colonial|coastal-|classic-)/, 0x1e2022, 0x1e2022, 0x1f5a3a, 0xf4f2ea], [/^nyc-/, 0x6a6e70, 0x2a2c2e, 0x1f6a3e, 0xf4f2ea], [/^(southern-gulf|nola-|suburban-midwest|rural-|chi-bungalow)/, 0x5a4a3a, 0xd8b02a, 0x1f6a3e, 0xf4f2ea]];
  const FINGER_RE = /^(coastal-new-england|northeast-colonial)/;
  const FINGER_A = ['ASH', 'BIRCH', 'FOX', 'HAWK', 'HOLLY', 'RED', 'STONE', 'WILLOW', 'OAK', 'BRIAR', 'ELM', 'HEMLOCK'], FINGER_B = ['FIELD', 'BURY', 'BROOK', 'HAVEN', 'MERE', 'WICK', 'FORD', 'LEIGH', 'COMB', 'HOLLOW'];
  const SIG_DEFAULT = [0x8a8e92, 0x2a2c2e, 0x1f6a3e, 0xf4f2ea];
  const BOS_BLADE = [0x1f4a8a, 0xf4f2ea];
  const roadRank = (seg) => {
    const t = R.type(seg);
    if (t.service || t.ring || t.surface === 'dirt' || t.noCars) return -1; // (not an arm: an alley, a lane)
    if (t.ramp || t.divided || (t.speedLimitMph || 25) >= 50) return 9; // a highway: no corner furniture
    if (seg.roadType === 'avenue' || seg.roadType === 'neutral-ground' || (t.speedLimitMph || 25) >= 35 || (t.lanes || 2) >= 4) return 2;
    if (seg.roadType === 'collector-road' || (t.speedLimitMph || 25) >= 30) return 1;
    return 0;
  };
  // a name for a street's signs: its own, else one made up from the street's id (never stored)
  const NAME_BASE = ['OAK', 'MAPLE', 'ELM', 'CEDAR', 'PINE', 'WALNUT', 'CHESTNUT', 'HIGH', 'CHURCH', 'MILL', 'PARK', 'LAKE', 'HILL', 'WASHINGTON', 'LINCOLN', 'JEFFERSON', 'FRANKLIN', 'MADISON', 'GRANT', 'UNION', 'SPRING', 'WATER', 'BRIDGE', 'MARKET', 'LOCUST', 'SCHOOL', 'PROSPECT', 'GROVE', 'WILLOW', 'CHERRY'];
  const NAME_REGION = [[/^(la-|sd-|lv-|desert-)/, ['PALM', 'VISTA', 'MESA', 'SIERRA', 'CANYON', 'LOMA', 'ALTA', 'DEL MAR', 'SUNRISE', 'ROSA']], [/^hnl-/, ['KAMEA', 'LANAI', 'MAKANI', 'PUALI', 'LOKELE', 'NALU']], [/^(southern-gulf|nola-)/, ['MAGNOLIA', 'PECAN', 'CYPRESS', 'BAYOU', 'CONTI', 'LAUREL']], [/^jh-/, ['ELK', 'ASPEN', 'ANTLER', 'BRONCO', 'SAGE', 'COTTONWOOD']], [/^pacific-/, ['FIR', 'ALDER', 'HEMLOCK', 'CASCADE', 'SPRUCE', 'RAINIER']]];
  const ORD = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH');
  const signNames = new Map();
  let namesVer = -1;
  F.signName = function (seg) {
    if (seg.name) return String(seg.name).toUpperCase().slice(0, 22);
    if (namesVer !== version) { signNames.clear(); namesVer = version; }
    if (signNames.has(seg.id)) return signNames.get(seg.id);
    const chain = MB.names && MB.names.street ? MB.names.street(seg) : [seg];
    const key = chain.map((s) => s.id).sort()[0], h = B.hash('sign-name|' + key) >>> 0;
    const pack = MB.zones && B ? B.biome(MB.zones.streetPack(seg.id)) || {} : {}, pid = pack.id || '';
    const rank = roadRank(seg);
    let name;
    if (/^nyc-(manhattan|brownstone)/.test(pid)) name = rank >= 2 ? ORD(1 + (h % 11)) + ' AV' : (h & 1 ? 'W ' : 'E ') + (10 + (h % 110)) + ' ST';
    else {
      const reg = NAME_REGION.find(([re]) => re.test(pid)), pool = reg && h % 3 ? reg[1] : NAME_BASE;
      const base = pool[(h >>> 3) % pool.length];
      name = base + ' ' + (seg.roadType === 'neutral-ground' ? 'BLVD' : rank >= 2 ? 'AVE' : rank === 1 ? ((h >>> 7) & 1 ? 'RD' : 'AVE') : ((h >>> 9) % 5 ? 'ST' : 'PL'));
    }
    for (const s of chain) signNames.set(s.id, name);
    return name;
  };
  let cornerCache = null, cornerKey = '';
  F.cornerProps = function () {
    const key = version + '|' + zver + '|' + galleryGen + '|' + bver;
    if (cornerCache && cornerKey === key) return cornerCache;
    galleryPosts();
    const all = [], bySeg = new Map();
    for (const nd of D.list(R.NODES)) for (const o of held(nd, 'corner', () => cornersAt(nd), R.NODES) || []) {
      all.push(o);
      if (!bySeg.has(o.seg)) bySeg.set(o.seg, []);
      bySeg.get(o.seg).push(o);
    }
    cornerCache = { all, bySeg };
    cornerKey = key;
    return cornerCache;
  };
  F.cornerPropsOn = (segId) => F.cornerProps().bySeg.get(segId) || [];
  function cornersAt(nd) {
    const arms = R.junction(nd.id).filter((a) => roadRank(a.seg) >= 0);
    if (arms.length < 3 || arms.some((a) => roadRank(a.seg) > 2)) return [];
    if (R.node(nd.id) && R.node(nd.id).roundabout) return [];
    const top = arms.reduce((m, a) => (roadRank(a.seg) > roadRank(m.seg) ? a : m), arms[0]);
    const pack = MB.zones && B ? B.biome(MB.zones.streetPack(top.seg.id)) || {} : {}, pid = pack.id || '';
    if (B.leftHandPack && B.leftHandPack(pack)) return []; // (Japan keeps its own corners)
    if (!arms.every((a) => { const d = R.dims(a.seg); return d.sidewalk > 0 || d.verge > 0; })) return [];
    const ranks = arms.map((a) => roadRank(a.seg)), hi = Math.max(...ranks);
    const style = (SIG_STYLE.find(([re]) => re.test(pid)) || [0, 'post'])[1];
    const paint = (SIG_PAINT.find(([re]) => re.test(pid)) || [0, ...SIG_DEFAULT]).slice(1);
    const [bladeK, letterK] = /^bos-/.test(pid) ? BOS_BLADE : [paint[2], paint[3]];
    const west = style === 'mast';
    let control;
    // (a street through the junction is two arms: count streets, not arms)
    const bigStreets = arms.filter((a) => roadRank(a.seg) >= 1 && !(a.partner && arms.indexOf(a.partner) < arms.indexOf(a) && roadRank(a.partner.seg) >= 1)).length;
    if (bigStreets >= 2 || /^nyc-(manhattan|brownstone)/.test(pid)) control = 'signal';
    else if (hi > 0) control = 'stop-minor';
    else if (arms.length >= 4 && !west) control = 'allway';
    else control = 'stop-minor';
    // which arms stop: the smaller streets; with small streets only, the T's stem or (two-way) the
    // shorter street's pair
    let stops = [];
    if (control === 'allway') stops = arms.slice();
    else if (control === 'stop-minor') {
      if (hi > 0) stops = arms.filter((a) => roadRank(a.seg) < hi);
      else {
        const stems = arms.filter((a) => !a.partner);
        if (stems.length && stems.length < arms.length) stops = stems;
        else {
          const len = (a) => (MB.names && MB.names.street ? MB.names.street(a.seg) : [a.seg]).reduce((s, q) => s + R.geo(q).len, 0);
          const thru = arms.reduce((m, a) => (len(a) > len(m) ? a : m), arms[0]);
          stops = arms.filter((a) => a !== thru && a !== thru.partner);
        }
      }
    }
    const out = [];
    // the kerbside spot on an arm `back` metres out from where the junction's paving ends, on the
    // right of traffic going `away` from the node (true) or toward it (false); null if nothing clear
    const spot = (a, away, back, r) => {
      const seg = a.seg, g = R.geo(seg), d = R.dims(seg);
      const trim = V.roadTrim(seg, a.end ? seg.to : seg.from, g.len);
      const cuts = F.cutsOn(seg.id), poles = F.polesOn(seg), trees = MB.treegen && MB.treegen.forSeg ? MB.treegen.forSeg(seg) : [];
      const onGround = MB.levels && MB.levels.groundTest(seg);
      for (let j = 0, on = 0; j <= 7; j += 0.5) {
        const dist = trim + back + on + j;
        if (dist > g.len / 2 - 1) return null;
        const st = a.end ? g.len - dist : dist, p = G.polyAt(g.poly, g.cum, st);
        const dir = a.end ? [-p.tx, -p.ty] : [p.tx, p.ty]; // along the arm, away from the node
        const v = away ? dir : [-dir[0], -dir[1]], right = [v[1], -v[0]];
        const off = d.roadway / 2 + (d.verge > 0 ? Math.min(0.7, d.verge * 0.5) : 0.5);
        const x = p.x + right[0] * off, y = p.y + right[1] * off;
        // (at a sharp fork, on out along the arm to where the street beside it has drawn clear)
        if (arms.some((b) => b.seg.id !== seg.id && G.nearestOnPoly(R.geo(b.seg).poly, x, y).d < R.dims(b.seg).roadway / 2 + 0.2)) { on += 0.5; j -= 0.5; continue; }
        const sideOf = right[0] * -p.ty + right[1] * p.tx > 0 ? 1 : -1; // (the zone side it is on)
        if (cuts.some((c) => c.side === sideOf && Math.abs(c.s - st) < (c.r || 2.4) + r)) continue;
        if (onGround && !onGround(st)) continue;
        if (poles.some((q) => Math.hypot(q.x - x, q.y - y) < 0.8 + r)) continue;
        if (trees.some((q) => Math.hypot(q.x - x, q.y - y) < 1.1 + r)) continue;
        if (galleryPts.some((q) => Math.hypot(q[0] - x, q[1] - y) < 0.5 + r)) continue;
        if (out.some((q) => Math.hypot(q.x - x, q.y - y) < 0.6 + r)) continue;
        if (D.list(R.SEGS).some((o) => o.id !== seg.id && !arms.some((b) => b.seg.id === o.id) && G.boxOverlap([x - 1, y - 1, x + 1, y + 1], R.geo(o).bbox) && G.nearestOnPoly(R.geo(o).poly, x, y).d < R.dims(o).roadway / 2 + 0.6)) continue;
        return { x, y, v, right, d, p, seg };
      }
      return null;
    };
    // the street a pole's blade names: the arm most nearly across the one it stands by
    const across = (a) => arms.reduce((m, b) => (Math.abs(b.dir[0] * a.dir[0] + b.dir[1] * a.dir[1]) < Math.abs(m.dir[0] * a.dir[0] + m.dir[1] * a.dir[1]) ? b : m), arms.find((b) => b !== a) || a);
    if (control === 'signal' && style === 'span') {
      // a span wire corner to corner over the junction, a head hanging from it to each approach
      // (the first pair of opposite corners with room for both poles)
      let a0 = null, a1 = null, A = null, Bp = null;
      for (const p of arms) {
        const q = p.partner || arms.find((x) => x !== p && Math.abs(x.dir[0] * p.dir[0] + x.dir[1] * p.dir[1]) < 0.5);
        if (!q) continue;
        A = spot(p, false, 1.4, 0.3);
        Bp = A && spot(q, false, 1.4, 0.3);
        if (A && Bp) { a0 = p; a1 = q; break; }
      }
      if (A && Bp) {
        const heads = [], mx = (A.x + Bp.x) / 2, my = (A.y + Bp.y) / 2, wl = Math.hypot(Bp.x - A.x, Bp.y - A.y) || 1, wx = (Bp.x - A.x) / wl, wy = (Bp.y - A.y) / wl;
        arms.forEach((a, i) => { const u = (i - (arms.length - 1) / 2) * 1.3; heads.push({ x: mx + wx * u, y: my + wy * u, fx: a.dir[0], fy: a.dir[1] }); });
        out.push({ k: 'tspan', node: nd.id, seg: a0.seg.id, x: A.x, y: A.y, a: [A.x, A.y], b: [Bp.x, Bp.y], heads, pole: paint[0], head: paint[1], r: 0.25 });
        out.push({ k: 'tspan-pole', node: nd.id, seg: a1.seg.id, x: Bp.x, y: Bp.y, pole: paint[0], r: 0.25 });
      }
    } else if (control === 'signal') {
      for (const a of arms) {
        // the pole for traffic coming in along a: at the far side, beside the arm it leaves by
        const exit = a.partner || null;
        const S = exit ? spot(exit, true, 1.2, 0.3) : spot(a, false, 1.2, 0.3);
        if (!S) continue;
        const lanesW = R.type(S.seg).oneWay ? S.d.roadway : S.d.roadway / 2, kerbGap = Math.hypot(S.x - S.p.x, S.y - S.p.y) - S.d.roadway / 2;
        const arm = style === 'mast' ? U.clamp(kerbGap + lanesW - 0.6, 3.5, 12) : style === 'nyc' ? 2.6 : 0;
        const heads = [];
        if (arm) {
          const nL = Math.max(1, Math.round(lanesW / 3.3));
          for (let i = 0; i < nL; i++) heads.push(Math.min(arm - 0.3, kerbGap + 3.3 * (i + 0.5)));
        }
        const cross = across(exit || a);
        out.push({ k: 'tsig', node: nd.id, seg: S.seg.id, style, x: S.x, y: S.y, nx: -S.right[0], ny: -S.right[1], tx: -S.v[0], ty: -S.v[1], arm, heads, name: F.signName(cross.seg), pole: paint[0], head: paint[1], blade: bladeK, letter: letterK, r: 0.3, topNames: style !== 'mast' && !out.some((q) => q.k === 'tsig') ? [F.signName((exit || a).seg), F.signName(cross.seg)] : null });
      }
    } else {
      let named = false;
      for (const a of stops) {
        const S = spot(a, false, 1.0, 0.25);
        if (!S) continue;
        const names = named ? [] : [F.signName(a.seg), F.signName(across(a).seg)];
        named = true;
        out.push({ k: 'stop', node: nd.id, seg: S.seg.id, x: S.x, y: S.y, tx: -S.v[0], ty: -S.v[1], nx: -S.right[0], ny: -S.right[1], allway: control === 'allway' ? arms.length : 0, names, blade: bladeK, letter: letterK, post: /^(jh-valley|rural-)/.test(pid) ? 'wood' : 'steel', r: 0.25 });
      }
    }
    // a flashing yellow beacon on a span wire over a farm town's main crossroads (US_PACK_DETAIL_AUDIT.md
    // rural): where a bigger road crosses with stop signs, one beacon hung over the middle from two
    // wooden poles at opposite corners
    if (/^rural-/.test(pid) && control !== 'signal' && hi >= 1 && arms.length >= 4) {
      for (const p of arms) {
        const q = p.partner || arms.find((x) => x !== p && Math.abs(x.dir[0] * p.dir[0] + x.dir[1] * p.dir[1]) < 0.5);
        if (!q) continue;
        const A = spot(p, true, 1.6, 0.3), Bp = A && spot(q, true, 1.6, 0.3);
        if (!A || !Bp) continue;
        out.push({ k: 'tspan', node: nd.id, seg: p.seg.id, x: A.x, y: A.y, a: [A.x, A.y], b: [Bp.x, Bp.y], heads: [{ x: (A.x + Bp.x) / 2, y: (A.y + Bp.y) / 2, fx: p.dir[0], fy: p.dir[1] }], beacon: true, pole: 0x5a4a3a, head: 0xd8b02a, r: 0.25 });
        out.push({ k: 'tspan-pole', node: nd.id, seg: q.seg.id, x: Bp.x, y: Bp.y, pole: 0x5a4a3a, r: 0.25 });
        break;
      }
    }
    // a white wooden fingerpost at some New England village crossroads (US_PACK_DETAIL_AUDIT.md):
    // one at a corner, a board pointing down each street to a made-up town, with its miles
    if (FINGER_RE.test(pid) && control !== 'signal' && (B.hash('finger|' + Math.round(nd.x) + ',' + Math.round(nd.y)) >>> 0) % 5 < 3) {
      for (const a of arms) {
        const S = spot(a, true, 2.6, 0.5);
        if (!S) continue;
        const h = B.hash('finger-n|' + Math.round(nd.x) + ',' + Math.round(nd.y)) >>> 0;
        const boards = arms.slice(0, 4).map((b, i) => ({ dx: b.dir[0], dy: b.dir[1], name: FINGER_A[(h >>> (i * 3)) % FINGER_A.length] + FINGER_B[(h >>> (i * 4 + 2)) % FINGER_B.length], mi: 1 + ((h >>> (i * 5 + 1)) % 14) }));
        out.push({ k: 'finger', node: nd.id, seg: S.seg.id, x: S.x + S.right[0] * 0.3, y: S.y + S.right[1] * 0.3, tx: S.v[0], ty: S.v[1], nx: S.right[0], ny: S.right[1], boards, r: 0.5 });
        break;
      }
    }
    // a newsstand on some of Manhattan's avenue corners: a green steel kiosk at the kerb a few metres
    // back from the crossing, its counter facing the walk
    if (/^nyc-manhattan/.test(pid) && control === 'signal' && (B.hash('news|' + Math.round(nd.x) + ',' + Math.round(nd.y)) >>> 0) % 3 < 2) {
      for (const a of arms.filter((x) => roadRank(x.seg) >= 1)) {
        if (R.dims(a.seg).sidewalk < 3) continue; // (an avenue's walk: room to stand at its counter)
        const S = spot(a, true, 4.5, 1.5) || spot(a, false, 4.5, 1.5);
        if (!S) continue;
        out.push({ k: 'newsstand', node: nd.id, seg: S.seg.id, x: S.x + S.right[0] * 0.55, y: S.y + S.right[1] * 0.55, tx: S.v[0], ty: S.v[1], nx: S.right[0], ny: S.right[1], r: 1.6 });
        break;
      }
    }
    return out;
  }
})();
