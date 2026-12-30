// Roundabouts. A roundabout is a record (centre, size) plus a ring of ordinary one-way road
// segments tagged with its id, so grading, lanes, 3D and export treat the ring like any road.
// Placing one on an intersection trims every connected road back to the ring; roads drawn onto
// the ring later simply become new arms.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, R = MB.roads, V = MB.view, T = MB.tools;
  const RBS = 'roundabouts', RING = 'roundabout-ring';
  const RB = (MB.roundabouts = { RBS, RING });

  // Outer diameter is measured to the outside of the circulating lanes.
  RB.SIZES = [
    { id: 'mini', name: 'Mini', d: 16, lanes: 1 },
    { id: 'small', name: 'Small', d: 24, lanes: 1 },
    { id: 'medium', name: 'Medium', d: 36, lanes: 1 },
    { id: 'large', name: 'Large', d: 52, lanes: 2 },
    { id: 'xl', name: 'Very large', d: 72, lanes: 2 },
  ];
  RB.size = (id) => RB.SIZES.find((s) => s.id === id) || RB.SIZES[1];
  // Traffic driving on the right runs round the ring counter-clockwise seen from above; on the
  // left (world.meta.driveSide 'left', as in Japan), clockwise. Rings are laid out that way and
  // turned round when the setting changes.
  Object.defineProperty(RB, 'CIRCULATION', { get: () => (R.keep() < 0 ? 'clockwise' : 'counterclockwise'), enumerable: true });
  const cw = () => R.keep() < 0;
  const RING_TYPE = {
    id: RING, name: 'Roundabout ring', surface: 'asphalt', lanes: 1, lanesMin: 1, lanesMax: 2, oneWay: true, laneWidth: 4.2,
    sidewalk: 0, parking: 'none', median: 0, shoulder: 0, centerLine: 'none', turnLanes: false, streetTreeSpacing: null, speedLimitMph: 15,
    service: true, ring: true,
  };
  const ringType = () => D.get(R.TYPES, RING) || RING_TYPE;
  function ensureType() {
    if (!D.get(R.TYPES, RING)) D.add(R.TYPES, U.clone(RING_TYPE));
  }

  // Sizes in metres for a roundabout record: ring width, centre-line radius, island and outer radius.
  RB.shape = function (rb) {
    const size = RB.size(rb.size), w = size.lanes * ringType().laneWidth, outer = size.d / 2;
    return { size, lanes: size.lanes, width: w, outer, radius: outer - w / 2, island: Math.max(0.6, outer - w) };
  };
  RB.get = (id) => D.get(RBS, id);
  // ring segments and nodes by roundabout id, worked out once until the road graph's membership changes
  let ringIndex = null;
  D.on('load', () => (ringIndex = null));
  D.on('op', (op) => {
    if ((op.path === R.SEGS || op.path === R.NODES) && (op.t !== 'upd' || 'roundabout' in op.after)) ringIndex = null;
  });
  const ringOf = (id) => {
    if (!ringIndex) {
      ringIndex = new Map();
      const slot = (k) => ringIndex.get(k) || (ringIndex.set(k, { segs: [], nodes: [] }), ringIndex.get(k));
      for (const sg of D.list(R.SEGS)) if (sg.roundabout) slot(sg.roundabout).segs.push(sg);
      for (const n of D.list(R.NODES)) if (n.roundabout) slot(n.roundabout).nodes.push(n);
    }
    return ringIndex.get(id);
  };
  RB.ringSegs = (rb) => { const r = ringOf(rb.id); return r ? r.segs.slice() : []; };
  RB.ringNodes = (rb) => { const r = ringOf(rb.id); return r ? r.nodes.slice() : []; };
  // Roads that join the ring: {node, seg, angle, dir (unit vector leading away from the ring), twoWay}.
  RB.arms = function (rb) {
    const out = [];
    for (const n of RB.ringNodes(rb)) {
      for (const s of R.segsAt(n.id)) {
        if (s.roundabout === rb.id) continue;
        const g = R.geo(s), a = s.from === n.id ? g.poly[0] : g.poly[g.poly.length - 1], b = s.from === n.id ? g.poly[1] : g.poly[g.poly.length - 2];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = R.type(s);
        out.push({ node: n, seg: s, angle: Math.atan2(n.y - rb.y, n.x - rb.x), dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], twoWay: !t.oneWay && R.dims(s, t).lanes >= 2, width: R.dims(s, t).roadway });
      }
    }
    return out;
  };

  // ---- building the ring (inside a transaction) -----------------------------------------------

  const norm = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  // Lay ring segments through the given nodes, adding plain nodes so no arc is over a quarter turn.
  function buildRing(rb, nodeIds) {
    const sh = RB.shape(rb), r = sh.radius, type = ringType();
    const at = (a) => [U.r2(rb.x + Math.cos(a) * r), U.r2(rb.y + Math.sin(a) * r)];
    let stops = nodeIds.map((id) => {
      const n = R.node(id);
      return { id, a: norm(Math.atan2(n.y - rb.y, n.x - rb.x)) };
    }).sort((p, q) => p.a - q.a);
    if (!stops.length) stops = [{ id: null, a: 0 }];
    const full = [];
    for (let i = 0; i < stops.length; i++) {
      const cur = stops[i], next = stops[(i + 1) % stops.length];
      let gap = norm(next.a - cur.a);
      if (stops.length === 1 || gap < 1e-6) gap = Math.PI * 2;
      full.push(cur);
      const extra = Math.ceil(gap / (Math.PI / 2) - 1e-6) - 1;
      for (let k = 1; k <= extra; k++) full.push({ id: null, a: norm(cur.a + (gap * k) / (extra + 1)) });
    }
    for (const st of full) {
      const [x, y] = at(st.a);
      if (st.id) D.update(R.NODES, st.id, { x, y, roundabout: rb.id });
      else st.id = D.add(R.NODES, { id: D.uid('n', R.NODES), x, y, roundabout: rb.id }).id;
    }
    for (let i = 0; i < full.length; i++) {
      const a = full[i], b = full[(i + 1) % full.length];
      let sweep = norm(b.a - a.a);
      if (sweep < 1e-6) sweep = Math.PI * 2;
      // a cubic curve that hugs the circle: control points along the tangents
      const k = (4 / 3) * Math.tan(sweep / 4) * r;
      const pa = at(a.a), pb = at(b.a);
      const c1 = [pa[0] - Math.sin(a.a) * k, pa[1] + Math.cos(a.a) * k], c2 = [pb[0] + Math.sin(b.a) * k, pb[1] - Math.cos(b.a) * k];
      // the same arc either way round: clockwise runs it from b back to a
      const rev = cw(), curve = [[U.r2(c1[0]), U.r2(c1[1])], [U.r2(c2[0]), U.r2(c2[1])]];
      D.add(R.SEGS, { id: D.uid('s', R.SEGS), from: rev ? b.id : a.id, to: rev ? a.id : b.id, curve: rev ? [curve[1], curve[0]] : curve, roadType: RING, lanes: sh.lanes === type.lanes ? null : sh.lanes, speedLimitMph: null, roundabout: rb.id });
    }
  }
  // The ring as its segments in driving order, or null when it is not one closed loop.
  function loop(rb) {
    const segs = RB.ringSegs(rb), nodes = RB.ringNodes(rb);
    if (!segs.length || segs.length !== nodes.length) return null;
    const byFrom = new Map();
    for (const sg of segs) {
      if (byFrom.has(sg.from)) return null;
      byFrom.set(sg.from, sg);
    }
    const out = [];
    let cur = segs[0];
    for (let i = 0; i < segs.length; i++) {
      out.push(cur);
      cur = byFrom.get(cur.to);
      if (!cur) return null;
    }
    return cur === segs[0] ? out : null;
  }
  RB.intact = (rb) => !!loop(rb);
  // Does an intact ring run against the way traffic circulates? (Its arcs are each under a half
  // turn, so the first one's sweep tells which way round it goes.)
  function wrongWay(rb) {
    const lp = loop(rb);
    if (!lp) return false;
    const a = R.node(lp[0].from), b = R.node(lp[0].to);
    const ccw = norm(Math.atan2(b.y - rb.y, b.x - rb.x) - Math.atan2(a.y - rb.y, a.x - rb.x)) < Math.PI;
    return ccw === cw();
  }
  function arc(rb, r, a0, a1) {
    let sweep = norm(a1 - a0);
    if (sweep < 1e-6) sweep = Math.PI * 2;
    const k = (4 / 3) * Math.tan(sweep / 4) * r;
    const pa = [rb.x + Math.cos(a0) * r, rb.y + Math.sin(a0) * r], pb = [rb.x + Math.cos(a1) * r, rb.y + Math.sin(a1) * r];
    return { sweep, curve: [[U.r2(pa[0] - Math.sin(a0) * k), U.r2(pa[1] + Math.cos(a0) * k)], [U.r2(pb[0] + Math.sin(a1) * k), U.r2(pb[1] - Math.cos(a1) * k)]] };
  }
  // Lay the ring out again around the record's current centre and size, keeping every arm
  // attached. o.from: the centre the ring nodes were last laid out around (for a move), or
  // o.angles: Map of node id -> angle. A sound ring is adjusted in place, so its segments keep
  // their ids (and with them lane connections and markings); a broken one is rebuilt.
  function relayout(rb, o) {
    o = o || {};
    const cx = o.from ? o.from.x : rb.x, cy = o.from ? o.from.y : rb.y;
    const nodes = RB.ringNodes(rb);
    const angles = new Map(nodes.map((n) => [n.id, o.angles && o.angles.has(n.id) ? o.angles.get(n.id) : Math.atan2(n.y - cy, n.x - cx)]));
    const sh = RB.shape(rb), r = sh.radius, type = ringType();
    const lp = o.rebuild ? null : loop(rb);
    if (lp) {
      let total = 0;
      const arcs = lp.map((sg) => {
        if (!cw()) return arc(rb, r, angles.get(sg.from), angles.get(sg.to));
        const a = arc(rb, r, angles.get(sg.to), angles.get(sg.from));
        return { sweep: a.sweep, curve: [a.curve[1], a.curve[0]] };
      });
      for (const a of arcs) total += a.sweep;
      // exactly once round, the way traffic circulates (a ring the other way round adds up to more)
      if (Math.abs(total - Math.PI * 2) < 1e-3) {
        for (const n of nodes) D.update(R.NODES, n.id, { x: U.r2(rb.x + Math.cos(angles.get(n.id)) * r), y: U.r2(rb.y + Math.sin(angles.get(n.id)) * r) });
        lp.forEach((sg, i) => D.update(R.SEGS, sg.id, { curve: arcs[i].curve, roadType: RING, lanes: sh.lanes === type.lanes ? null : sh.lanes }));
        return;
      }
    }
    for (const sg of RB.ringSegs(rb)) D.remove(R.SEGS, sg.id);
    const keep = [];
    for (const n of nodes) {
      if (R.segsAt(n.id).length) keep.push(n.id);
      else D.remove(R.NODES, n.id);
    }
    for (const id of keep) D.update(R.NODES, id, { x: U.r2(rb.x + Math.cos(angles.get(id)) * r), y: U.r2(rb.y + Math.sin(angles.get(id)) * r) });
    buildRing(rb, keep);
  }
  // Do roads joining at these angles fit round a ring of this radius? list: [{angle, width}].
  function crowded(list, r) {
    const sorted = list.slice().sort((p, q) => p.angle - q.angle);
    for (let i = 0; i < sorted.length && sorted.length > 1; i++) {
      const a = sorted[i], b = sorted[(i + 1) % sorted.length];
      let gap = norm(b.angle - a.angle);
      if (gap < 1e-6) gap = Math.PI * 2;
      if (gap * r < ((a.width + b.width) / 2) * 0.8) return true;
    }
    return false;
  }

  // ---- placing ----------------------------------------------------------------------------------

  // Can this intersection take a roundabout of this size? Returns {ok, why, cuts}.
  RB.check = function (node, sizeId) {
    const sh = RB.shape({ size: sizeId }), r = sh.radius;
    const cuts = [];
    for (const s of R.segsAt(node.id)) {
      if (s.roundabout) return { ok: false, why: 'That intersection is already part of a roundabout.' };
      if (s.from === s.to) continue;
      const g = R.geo(s), fromEnd = s.from === node.id;
      const far = fromEnd ? g.poly[g.poly.length - 1] : g.poly[0];
      if (Math.hypot(far[0] - node.x, far[1] - node.y) < sh.outer + 3) return { ok: false, why: 'A road here is too short for a ' + sh.size.name.toLowerCase() + ' roundabout (' + sh.size.d + ' m). Try a smaller size.' };
      // walk away from the node until the road leaves the ring's centre line
      const poly = fromEnd ? g.poly : g.poly.slice().reverse();
      let along = 0, hit = null;
      for (let i = 0; i < poly.length - 1 && hit == null; i++) {
        const a = poly[i], b = poly[i + 1], da = Math.hypot(a[0] - node.x, a[1] - node.y), db = Math.hypot(b[0] - node.x, b[1] - node.y), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (da <= r && db > r) {
          let lo = 0, hi = 1;
          for (let k = 0; k < 24; k++) {
            const m = (lo + hi) / 2;
            if (Math.hypot(a[0] + (b[0] - a[0]) * m - node.x, a[1] + (b[1] - a[1]) * m - node.y) > r) hi = m;
            else lo = m;
          }
          hit = along + l * hi;
        }
        along += l;
      }
      if (hit == null) return { ok: false, why: 'A road here does not reach the ring. Try a smaller size.' };
      const p = G.polyAt(g.poly, g.cum, fromEnd ? hit : g.len - hit);
      cuts.push({ seg: s, dist: fromEnd ? hit : g.len - hit, angle: norm(Math.atan2(p.y - node.y, p.x - node.x)), width: R.dims(s).roadway });
    }
    if (crowded(cuts, r)) return { ok: false, why: 'The roads here are too wide or too close together for a ' + sh.size.name.toLowerCase() + ' roundabout. Try a bigger size.' };
    return { ok: true, cuts };
  };
  // Turn an intersection (or any road node) into a roundabout. Returns the record or null.
  RB.convert = function (node, sizeId, label) {
    const chk = RB.check(node, sizeId);
    if (!chk.ok) {
      MB.ui.toast(chk.why, 'warn');
      return null;
    }
    let rb = null;
    D.transact(label || 'Add roundabout', () => (rb = build(node, chk, sizeId)));
    return rb;
  };
  function build(node, chk, sizeId) {
    ensureType();
    const rb = D.add(RBS, { id: D.uid('rb', RBS), x: node.x, y: node.y, size: RB.size(sizeId).id, name: null });
    const centre = node.id, armNodes = [];
    for (const cut of chk.cuts) {
      const seg = R.seg(cut.seg.id);
      const nid = R.splitSegment(seg.id, [R.distToT(seg, cut.dist)])[0];
      const inner = R.segsAt(nid).find((x) => x.from === centre || x.to === centre);
      if (inner) D.remove(R.SEGS, inner.id);
      armNodes.push(nid);
    }
    if (R.node(centre) && !R.segsAt(centre).length) D.remove(R.NODES, centre);
    buildRing(rb, armNodes);
    return rb;
  }
  // What a click at (x, y) would do: {kind: 'node'|'seg'|'free', x, y, ok, why, node?, hit?}.
  // The preview and the click both go through here, so they always agree.
  RB.plan = function (x, y, sizeId) {
    const sh = RB.shape({ size: sizeId }), low = sh.size.name.toLowerCase();
    // on or inside an existing roundabout
    for (const rb of D.list(RBS)) {
      if (Math.hypot(x - rb.x, y - rb.y) <= RB.shape(rb).outer + 0.5) return { kind: 'free', x, y, ok: false, why: 'That is already a roundabout. Select its island to change its size.' };
    }
    const node = R.hitNode(x, y, Math.max(4, 12 / V.cam.zoom));
    if (node) {
      const chk = RB.check(node, sizeId);
      return { kind: 'node', x: node.x, y: node.y, node, ok: chk.ok, why: chk.why };
    }
    const hit = R.hitSegment(x, y, 2, true);
    if (hit) {
      const len = R.geo(hit.seg).len;
      const ok = hit.s >= sh.outer + 3 && len - hit.s >= sh.outer + 3;
      return { kind: 'seg', x: hit.x, y: hit.y, hit, ok, why: ok ? null : 'Too close to the end of this road for a ' + low + ' roundabout. Click the intersection itself, or pick a smaller size.' };
    }
    for (const rb of D.list(RBS)) {
      if (Math.hypot(x - rb.x, y - rb.y) < RB.shape(rb).outer + sh.outer + 1) return { kind: 'free', x, y, ok: false, why: 'Too close to another roundabout.' };
    }
    for (const sg of D.list(R.SEGS)) {
      const g = R.geo(sg), reach = sh.outer + R.dims(sg).roadway / 2 + 1, b = g.bbox;
      if (x < b[0] - reach || x > b[2] + reach || y < b[1] - reach || y > b[3] + reach) continue;
      if (G.nearestOnPoly(g.poly, x, y).d < reach) return { kind: 'free', x, y, ok: false, why: 'Too close to a road. Click an intersection or a road to put the roundabout on it, or open ground clear of roads.' };
    }
    return { kind: 'free', x, y, ok: true };
  };
  // A roundabout on an intersection, in the middle of a road (which is cut in two around it),
  // or on open ground.
  RB.place = function (x, y, sizeId) {
    const plan = RB.plan(x, y, sizeId);
    if (!plan.ok) {
      MB.ui.toast(plan.why, 'warn');
      return null;
    }
    if (plan.kind === 'node') return RB.convert(plan.node, sizeId);
    let rb = null;
    if (plan.kind === 'seg') {
      // one undo step: cut the road here, then build the ring on the new node. If the road
      // turns out not to fit (a tight bend), the whole step is abandoned and nothing changes.
      const refused = {};
      try {
        D.transact('Add roundabout', () => {
          const node = R.node(R.splitSegment(plan.hit.seg.id, [plan.hit.t])[0]);
          const chk = RB.check(node, sizeId);
          if (!chk.ok) {
            refused.why = chk.why;
            throw refused;
          }
          rb = build(node, chk, sizeId);
        });
      } catch (e) {
        if (e !== refused) throw e;
        MB.ui.toast(refused.why, 'warn');
        return null;
      }
      return rb;
    }
    D.transact('Add roundabout', () => {
      ensureType();
      rb = D.add(RBS, { id: D.uid('rb', RBS), x: U.r2(x), y: U.r2(y), size: RB.size(sizeId).id, name: null });
      buildRing(rb, []);
    });
    return rb;
  };
  // Would this roundabout still be sound with this centre and size? Returns a reason, or null.
  function misfit(rb, x, y, sizeId) {
    const sh = RB.shape({ size: sizeId });
    const arms = RB.arms(rb);
    for (const arm of arms) {
      const far = R.node(arm.seg.from === arm.node.id ? arm.seg.to : arm.seg.from);
      if (far.roundabout === rb.id) continue;
      if (Math.hypot(far.x - x, far.y - y) < sh.outer + 3) return 'A road joining this roundabout is too short for that.';
    }
    if (crowded(arms.map((a) => ({ angle: norm(a.angle), width: a.width })), sh.radius)) return 'The roads joining this roundabout are too wide or too close together for that size.';
    return null;
  }
  RB.resize = function (rb, sizeId) {
    const why = misfit(rb, rb.x, rb.y, sizeId);
    if (why) {
      MB.ui.toast(why, 'warn');
      MB.ui.refreshInspector(); // put the size box back
      return false;
    }
    D.transact('Resize roundabout', () => {
      D.update(RBS, rb.id, { size: RB.size(sizeId).id });
      relayout(RB.get(rb.id));
    });
    return true;
  };
  // Back to a plain intersection: every arm runs on to the centre.
  RB.dissolve = function (rb) {
    const ringIds = new Set(RB.ringNodes(rb).map((n) => n.id));
    // a road with both ends on the ring would collapse to nothing: it goes
    for (const sg of D.list(R.SEGS).slice()) if (sg.roundabout !== rb.id && ringIds.has(sg.from) && ringIds.has(sg.to)) D.remove(R.SEGS, sg.id);
    const arms = RB.arms(rb);
    let centre = null;
    if (arms.length) centre = D.add(R.NODES, { id: D.uid('n', R.NODES), x: rb.x, y: rb.y }).id;
    for (const arm of arms) {
      const sg = R.seg(arm.seg.id);
      if (!sg) continue;
      D.update(R.SEGS, sg.id, sg.from === arm.node.id ? { from: centre } : { to: centre });
    }
    for (const sg of RB.ringSegs(rb)) D.remove(R.SEGS, sg.id);
    for (const n of RB.ringNodes(rb)) {
      if (!R.segsAt(n.id).length) D.remove(R.NODES, n.id);
      else D.update(R.NODES, n.id, { roundabout: null });
    }
    if (RB.get(rb.id)) D.remove(RBS, rb.id);
  };

  // ---- keeping records and rings in step ---------------------------------------------------------

  // Runs ahead of lot generation (see zones.js), so lots are laid out against the repaired roads.
  MB.zones.beforeDerive.push((live) => {
    // The ring road type stays a one-way ring type; a copy of it is an ordinary road type.
    if (live.some((op) => op.path === R.TYPES)) {
      for (const t of D.list(R.TYPES)) {
        if (t.id === RING) {
          if (!t.oneWay || !t.ring) D.update(R.TYPES, RING, { oneWay: true, ring: true });
        } else if (t.ring) D.update(R.TYPES, t.id, { ring: false });
      }
      // its lane width sets the ring's size: bring every ring back in step
      if (live.some((op) => op.path === R.TYPES && (op.id === RING || (op.obj && op.obj.id === RING)))) for (const rb of D.list(RBS)) relayout(rb);
    }
    // the map's drive side changed: rings running the old way round are laid out again
    if (live.some((op) => op.path === 'meta')) for (const rb of D.list(RBS)) if (wrongWay(rb)) relayout(rb, { rebuild: true });
    if (!live.some((op) => op.path === R.SEGS || op.path === R.NODES || op.path === RBS)) return;
    const used = new Set(), tagged = new Map(); // node id -> roundabout id it should carry
    for (const sg of D.list(R.SEGS)) {
      if (!sg.roundabout) continue;
      if (!RB.get(sg.roundabout)) continue;
      used.add(sg.roundabout);
      if (sg.roadType !== RING) D.update(R.SEGS, sg.id, { roadType: RING });
      tagged.set(sg.from, sg.roundabout);
      tagged.set(sg.to, sg.roundabout);
    }
    // a road drawn onto the ring splits it at a new node, which then belongs to the ring too;
    // a node whose ring has gone stops being a ring node
    for (const n of D.list(R.NODES)) {
      const want = tagged.get(n.id) || null;
      if ((n.roundabout || null) !== want) D.update(R.NODES, n.id, { roundabout: want });
    }
    // a ring bulldozed away takes its record with it
    for (const rb of D.list(RBS).slice()) if (!used.has(rb.id)) D.remove(RBS, rb.id);
    // a new road may join the ring but not cut across the island
    for (const op of live) {
      if (op.t !== 'add' || op.path !== R.SEGS || op.obj.roundabout) continue;
      const sg = R.seg(op.obj.id);
      if (!sg) continue;
      const a = tagged.get(sg.from), b = tagged.get(sg.to), rb = a && a === b && RB.get(a);
      if (!rb) continue;
      const g = R.geo(sg), mid = G.polyAt(g.poly, g.cum, g.len / 2);
      if (Math.hypot(mid.x - rb.x, mid.y - rb.y) < RB.shape(rb).outer) R.deleteSegment(sg.id); // a loop that leaves and comes back is fine
    }
    // a ring that has been broken (a piece removed or turned round) is put back together
    for (const rb of D.list(RBS)) if (!loop(rb)) relayout(rb, { rebuild: true });
  });
  // Lots keep off the island as well as the ring.
  MB.zones.blockers.push((box) => {
    const out = [];
    for (const rb of D.list(RBS)) {
      const o = RB.shape(rb).outer;
      if (G.boxOverlap(box, [rb.x - o, rb.y - o, rb.x + o, rb.y + o])) out.push({ polygon: P.circle(rb.x, rb.y, o + 0.3, 32), holes: [] });
    }
    return out;
  });
  MB.zones.dirtyBoxFns.push((op) => {
    if (op.path !== RBS) return null;
    const rb = op.t === 'upd' ? D.get(RBS, op.id) : op.obj;
    if (!rb) return null;
    const o = 40 + 6;
    const box = [rb.x - o, rb.y - o, rb.x + o, rb.y + o];
    // where it was counts too: moving away frees that ground
    if (op.t === 'upd' && (op.before.x != null || op.before.y != null)) {
      const bx = op.before.x != null ? op.before.x : rb.x, by = op.before.y != null ? op.before.y : rb.y;
      return [Math.min(box[0], bx - o), Math.min(box[1], by - o), Math.max(box[2], bx + o), Math.max(box[3], by + o)];
    }
    return box;
  });

  // ---- drawing ------------------------------------------------------------------------------------

  function visible() {
    const b = V.bounds();
    return D.list(RBS).filter((rb) => {
      const o = RB.shape(rb).outer + 8;
      return rb.x + o >= b[0] && rb.x - o <= b[2] && rb.y + o >= b[1] && rb.y - o <= b[3];
    });
  }
  // The little island that parts the two directions where a two-way road meets the ring.
  RB.splitter = function (rb, arm) {
    const sh = RB.shape(rb), n = arm.node, d = arm.dir, px = -d[1], py = d[0];
    const reach = Math.min(7, 2 + arm.width * 0.5, sh.outer * 0.45), b0 = sh.width / 2 + 0.4, tip = b0 + reach, hw = Math.min(1.1, arm.width * 0.12, reach * 0.22);
    return [[n.x + d[0] * b0 + px * hw, n.y + d[1] * b0 + py * hw], [n.x + d[0] * tip, n.y + d[1] * tip], [n.x + d[0] * b0 - px * hw, n.y + d[1] * b0 - py * hw]];
  };
  // the island sits on top of the ring's inner edge so the join is clean
  V.addLayer({
    id: 'roundabouts', name: 'Roundabout islands', order: 61, locked: null,
    draw(ctx) {
      const list = visible();
      if (!list.length) return;
      const z = V.cam.zoom;
      V.worldSpace(ctx);
      for (const rb of list) {
        const sh = RB.shape(rb);
        ctx.beginPath();
        ctx.arc(rb.x, rb.y, sh.island, 0, Math.PI * 2);
        ctx.fillStyle = '#4c7a4c';
        ctx.fill();
        ctx.strokeStyle = '#a3a69f';
        ctx.lineWidth = Math.max(0.35, 1.2 / z);
        ctx.stroke();
        if (z >= 0.7) {
          ctx.fillStyle = '#a3a69f';
          for (const arm of RB.arms(rb)) {
            if (!arm.twoWay) continue;
            const t = RB.splitter(rb, arm);
            ctx.beginPath();
            ctx.moveTo(t[0][0], t[0][1]);
            ctx.lineTo(t[1][0], t[1][1]);
            ctx.lineTo(t[2][0], t[2][1]);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      V.screenSpace(ctx);
      if (z >= 0.5 && V.layer('names') && V.layer('names').visible) {
        ctx.save();
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const rb of list) {
          if (!rb.name) continue;
          const [sx, sy] = V.w2s(rb.x, rb.y);
          ctx.strokeStyle = 'rgba(20,22,26,0.85)';
          ctx.lineWidth = 3.5;
          ctx.lineJoin = 'round';
          ctx.strokeText(rb.name, sx, sy);
          ctx.fillStyle = '#f3f4f6';
          ctx.fillText(rb.name, sx, sy);
        }
        ctx.restore();
      }
    },
  });

  // ---- selecting ------------------------------------------------------------------------------------

  MB.kinds.add({
    path: RBS, layer: 'roads', order: 62,
    pick(ev) {
      for (const rb of D.list(RBS)) if (Math.hypot(ev.x - rb.x, ev.y - rb.y) <= RB.shape(rb).outer) return rb;
      return null;
    },
    highlight: (ctx, rb, color) => T.strokePoly(ctx, P.circle(rb.x, rb.y, RB.shape(rb).outer, 48), color, 0, 3, true),
    inBox: (b) => D.list(RBS).filter((rb) => {
      const o = RB.shape(rb).outer;
      return rb.x - o >= b[0] && rb.x + o <= b[2] && rb.y - o >= b[1] && rb.y + o <= b[3];
    }),
    mover(items) {
      const orig = items.map((it) => ({ id: it.id, x: it.obj.x, y: it.obj.y, angles: new Map(RB.ringNodes(it.obj).map((n) => [n.id, Math.atan2(n.y - it.obj.y, n.x - it.obj.x)])) }));
      return {
        apply(dx, dy) {
          for (const o of orig) {
            const rb = RB.get(o.id);
            if (!rb) continue;
            const x = U.r2(o.x + dx), y = U.r2(o.y + dy);
            if (misfit(rb, x, y, rb.size)) continue; // stays at the last place that worked
            D.update(RBS, o.id, { x, y });
            relayout(RB.get(o.id), { angles: o.angles });
          }
        },
      };
    },
    remove: (rb) => RB.dissolve(rb),
    inspect(list) {
      const ui = MB.ui, h = U.h;
      if (list.length > 1) return [ui.title(list.length + ' roundabouts'), ui.actions([ui.deleteBtn()])];
      const rb = list[0], sh = RB.shape(rb), arms = RB.arms(rb);
      return [
        ui.title(rb.name || 'Roundabout'),
        ui.field('Name', ui.text(rb.name || '', (v) => D.transact('Name roundabout', () => D.update(RBS, rb.id, { name: MB.names ? MB.names.clean(v) : v || null })), { placeholder: 'Unnamed (optional)', maxLength: 60, id: 'rb-name' })),
        ui.field('Size', ui.select(sh.size.id, RB.SIZES.map((s) => [s.id, s.name + ' · ' + s.d + ' m']), (v) => void RB.resize(rb, v))),
        ui.readout('Outer diameter', sh.size.d + ' m'),
        ui.readout('Ring', sh.lanes + (sh.lanes > 1 ? ' lanes' : ' lane') + ', one-way, ' + RB.CIRCULATION.replace('counterclockwise', 'counter-clockwise')),
        ui.readout('Centre island', (sh.island * 2).toFixed(1) + ' m across · grass'),
        ui.readout('Roads joining', String(arms.length)),
        ui.actions([h('button', { class: 'btn', id: 'rb-dissolve', title: 'Remove the ring and run every road on to a plain intersection in the middle', onclick: () => D.transact('Remove roundabout', () => RB.dissolve(rb)) }, 'Turn back into an intersection')]),
        ui.note('Drag it to move it. Draw a road onto the ring to add another arm. Entering traffic gives way to the ring. Deleting it leaves a plain intersection.'),
      ];
    },
  });

  // ---- Road tool: roundabout mode ------------------------------------------------------------------

  T.defOpts({ roundaboutSize: 'small' });
  const tool = T.byId.road;
  const base = { onDown: tool.onDown, onMove: tool.onMove, onKey: tool.onKey, draw: tool.draw, subbar: tool.subbar };
  const on = () => T.opts.roadMode === 'roundabout';
  const hintDesc = Object.getOwnPropertyDescriptor(tool, 'hint');
  Object.defineProperty(tool, 'hint', {
    configurable: true,
    get() {
      return on() ? 'Click an intersection or a road to put a roundabout on it, or open ground for one on its own · 3 roundabout · , . change size · 1 or 2 goes back to drawing roads' : hintDesc.get.call(this);
    },
  });
  // A point inside a roundabout that is not on its ring: nothing may start or end there.
  function inIsland(snap) {
    if (!snap || snap.kind !== 'free') return false;
    return D.list(RBS).some((rb) => Math.hypot(snap.x - rb.x, snap.y - rb.y) < RB.shape(rb).outer);
  }
  // The Rail tool shares the straight/curve setting: it never starts in roundabout mode.
  const railTool = T.byId.rail;
  if (railTool) {
    const act = railTool.activate;
    railTool.activate = function () {
      if (on()) {
        T.opts.roadMode = 'straight';
        T.saveOpts();
      }
      return act && act.apply(this, arguments);
    };
  }
  Object.assign(tool, {
    rbCur: null,
    onMove(ev) {
      if (!on()) return base.onMove.call(this, ev);
      this.rbCur = RB.plan(ev.x, ev.y, T.opts.roundaboutSize);
    },
    onDown(ev) {
      if (!on()) {
        if (inIsland(this.snap(ev))) return MB.ui.toast('A road can join a roundabout at its ring, but not run into the middle.', 'warn');
        return base.onDown.call(this, ev);
      }
      if (!V.editable('roads')) return MB.ui.toast('The Roads layer is hidden or locked.');
      if (RB.place(ev.x, ev.y, T.opts.roundaboutSize)) this.rbCur = null;
      else this.rbCur = RB.plan(ev.x, ev.y, T.opts.roundaboutSize);
    },
    onKey(e) {
      if (e.key === '3') {
        T.opts.roadMode = 'roundabout';
        this.start = this.ctrl = null;
        T.saveOpts();
        return true;
      }
      if (on() && (e.key === ',' || e.key === '.')) {
        const i = RB.SIZES.findIndex((s) => s.id === RB.size(T.opts.roundaboutSize).id);
        T.opts.roundaboutSize = RB.SIZES[U.clamp(i + (e.key === '.' ? 1 : -1), 0, RB.SIZES.length - 1)].id;
        T.saveOpts();
        return true;
      }
      return base.onKey.call(this, e);
    },
    subbar() {
      const ui = MB.ui, out = base.subbar.call(this) || [];
      const sizes = on() ? RB.SIZES.map((s) => ui.optChip(s.name + ' ' + s.d + ' m', 'roundaboutSize', s.id, s.name + ' roundabout: ' + s.d + ' m across, ' + s.lanes + (s.lanes > 1 ? ' lanes' : ' lane') + ' round the ring')) : [];
      out.splice(Math.min(2, out.length), 0, ui.group(ui.optChip([ui.glyph('<path d="M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 2v4M12 18v4M2 12h4M18 12h4"/>'), 'Roundabout'], 'roadMode', 'roundabout', 'Put a roundabout on an intersection (3)'), ...sizes));
      return out;
    },
    draw(ctx) {
      if (!on()) return base.draw.call(this, ctx);
      T.drawNodes(ctx, R, 'roads');
      const c = this.rbCur;
      if (!c || !V.mouse.inside) return;
      const sh = RB.shape({ size: T.opts.roundaboutSize });
      const chk = c;
      const color = chk.ok ? V.COLORS.accent : V.COLORS.danger;
      const [sx, sy] = V.w2s(c.x, c.y), z = V.cam.zoom;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, sh.outer * z, 0, Math.PI * 2);
      ctx.arc(sx, sy, sh.island * z, 0, Math.PI * 2, true);
      ctx.fillStyle = chk.ok ? 'rgba(86,91,99,0.6)' : 'rgba(200,70,60,0.35)';
      ctx.fill('evenodd');
      ctx.beginPath();
      ctx.arc(sx, sy, sh.outer * z, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, sy, sh.island * z, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(76,122,76,0.7)';
      ctx.fill();
      ctx.restore();
      V.label(ctx, sh.size.name + ' · ' + sh.size.d + ' m' + (!c.ok ? ' · will not fit here' : c.kind === 'node' ? '' : c.kind === 'seg' ? ' · on this road' : ' · on its own'), sx, sy - sh.outer * z - 16, chk.ok ? '#fff' : V.COLORS.danger);
    },
  });
})();
