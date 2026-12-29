// The road graph plus what is specific to roads: road types, cross-sections and lanes.
(function () {
  const MB = window.MB;
  const D = MB.doc, G = MB.geom;
  const TYPES = 'styleLibrary.roadTypes';
  const PARKING_W = 2.4;
  const FALLBACK_TYPE = { id: '?', name: 'Unknown', surface: 'asphalt', lanes: 2, lanesMin: 1, lanesMax: 8, oneWay: false, laneWidth: 3, sidewalk: 0, parking: 'none', median: 0, shoulder: 0, centerLine: 'none', speedLimitMph: 25 };

  const R = (MB.roads = MB.makeGraph({
    name: 'roads', NODES: 'roads.nodes', SEGS: 'roads.segments', nodePrefix: 'n', segPrefix: 's',
    halfWidth: (s) => R.dims(s).roadway / 2,
  }));
  R.TYPES = TYPES;
  R.VERGE = 1.6; // metres of grass between kerb and sidewalk
  R.WALKS = [['', 'As the road type'], ['wide', 'Wide sidewalks'], ['verge', 'Grass strip, then sidewalk'], ['none', 'No sidewalks']];
  R.TREES = [['', 'As the road type'], ['on', 'Lined with trees'], ['off', 'No trees']];
  // Kerbside parking. w: how deep the parking strip is; pitch: metres of kerb one space takes;
  // lean: how far along the road a stall line runs for each metre it runs towards the kerb.
  // gap: clear asphalt kept between the lanes and the spaces, for backing out; clear: the least width
  // of lanes and gaps together that cars need to turn in and out (the gap grows to reach it).
  R.PARK = { parallel: { w: PARKING_W, pitch: 6.2, lean: 0, gap: 0, clear: 0, name: 'Parallel' }, angled: { w: 5.2, pitch: 3.6, lean: 1, gap: 0.8, clear: 5.5, name: 'Slanted' }, perp: { w: 5, pitch: 2.6, lean: 0, gap: 1.2, clear: 7.3, name: 'Perpendicular' } };
  R.PARK_STYLES = [['parallel', 'Parallel (along the kerb)'], ['angled', 'Slanted (45°, nose in)'], ['perp', 'Perpendicular (nose to kerb)']];
  R.PARKS = [['', 'As the road type'], ['parallel', 'Parallel parking'], ['angled', 'Slanted parking'], ['perp', 'Perpendicular parking'], ['none', 'No parking']];
  // Stall lines for a stretch of road, s0..s1 metres along it. Each is {s, o, s2, o2}: from s metres
  // along and o metres left of the centre line (the lane end) to s2, o2 (the kerb end).
  // range(sgn), when given, is the stretch [s0, s1] that side of the road has to itself.
  R.parkStalls = function (d, t, s0, s1, range) {
    const out = { lines: [], count: 0 };
    if (!d.parkSides || (!range && s1 - s0 < 3)) return out;
    const P = R.PARK[d.parkStyle], half = d.roadway / 2;
    const K = R.keep();
    for (const sgn of d.parkSides === 2 ? [1, -1] : [-K]) {
      if (range) {
        [s0, s1] = range(sgn);
        if (s1 - s0 < 3) continue;
      }
      // cars nose in the way traffic on that side is going
      const lean = P.lean * d.parkW * (t.oneWay || sgn * K < 0 ? 1 : -1);
      const a0 = s0 + Math.max(0, -lean), a1 = s1 - Math.max(0, lean), n = Math.floor((a1 - a0) / P.pitch);
      if (n < 1) continue;
      const start = a0 + (a1 - a0 - n * P.pitch) / 2;
      for (let i = 0; i <= n; i++) out.lines.push({ s: start + i * P.pitch, o: sgn * (half - d.parkW), s2: start + i * P.pitch + lean, o2: sgn * half });
      out.count += n;
    }
    return out;
  };
  // how many cars can park along a road, roughly (junction corners are kept clear)
  R.parkCount = function (seg) {
    const t = R.type(seg), d = R.dims(seg, t), len = R.geo(seg).len;
    return R.parkStalls(d, t, Math.min(6, len / 4), len - Math.min(6, len / 4)).count;
  };

  R.type = (seg) => D.get(TYPES, seg.roadType) || FALLBACK_TYPE;
  // Which side traffic keeps to, map-wide (world.meta.driveSide: 'right', the default, or 'left'
  // as in Japan). R.keep() is +1 driving on the right, -1 on the left: everything that puts a
  // direction of travel, one-side parking or a ring's turn on a side multiplies by it.
  R.driveSide = () => (D.world && D.world.meta && D.world.meta.driveSide === 'left' ? 'left' : 'right');
  R.keep = () => (R.driveSide() === 'left' ? -1 : 1);

  // Cross-section of a segment in meters.
  R.dims = function (seg, type) {
    const t = type || R.type(seg);
    const lanes = seg && seg.lanes != null ? seg.lanes : t.lanes;
    // Parking: the road type says which sides and how (t.parkingStyle); a road can lay it out its
    // own way (seg.park: 'parallel', 'angled', 'perp' or 'none'). With one side, it is the kerb
    // traffic keeps to going from -> to (the right, or the left where traffic drives on the left),
    // and the travel lanes sit off-centre by `shift` (metres to the left) to make room.
    let parkSides = t.parking === 'both' ? 2 : t.parking === 'one' ? 1 : 0, parkStyle = R.PARK[t.parkingStyle] ? t.parkingStyle : 'parallel';
    const pmode = (!t.ring && seg && seg.park) || null;
    if (pmode === 'none') parkSides = 0;
    else if (R.PARK[pmode]) (parkStyle = pmode), (parkSides = parkSides || (t.oneWay ? 1 : 2));
    const travel = lanes * t.laneWidth + (t.median || 0);
    const PK = R.PARK[parkStyle], parkW = parkSides ? PK.w : 0;
    const parkGap = parkSides ? Math.max(PK.gap, (PK.clear - travel) / parkSides) : 0;
    const parking = parkSides * (parkW + parkGap), shift = parkSides === 1 ? (R.keep() * (parkW + parkGap)) / 2 : 0;
    const roadway = travel + parking + 2 * (t.shoulder || 0);
    // The roadside can be set per road, over what the road type says: seg.walk is 'none', 'wide'
    // or 'verge' (a strip of grass between the kerb and the sidewalk); seg.trees is false for no
    // street trees or true to line a road whose type has none.
    const base = t.sidewalk || 0, mode = (!t.ring && seg && seg.walk) || null;
    let sidewalk = base, verge = 0;
    if (mode === 'none') sidewalk = 0;
    else if (mode === 'wide') sidewalk = Math.max(3.6, base * 1.8);
    else if (mode === 'verge') (verge = R.VERGE), (sidewalk = base ? Math.min(base, 1.8) : 1.5);
    const treeSpacing = seg && seg.trees === false ? null : seg && seg.trees === true ? t.streetTreeSpacing || 12 : t.streetTreeSpacing || null;
    return { lanes, travel, parking, parkSides, parkStyle, parkW, parkGap, shift, roadway, sidewalk, verge, treeSpacing, total: roadway + 2 * (sidewalk + verge) };
  };

  R.speedLimit = (seg) => (seg.speedLimitMph != null ? seg.speedLimitMph : R.type(seg).speedLimitMph);

  // Where a road carries straight on into one of a different width (a plain joint of two, say a
  // residential street onto a wider collector), the narrower one widens over its last few metres
  // to meet the other: its roadway out to the other's kerb, its outside edge out to the other's.
  // Only ever widening, so the 2D map can paint it over the road as it is. Returns null, or
  // {at(s) -> {dr, dt}}: metres added to the half roadway and to the half total width at s.
  R.TAPER = 10;
  // Where (x, y) is beside a road's geometry: n (G.nearestOnPoly), s (metres along it) and side
  // (1 = left of the way the road was drawn, -1 = right).
  R.stationAt = function (geo, x, y) {
    const n = G.nearestOnPoly(geo.poly, x, y);
    const s = geo.cum[n.i] + (geo.cum[n.i + 1] - geo.cum[n.i]) * n.f;
    const q0 = geo.poly[n.i], q1 = geo.poly[Math.min(geo.poly.length - 1, n.i + 1)];
    return { n, s, side: (q1[0] - q0[0]) * (y - n.y) - (q1[1] - q0[1]) * (x - n.x) >= 0 ? 1 : -1 };
  };
  const tapers = new Map(); // segment id -> taper (or null), cleared with the junction caches
  R.taper = function (seg) {
    if (tapers.has(seg.id)) return tapers.get(seg.id);
    const v = taperOf(seg);
    tapers.set(seg.id, v);
    return v;
  };
  function taperOf(seg) {
    const d = R.dims(seg), len = R.geo(seg).len, L = Math.min(R.TAPER, len * 0.4), ends = [];
    for (const [nodeId, end] of [[seg.from, 0], [seg.to, 1]]) {
      const at = R.segsAt(nodeId);
      if (at.length !== 2) continue;
      const o = at.find((x) => x.id !== seg.id);
      if (!o) continue;
      const od = R.dims(o), dr = Math.max(0, od.roadway / 2 - d.roadway / 2), dt = Math.max(0, od.total / 2 - d.total / 2, dr);
      if (dr > 0.02 || dt > 0.02) ends.push({ end, dr, dt });
    }
    if (!ends.length || L < 1) return null;
    const ease = MB.util.smoothstep;
    return {
      L, ends,
      at(s) {
        let dr = 0, dt = 0;
        for (const e of ends) {
          const w = ease(1 - (e.end ? len - s : s) / L);
          dr = Math.max(dr, e.dr * w);
          dt = Math.max(dt, e.dt * w);
        }
        return { dr, dt };
      },
    };
  }
  // Traffic lanes of a segment: [{dir: 1 (from->to) | -1, index, offset}] where offset is meters
  // to the left of the centerline (negative = right). Index counts outward from the center.
  R.lanes = function (seg) {
    const t = R.type(seg), d = R.dims(seg, t), K = R.keep(); // direction 1 keeps to its side of the centre line
    const out = [];
    if (t.oneWay) {
      for (let i = 0; i < d.lanes; i++) out.push({ dir: 1, index: i, offset: d.shift + (d.lanes / 2 - i - 0.5) * t.laneWidth });
    } else if (d.lanes < 2) {
      out.push({ dir: 1, index: 0, offset: d.shift }, { dir: -1, index: 0, offset: d.shift }); // one shared lane
    } else {
      const per = Math.floor(d.lanes / 2);
      for (let i = 0; i < per; i++) {
        const off = (t.median || 0) / 2 + (i + 0.5) * t.laneWidth;
        out.push({ dir: 1, index: i, offset: d.shift - K * off }, { dir: -1, index: i, offset: d.shift + K * off });
      }
    }
    return out;
  };

  // ---- where painted lines stop at a junction ------------------------------------------------
  // Two streets meeting at a sharp angle share asphalt for a long way back from the node, far
  // further than either is wide, so every painted line is cut where it runs onto the other
  // street. The street that carries straight on through the junction keeps its centre line and
  // lane lines across the mouth of a side street; a side street's own lines all stop at its edge.
  const junctions = new Map(), trims = new Map(), corners = new Map();
  const forget = () => { junctions.clear(); trims.clear(); corners.clear(); tapers.clear(); };
  const THROUGH = -0.77; // arms within about 40 degrees of straight on can be one street

  // The arms of a junction: [{seg, end (0 = its from end, 1 = its to end), dir, half, partner}].
  R.junction = function (nodeId) {
    let arms = junctions.get(nodeId);
    if (arms) return arms;
    arms = [];
    const seen = new Set();
    for (const s of R.segsAt(nodeId)) {
      for (const end of [0, 1]) {
        if ((end ? s.to : s.from) !== nodeId || seen.has(s.id + end)) continue;
        seen.add(s.id + end);
        const g = R.geo(s), a = G.polyAt(g.poly, g.cum, end ? g.len : 0), b = G.polyAt(g.poly, g.cum, end ? g.len - Math.min(5, g.len / 2) : Math.min(5, g.len / 2));
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        arms.push({ seg: s, end, dir: [(b.x - a.x) / l, (b.y - a.y) / l], half: R.dims(s).roadway / 2, partner: null });
      }
    }
    // pair off the arms that carry straight on, straightest first; a shared name or type breaks ties
    const pairs = [];
    for (let i = 0; i < arms.length; i++) {
      for (let j = i + 1; j < arms.length; j++) {
        const a = arms[i], b = arms[j], dot = a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1];
        if (dot > THROUGH) continue;
        if ((R.isRamp(a.seg) && R.type(b.seg).divided) || (R.isRamp(b.seg) && R.type(a.seg).divided)) continue;
        pairs.push([-dot + (a.seg.name && a.seg.name === b.seg.name ? 0.2 : 0) + (a.seg.roadType === b.seg.roadType ? 0.03 : 0), a, b]);
      }
    }
    pairs.sort((p, q) => q[0] - p[0]);
    for (const [, a, b] of pairs) if (!a.partner && !b.partner) (a.partner = b), (b.partner = a);
    junctions.set(nodeId, arms);
    return arms;
  };

  // How far from one end of a segment (end 0 = from, 1 = to) a painted line `off` metres left of
  // its centre line has to stop. divider: a centre line, lane line or median, which a through
  // street carries on past a side street; kerbside lines never do.
  R.lineTrim = function (seg, end, off, divider) {
    const nodeId = end ? seg.to : seg.from;
    if (R.segsAt(nodeId).length < 3) return 0;
    const key = seg.id + '|' + end + '|' + Math.round(off * 20) + '|' + (divider ? 1 : 0);
    let trim = trims.get(key);
    if (trim != null) return trim;
    const arms = R.junction(nodeId), me = arms.find((a) => a.seg === seg && a.end === end);
    const g = R.geo(seg), cap = g.len / 2, merge = R.mergeNode(nodeId);
    trim = 0;
    for (const o of me ? arms : []) {
      if (o === me) continue;
      // where a ramp runs in alongside, the highway carries straight on: only the ramp cuts its lines
      if (merge && !R.isRamp(seg) && !R.isRamp(o.seg)) continue;
      const og = R.geo(o.seg);
      let last = -1;
      for (let s = 0; s <= cap && s - Math.max(0, last) <= 10; s += 0.5) {
        const p = G.polyAt(g.poly, g.cum, end ? g.len - s : s);
        if (G.nearestOnPoly(og.poly, p.x - p.ty * off, p.y + p.tx * off).d < o.half - 0.05) last = s;
      }
      if (last < 0) continue;
      let need = last + 1;
      if (divider && me.partner && !o.partner) need = Math.min(need, o.half + 1); // a side street: just the usual gap
      trim = Math.max(trim, need);
    }
    trim = Math.min(trim, cap);
    trims.set(key, trim);
    return trim;
  };

  // Where the sidewalks of two streets meet round the corner between them: each stops on one line from the corner of
  // their curbs to the corner of their backs, as two boards are mitered, whatever each is paved with. end 0 = from, 1 = to;
  // side 1 = left of the segment, -1 = right. {curb: [x, y], back: [x, y], s: how far from that end the paving is whole};
  // null: no such corner (a joint of two, a street carrying straight on, a street without sidewalks beside this one).
  R.walkMiter = function (seg, end, side) {
    const nodeId = end ? seg.to : seg.from;
    if (R.segsAt(nodeId).length < 3 || R.mergeNode(nodeId)) return null;
    let list = corners.get(nodeId);
    if (!list) corners.set(nodeId, (list = cornersOf(nodeId)));
    const out = (end ? -side : side) > 0 ? 'a' : 'b', c = list.find((q) => q[out].seg === seg && q[out].end === end);
    return c ? { curb: c.curb, back: c.back, s: Math.max(...c[out === 'a' ? 'sa' : 'sb']) } : null;
  };
  function cornersOf(nodeId) {
    const arms = R.junction(nodeId).slice().sort((p, q) => Math.atan2(p.dir[1], p.dir[0]) - Math.atan2(q.dir[1], q.dir[0])), out = [];
    // on an arm s metres out from the node: a point `off` metres left of it as you look out along it, and that way
    const at = (m, s, off) => {
      const g = R.geo(m.seg), p = G.polyAt(g.poly, g.cum, m.end ? g.len - s : s), k = m.end ? -1 : 1, x = p.tx * k, y = p.ty * k, over = Math.min(0, s);
      return [p.x + x * over - y * off, p.y + y * over + x * off, x, y];
    };
    for (let i = 0; i < arms.length; i++) {
      const a = arms[i], b = arms[(i + 1) % arms.length], da = R.dims(a.seg), db = R.dims(b.seg);
      if (a === b || a.seg === b.seg || !(da.sidewalk > 0) || !(db.sidewalk > 0)) continue;
      const turn = a.dir[0] * b.dir[1] - a.dir[1] * b.dir[0];
      if (turn < 0.05) continue; // (straight on, or the outside of a bend: filled round by view3d)
      // a's left edge and b's right edge at ea and eb from their middles: the two stations where they cross
      const cross = (ea, eb) => {
        let s = 0, t = 0;
        for (let n = 0; n < 12; n++) {
          const p = at(a, s, ea), q = at(b, t, -eb), dx = q[0] - p[0], dy = q[1] - p[1];
          if (n && Math.hypot(dx, dy) < 0.01) return { s, t, p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] };
          const det = p[2] * q[3] - p[3] * q[2]; if (Math.abs(det) < 0.03) return null;
          s += (dx * q[3] - dy * q[2]) / det; t += (dx * p[3] - dy * p[2]) / det;
          if (!(Math.abs(s) < 80 && Math.abs(t) < 80)) return null;
        }
        return null;
      };
      const k = cross(da.roadway / 2, db.roadway / 2), o = cross(da.total / 2, db.total / 2);
      if (!k || !o || Math.min(k.s, k.t, o.s, o.t) < -0.5 || Math.max(k.s, o.s) > R.geo(a.seg).len * 0.45 || Math.max(k.t, o.t) > R.geo(b.seg).len * 0.45) continue;
      out.push({ a, b, curb: k.p, back: o.p, sa: [k.s, o.s], sb: [k.t, o.t] });
    }
    return out;
  }

  // ---- highway ramps --------------------------------------------------------------------------
  // A ramp that ends on a divided road does not run to its centre line. Its last stretch eases
  // sideways onto the outside edge of the carriageway whose traffic goes the ramp's way (on the
  // right, as traffic drives), so it joins one side only and the median carries straight on.
  // The ramp still ends on the highway's node, so the road network stays connected.
  R.isRamp = (seg) => !!(seg && R.type(seg).ramp);
  const MERGE = 60; // metres over which a ramp eases onto the highway's edge
  // {hw, x, y, ux, uy, ox, oy}: the highway a ramp end joins, the node, the highway's direction
  // there (the way the ramp's traffic goes) and the sideways shift onto its edge; or null.
  R.mergeAt = function (seg, end, poly) {
    const nodeId = end ? seg.to : seg.from, n = R.node(nodeId);
    if (!n) return null;
    const hw = R.segsAt(nodeId).filter((o) => o.id !== seg.id && R.type(o).divided);
    if (!hw.length) return null;
    // the ramp's direction of travel at this end: into the node at its to end, out of it at its from end
    const k = end ? poly.length - 1 : 0, q = poly[end ? k - 1 : 1];
    let vx = end ? n.x - q[0] : q[0] - n.x, vy = end ? n.y - q[1] : q[1] - n.y;
    const vl = Math.hypot(vx, vy) || 1;
    vx /= vl; vy /= vl;
    let best = null;
    for (const o of hw) {
      const g = baseGeo(o), at = o.from === nodeId ? 0 : g.len;
      const p = G.polyAt(g.poly, g.cum, at);
      for (const sg of [1, -1]) {
        const ux = p.tx * sg, uy = p.ty * sg, dot = ux * vx + uy * vy;
        if (!best || dot > best.dot) best = { hw: o, dot, ux, uy };
      }
    }
    const shift = R.keep() * (R.dims(best.hw).roadway / 2 - R.dims(seg).roadway / 2);
    // right of the highway's direction (ux, uy) is (uy, -ux); driving on the left, ramps join the left edge
    return { hw: best.hw, x: n.x, y: n.y, ux: best.ux, uy: best.uy, ox: best.uy * shift, oy: -best.ux * shift };
  };
  R.mergeNode = (nodeId) => R.segsAt(nodeId).some((s) => R.isRamp(s)) && R.segsAt(nodeId).some((s) => R.type(s).divided);
  const baseGeo = R.baseGeo; // the graph's own flattening (graph.js), which splits work on
  const rampGeo = new Map();
  const forgetRamps = () => rampGeo.clear();
  // one handler for every road cache: junctions, trims, tapers and ramp geometry
  D.on('load', () => (forget(), forgetRamps()));
  D.on('op', (op) => { if (op.path === R.NODES || op.path === R.SEGS || op.path === TYPES || op.path === 'meta') (forget(), forgetRamps()); });
  R.geo = function (seg) {
    if (!R.isRamp(seg)) return baseGeo(seg);
    let g = rampGeo.get(seg.id);
    if (g && g.src === baseGeo(seg)) return g;
    const b = baseGeo(seg);
    const m0 = R.mergeAt(seg, 0, b.poly), m1 = R.mergeAt(seg, 1, b.poly);
    if (!m0 && !m1) g = b;
    else {
      // even steps, so the shift eases in smoothly even along a straight ramp
      const n = Math.max(2, Math.ceil(b.len / 2)), L = Math.min(MERGE, b.len * (m0 && m1 ? 0.45 : 0.8));
      const ease = (u) => (u >= 1 ? 0 : 1 - u * u * (3 - 2 * u));
      const poly = [];
      for (let i = 0; i <= n; i++) {
        const sAt = (b.len * i) / n, p = G.polyAt(b.poly, b.cum, sAt);
        let x = p.x, y = p.y;
        if (m0) { const w = ease(sAt / L); x += m0.ox * w; y += m0.oy * w; }
        if (m1) { const w = ease((b.len - sAt) / L); x += m1.ox * w; y += m1.oy * w; }
        poly.push([x, y]);
      }
      const cum = G.cum(poly);
      g = { P: b.P, poly, cum, len: cum[cum.length - 1], bbox: G.bbox(poly) };
    }
    g.src = b;
    rampGeo.set(seg.id, g);
    return g;
  };
  // Where a ramp is drawn onto a highway with no curve of its own, it bends to come in alongside
  // the highway rather than straight at it: the control point that does that, or null.
  R.rampCtrl = function (a, b, roadType) {
    const t = D.get(TYPES, roadType);
    if (!t || !t.ramp) return null;
    const along = (p) => {
      const hit = p.kind === 'node' ? null : R.hitSegment(p.x, p.y, 0.6, false);
      let seg = hit && R.type(hit.seg).divided ? hit.seg : null, at = hit ? hit.s : 0;
      if (!seg && p.kind === 'node') {
        seg = R.segsAt(p.id).find((o) => R.type(o).divided);
        if (seg) at = seg.from === p.id ? 0 : baseGeo(seg).len;
      }
      if (!seg) return null;
      const g = baseGeo(seg), q = G.polyAt(g.poly, g.cum, at);
      return { tx: q.tx, ty: q.ty };
    };
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    // joining at the far end (an on-ramp) or leaving from the near end (an off-ramp)
    for (const [p, o, into] of [[b, a, true], [a, b, false]]) {
      const d = along(p);
      if (!d) continue;
      // the highway direction the ramp's traffic goes: towards p when joining, away from p when leaving
      const vx = into ? p.x - o.x : o.x - p.x, vy = into ? p.y - o.y : o.y - p.y;
      const sg = d.tx * vx + d.ty * vy >= 0 ? 1 : -1, k = dist * 0.55;
      return into ? { x: p.x - d.tx * sg * k, y: p.y - d.ty * sg * k } : { x: p.x + d.tx * sg * k, y: p.y + d.ty * sg * k };
    }
    return null;
  };

  R.addRoad = function (startSnap, endSnap, ctrl, roadType, props) {
    return R.addPath(startSnap, endSnap, ctrl, Object.assign({ roadType, lanes: null, speedLimitMph: null }, props || {}));
  };
})();
