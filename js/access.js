// Access: where cars leave the road network for every place they can park, recorded for traffic.
// Nothing here is drawn; it is worked out from the map like the stalls are (PARKING_ACCESS_PLAN.md).
//
// MB.access.list() -> [{id, kind: 'lot' | 'pad' | 'yard' | 'driveway' | 'garage', owner,
//   entries: [{seg, s, side, kerb: [x, y], inner: [x, y], lanes: 'both' | 'in' | 'out', width,
//              drive (metres from the kerb to the lot), at? (round a painted lot's outline),
//              via? (painted paving it comes in over), manual?}],
//   aisles: {nodes: [[x, y]], edges: [[i, j]]}, spaces: [{at: [x, y], node, kind?}],
//   capacity, unreached (spaces no entry leads to), noWay (true: no road within reach)}]
//
// seg is a road segment id and s the distance along its drawn centre line (as roads.js measures);
// side is which side of it the entry is on (+1 = left of the way the road was drawn), so a car
// knows whether it turns across traffic. A painted lot finds its own way in: the edge nearest an
// ordinary road (not a highway or a ramp) within REACH metres, clear of junctions, a second entry
// if it runs a long way along the road; or the painted paving it already touches that reaches a
// road. Its owner can move, add, delete or turn off entries (surface.access: [{at, lanes}] |
// 'none'); otherwise everything is worked out afresh.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, G = MB.geom, P = MB.poly, R = MB.roads;
  const A = (MB.access = { REACH: 12 });
  const REACH = A.REACH, W2 = 6.5, W1 = 3.5, JUNCTION = 10, SECOND = 60, GRID = 3;
  const HARD = MB.surfaces.HARD;
  const RANK = { avenue: 4, 'collector-road': 4, 'residential-street': 3, 'one-way-street': 3, alley: 1, 'dirt-road': 1 };
  let rev = 0;
  // lots and driveways depend on the paving, the roads, the lots and the buildings on them
  D.on('op', (op) => {
    if (/^surfaces$|^roads\.|^lots$|^buildings$|^styleLibrary\./.test(op.path)) rev++;
  });
  D.on('load', () => rev++);

  const r2 = (p) => [U.r2(p[0]), U.r2(p[1])];
  // a road a car may turn off: not a highway, a ramp or a roundabout's ring
  const turnable = (seg) => { const t = R.type(seg); return !t.divided && !t.ramp && !t.ring; };
  // the roads near a box: [{seg, geo, half, box}]
  function roadsNear(box, reach, onlySeg) {
    const out = [];
    const one = onlySeg ? D.get(R.SEGS, onlySeg) : null;
    for (const seg of onlySeg ? (one ? [one] : []) : D.list(R.SEGS)) {
      if (!onlySeg && !turnable(seg)) continue;
      const geo = R.geo(seg);
      if (!geo || geo.poly.length < 2) continue;
      const half = R.dims(seg).roadway / 2, gb = geo.bbox, m = half + reach;
      if (gb[2] + m >= box[0] && gb[0] - m <= box[2] && gb[3] + m >= box[1] && gb[1] - m <= box[3]) out.push({ seg, geo, half });
    }
    return out;
  }
  // The road spot a point turns off at: {seg, s, side, kerb, d (from the carriageway edge)} or null.
  function roadAt(roads, x, y, reach) {
    let best = null;
    for (const r of roads) {
      const n = G.nearestOnPoly(r.geo.poly, x, y), d = n.d - r.half;
      if (d <= reach && (!best || d < best.d - 0.01)) best = { r, n, d };
    }
    if (!best) return null;
    const { r, n } = best, g = r.geo;
    const s = g.cum[n.i] + (g.cum[n.i + 1] - g.cum[n.i]) * n.f;
    const q0 = g.poly[n.i], q1 = g.poly[Math.min(g.poly.length - 1, n.i + 1)];
    const side = (q1[0] - q0[0]) * (y - n.y) - (q1[1] - q0[1]) * (x - n.x) >= 0 ? 1 : -1;
    const dl = n.d || 1;
    return { seg: r.seg, s, side, kerb: [n.x + ((x - n.x) / dl) * r.half, n.y + ((y - n.y) / dl) * r.half], d: Math.max(0, best.d), len: g.len };
  }
  // too near a junction to turn in there (the end of a segment where three or more roads meet)
  const nearJunction = (hit) => (hit.s < JUNCTION && R.segsAt(hit.seg.from).length >= 3) || (hit.s > hit.len - JUNCTION && R.segsAt(hit.seg.to).length >= 3);
  const entryOf = (hit, inner, extra) => Object.assign({ seg: hit.seg.id, s: U.r2(hit.s), side: hit.side, kerb: r2(hit.kerb), inner: r2(inner), lanes: 'both', width: W2, drive: U.r2(hit.d) }, extra);

  // ---- painted parking lots ------------------------------------------------------------------
  // points every metre round a ring: [{x, y, at, nx, ny}] with (nx, ny) pointing into the lot
  function perimeter(s) {
    const ring = s.polygon, shape = { polygon: ring, holes: s.holes || [] }, out = [];
    let at = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
      for (let d = 0.5; d < l; d += 1) {
        const x = a[0] + tx * d, y = a[1] + ty * d;
        let nx = -ty, ny = tx;
        if (!P.inShape(shape, x + nx * 0.5, y + ny * 0.5)) (nx = -nx), (ny = -ny);
        out.push({ x, y, at: at + d, nx, ny });
      }
      at += l;
    }
    return { pts: out, len: at };
  }
  // the point at a distance round the outline
  function pointAt(per, at) {
    const pts = per.pts;
    if (!pts.length) return null;
    const t = ((at % per.len) + per.len) % per.len;
    let best = pts[0];
    for (const p of pts) if (Math.abs(p.at - t) < Math.abs(best.at - t)) best = p;
    return best;
  }
  // the distance round a lot's outline of the point on it nearest (x, y), and how far that is
  A.atOf = function (s, x, y) {
    const per = perimeter(s);
    let best = null, bd = Infinity;
    for (const p of per.pts) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) (bd = d), (best = p);
    }
    return best ? { at: U.r2(best.at), d: bd } : null;
  };
  const cacheLot = new Map(); // surface id -> {key, value}
  // The ways into one painted lot (no stalls needed, so the striping can leave room for them).
  A.lotEntries = function (s) {
    if (!s || !s.polygon || s.polygon.length < 3) return [];
    const key = rev;
    const had = cacheLot.get(s.id);
    if (had && had.key === key && had.poly === s.polygon) return had.value;
    const value = lotEntries(s);
    cacheLot.set(s.id, { key, poly: s.polygon, value });
    return value;
  };
  function lotEntries(s) {
    if (s.access === 'none') return [];
    const per = perimeter(s), box = G.bbox(s.polygon, 2);
    const roads = roadsNear(box, REACH);
    // set by hand: each at its point round the outline, on whatever road is in reach (or none)
    if (Array.isArray(s.access)) {
      return s.access.map((m) => {
        const p = pointAt(per, m.at);
        if (!p) return null;
        const hit = roadAt(roads, p.x, p.y, REACH);
        const lanes = m.lanes === 'in' || m.lanes === 'out' ? m.lanes : 'both';
        const base = { at: U.r2(m.at), lanes, width: lanes === 'both' ? W2 : W1, manual: true };
        return hit ? entryOf(hit, [p.x, p.y], base) : Object.assign({ seg: null, s: null, side: 0, kerb: null, inner: r2([p.x, p.y]), drive: null }, base);
      }).filter(Boolean);
    }
    // already joined: painted paving it touches that itself reaches a road
    const S = MB.surfaces;
    const via = [];
    for (const o of D.list(S.PATH)) {
      if (o.id === s.id || !o.polygon || o.polygon.length < 3 || S.type(o).parking || !HARD[S.type(o).pat]) continue;
      if (!G.boxOverlap(G.bbox(o.polygon, 0.6), box)) continue;
      const oShape = { polygon: o.polygon, holes: o.holes || [] };
      const touch = per.pts.filter((p) => P.inShape(oShape, p.x - p.nx * 0.6, p.y - p.ny * 0.6) || P.inShape(oShape, p.x, p.y));
      if (!touch.length) continue;
      const oRoads = roadsNear(G.bbox(o.polygon, 2), 1.5);
      let best = null;
      for (const q of perimeter(o).pts) {
        const hit = roadAt(oRoads, q.x, q.y, 1.5);
        if (hit && !nearJunction(hit) && (!best || hit.d < best.d)) best = hit;
      }
      if (!best) continue;
      const inner = touch.reduce((m, p) => (Math.hypot(p.x - best.kerb[0], p.y - best.kerb[1]) < Math.hypot(m.x - best.kerb[0], m.y - best.kerb[1]) ? p : m), touch[0]);
      via.push(entryOf(best, [inner.x, inner.y], { at: U.r2(inner.at), via: o.id }));
    }
    if (via.length) return via;
    // the lot's own edge nearest a road: runs of outline in reach of one road, clear of junctions
    const hits = per.pts.map((p) => {
      const hit = roadAt(roads, p.x, p.y, REACH);
      return hit && !nearJunction(hit) ? Object.assign(hit, { p }) : null;
    });
    const runs = [];
    let cur = null;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (h && cur && cur.seg === h.seg.id) cur.pts.push(h);
      else {
        if (cur) runs.push(cur);
        cur = h ? { seg: h.seg.id, pts: [h] } : null;
      }
    }
    if (cur) runs.push(cur);
    // the outline is a loop: a run through its starting point is one run
    if (runs.length > 1 && hits[0] && hits[hits.length - 1] && runs[0].seg === runs[runs.length - 1].seg) runs[0].pts = runs.pop().pts.concat(runs[0].pts);
    let best = null, bestScore = Infinity;
    for (const run of runs) {
      if (run.pts.length < W1 + 1) continue;
      const mean = run.pts.reduce((t, h) => t + h.d, 0) / run.pts.length;
      const score = mean - (RANK[run.pts[0].seg.roadType] || 2) * 1.5 - Math.min(run.pts.length, 30) * 0.05;
      if (score < bestScore) (bestScore = score), (best = run);
    }
    if (!best) return [];
    const n = best.pts.length, width = n >= W2 + 1 ? W2 : W1;
    const span = Math.abs(best.pts[n - 1].s - best.pts[0].s);
    const at = (f) => best.pts[Math.min(n - 1, Math.max(0, Math.round((n - 1) * f)))];
    const picks = span > SECOND && n >= 2 * (W2 + 4) ? [at(0.22), at(0.78)] : [at(0.5)];
    return picks.map((h) => entryOf(h, [h.p.x, h.p.y], { at: U.r2(h.p.at), width }));
  }
  // where an entry runs into the lot: a strip its width, from the edge in past the first row of
  // stalls (surfaces.js leaves the stalls out of it). [[x, y] x 4] in the lot's plane.
  A.corridor = function (s, e) {
    if (!e.inner) return null;
    const per = perimeter(s);
    const p = e.at != null ? pointAt(per, e.at) : null;
    let nx = p ? p.nx : 0, ny = p ? p.ny : 0;
    if (e.kerb) {
      const dx = e.inner[0] - e.kerb[0], dy = e.inner[1] - e.kerb[1], l = Math.hypot(dx, dy);
      if (l > 0.3 && !p) (nx = dx / l), (ny = dy / l);
    }
    if (!nx && !ny) return null;
    const tx = -ny, ty = nx, hw = e.width / 2, deep = 6.2, [x, y] = e.inner;
    return [[x + tx * hw - nx * 0.5, y + ty * hw - ny * 0.5], [x - tx * hw - nx * 0.5, y - ty * hw - ny * 0.5], [x - tx * hw + nx * deep, y - ty * hw + ny * deep], [x + tx * hw + nx * deep, y + ty * hw + ny * deep]];
  };

  // ---- the driving lanes inside a lot --------------------------------------------------------
  // A lattice GRID metres apart over the drivable ground, in the lot's own frame (u, v), each point
  // joined to its eight neighbours where the way between is drivable too. f: {toW(u, v), u0, u1,
  // v0, v1, ok(u, v)}. Entries and spaces are then hooked on to their nearest lattice point.
  function lattice(f) {
    const nodes = [], idx = new Map(), edges = [];
    const nu = Math.max(1, Math.ceil((f.u1 - f.u0) / GRID)), nv = Math.max(1, Math.ceil((f.v1 - f.v0) / GRID));
    if (nu * nv > 40000) return { nodes, edges };
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = f.u0 + ((f.u1 - f.u0) * i) / nu, v = f.v0 + ((f.v1 - f.v0) * j) / nv;
      if (!f.ok(u, v)) continue;
      idx.set(i + ',' + j, nodes.length);
      nodes.push({ u, v, i, j });
    }
    for (const n of nodes) for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const m = idx.get(n.i + di + ',' + (n.j + dj));
      if (m == null) continue;
      const o = nodes[m];
      if (f.ok((n.u + o.u) / 2, (n.v + o.v) / 2)) edges.push([idx.get(n.i + ',' + n.j), m]);
    }
    return { nodes: nodes.map((n) => f.toW(n.u, n.v)), edges };
  }
  // hook a point on to the nearest lattice point within reach; returns its index or -1
  function hook(g, p, reach, extra) {
    let best = -1, bd = reach;
    for (let i = 0; i < g.nodes.length; i++) {
      const d = Math.hypot(g.nodes[i][0] - p[0], g.nodes[i][1] - p[1]);
      if (d < bd) (bd = d), (best = i);
    }
    if (best < 0) return -1;
    g.nodes.push(r2(p));
    const k = g.nodes.length - 1;
    g.edges.push([best, k]);
    if (extra) extra(k);
    return k;
  }
  // finish a place: hook entries and spaces on, and count the spaces no entry leads to
  function finish(place, g, entries, spaces, spaceReach) {
    const ents = [];
    for (const e of entries) ents.push(e.inner ? hook(g, e.inner, 8) : -1);
    for (const sp of spaces) sp.node = hook(g, sp.from || sp.at, spaceReach || 5);
    // reached from an entry?
    const adj = new Map();
    for (const [a, b] of g.edges) {
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a).push(b);
      adj.get(b).push(a);
    }
    const seen = new Set(ents.filter((k) => k >= 0)), todo = [...seen];
    while (todo.length) for (const m of adj.get(todo.pop()) || []) if (!seen.has(m)) (seen.add(m), todo.push(m));
    let unreached = 0;
    for (const sp of spaces) {
      if (sp.node < 0 || !seen.has(sp.node)) unreached++;
      delete sp.from;
    }
    entries.forEach((e, i) => (e.node = ents[i]));
    return Object.assign(place, {
      entries, spaces: spaces.map((sp) => Object.assign(sp, { at: r2(sp.at) })),
      aisles: { nodes: g.nodes.map(r2), edges: g.edges }, capacity: spaces.length, unreached, noWay: !entries.some((e) => e.seg),
    });
  }

  function lotPlace(s) {
    const S = MB.surfaces, pk = S.parking(s), entries = A.lotEntries(s).map((e) => Object.assign({}, e));
    const shape = { polygon: s.polygon, holes: s.holes || [] }, quads = pk.quads || [];
    const ang = S.angle(s), cs = Math.cos(ang), sn = Math.sin(ang), o = s.polygon[0];
    const toW = (u, v) => [o[0] + u * cs - v * sn, o[1] + u * sn + v * cs];
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of s.polygon) {
      const dx = p[0] - o[0], dy = p[1] - o[1], u = dx * cs + dy * sn, v = dy * cs - dx * sn;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const inQuad = (q, x, y) => {
      let pos = 0, neg = 0;
      for (let i = 0; i < 4; i++) {
        const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
        if (c > 0) pos++;
        else if (c < 0) neg++;
      }
      return !(pos && neg);
    };
    const qbox = quads.map((q) => G.bbox(q));
    const ok = (u, v) => {
      const [x, y] = toW(u, v);
      if (!P.inShape(shape, x, y)) return false;
      for (let i = 0; i < quads.length; i++) {
        const b = qbox[i];
        if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
        if (inQuad(quads[i], x, y)) return false;
      }
      return true;
    };
    const g = lattice({ toW, u0, u1, v0, v1, ok });
    // each stall reached from just out in front of its mouth
    const spaces = pk.spaces.map((sp, i) => {
      const m = pk.mouths && pk.mouths[i], at = [sp[0], sp[1]];
      const from = m ? [m[0] + (m[0] - sp[0]) * 0.35, m[1] + (m[1] - sp[1]) * 0.35] : at;
      return { at, deg: sp[2], from };
    });
    return finish({ id: s.id, kind: 'lot', owner: s.id }, g, entries, spaces);
  }

  // ---- the other kinds of parking (furniture.js lays them out) ------------------------------
  // an entry where a lot's frontage meets its road: u along the frontage of a laid-out lot y
  function frontEntry(y, u, inner, extra) {
    if (!y.seg) return Object.assign({ seg: null, s: null, side: 0, kerb: null, inner: r2(inner), lanes: 'both', width: W2, drive: null }, extra);
    const p = y.world(u, 0), hit = roadAt(roadsNear(G.bbox([p], 30), 30, y.seg.id), p[0], p[1], 30);
    return hit ? entryOf(hit, inner, extra) : Object.assign({ seg: y.seg.id, s: null, side: y.side || 0, kerb: null, inner: r2(inner), lanes: 'both', width: W2, drive: null }, extra);
  }
  // a laid-out lot's drivable rectangles and stall rectangles, in its own (u, v) frame
  function rectPlace(y, place, drivable, stalls, entries, extraSpaces) {
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const r of drivable) { u0 = Math.min(u0, r.u0); u1 = Math.max(u1, r.u1); v0 = Math.min(v0, r.v0); v1 = Math.max(v1, r.v1); }
    if (!(u1 > u0)) return finish(place, { nodes: [], edges: [] }, entries, []);
    const inR = (r, u, v) => u >= r.u0 && u <= r.u1 && v >= r.v0 && v <= r.v1;
    const ok = (u, v) => drivable.some((r) => inR(r, u, v)) && !stalls.some((r) => inR(r, u, v));
    const g = lattice({ toW: y.world, u0, u1, v0, v1, ok });
    const spaces = stalls.map((r) => ({ at: y.world((r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2) })).concat(extraSpaces || []);
    return finish(place, g, entries, spaces, 6);
  }
  function padPlace(b, y) {
    const entries = y.entries.map((en) => {
      const u = (en.u0 + en.u1) / 2, inner = y.world(u, y.strip || 1);
      const w = en.u1 - en.u0;
      return frontEntry(y, u, inner, { width: U.r2(w), lanes: en.way === 1 ? 'in' : en.way === -1 ? 'out' : 'both' });
    });
    const drivable = y.paved.concat(y.entries.map((en) => ({ u0: en.u0, u1: en.u1, v0: 0, v1: Math.max(en.v1 || 0, (y.strip || 1) + 0.5) })));
    if (y.lane) drivable.push({ u0: y.lane.u - y.lane.w / 2, u1: y.lane.u + y.lane.w / 2, v0: y.lane.v0, v1: y.lane.v1 });
    return rectPlace(y, { id: 'pad:' + b.id, kind: 'pad', owner: b.id }, drivable, y.stalls, entries);
  }
  function yardPlace(b, y) {
    const gu = (y.gate.u0 + y.gate.u1) / 2;
    const entries = [frontEntry(y, gu, y.world(gu, 1), { width: U.r2(y.gate.u1 - y.gate.u0) })];
    const drivable = [y.court].concat(y.lane ? [y.lane] : []).filter(Boolean);
    // a truck backs up to each loading dock
    const docks = y.docks.map((du) => ({ at: y.world(du, y.wall.v - 1), kind: 'dock' }));
    return rectPlace(y, { id: 'yard:' + b.id, kind: 'yard', owner: b.id }, drivable, y.stalls, entries, docks);
  }
  function drivePlace(b, d) {
    const r = d.drive, uc = (r.u0 + r.u1) / 2, len = r.v1 - Math.max(0, r.v0);
    const entries = [frontEntry(d, uc, d.world(uc, Math.max(0, r.v0)), { width: U.r2(r.u1 - r.u0), lanes: 'both' })];
    const nodes = [], edges = [];
    for (let v = Math.max(0, r.v0); v <= r.v1 - 0.5; v += GRID) {
      nodes.push(d.world(uc, v));
      if (nodes.length > 1) edges.push([nodes.length - 2, nodes.length - 1]);
    }
    const n = U.clamp(Math.floor(len / 5.5), 1, 3);
    const spaces = Array.from({ length: n }, (_, i) => ({ at: d.world(uc, r.v1 - 2.8 - i * 5.5) }));
    return finish({ id: 'drive:' + b.id, kind: 'driveway', owner: b.id }, { nodes, edges }, entries, spaces, 4);
  }
  function garagePlace(b) {
    const lot = D.get('lots', b.lot);
    if (!lot || !lot.front || lot.front.length < 2) return null;
    const a = lot.front[0], e = lot.front[1], len = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
    const u = [(e[0] - a[0]) / len, (e[1] - a[1]) / len];
    let v = [-u[1], u[0]];
    const cen = P.centroid(lot.polygon);
    if ((cen[0] - a[0]) * v[0] + (cen[1] - a[1]) * v[1] < 0) v = [-v[0], -v[1]];
    const y = { world: (pu, pv) => [a[0] + u[0] * pu + v[0] * pv, a[1] + u[1] * pu + v[1] * pv], seg: lot.frontageSegment ? R.seg(lot.frontageSegment) : null, side: 0 };
    const fp = b.resolved.footprint, inner = y.world(len / 2, 1);
    const entries = [frontEntry(y, len / 2, inner, {})];
    // a parking garage's ramps aren't laid out: its spaces are counted, not placed
    const cap = Math.round((Math.abs(P.area(fp)) * (b.resolved.floors || 1)) / 28);
    const place = finish({ id: 'garage:' + b.id, kind: 'garage', owner: b.id }, { nodes: [r2(inner)], edges: [] }, entries, []);
    return Object.assign(place, { capacity: cap, unreached: 0 });
  }

  // ---- everything ------------------------------------------------------------------------------
  let all = null, allRev = -1;
  const lotCache = new Map();
  A.lot = function (s) {
    const c = lotCache.get(s.id);
    if (c && c.rev === rev) return c.value;
    const value = lotPlace(s);
    lotCache.set(s.id, { rev, value });
    return value;
  };
  A.list = function () {
    if (all && allRev === rev) return all;
    const out = [];
    const S = MB.surfaces, F = MB.furniture, B = MB.buildings;
    for (const s of D.list(S.PATH)) if (S.type(s).parking && s.polygon && s.polygon.length > 2) out.push(A.lot(s));
    if (F) for (const b of D.list('buildings')) {
      if (!b.resolved) continue;
      const y = F.yard(b);
      if (y) { out.push(yardPlace(b, y)); continue; }
      const pd = F.pad(b);
      if (pd) { out.push(padPlace(b, pd)); continue; }
      if (B.character(B.type(b.buildingType)) === 'garage') {
        const gp = garagePlace(b);
        if (gp) out.push(gp);
        continue;
      }
      const d = F.dress(b);
      if (d && d.drive) out.push(drivePlace(b, d));
    }
    all = out;
    allRev = rev;
    return out;
  };
})();
