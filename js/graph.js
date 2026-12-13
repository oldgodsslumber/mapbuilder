// A node-and-segment graph over two world collections (roads use one, rail another): derived
// adjacency and flattened geometry, hit testing, and the edits that keep the graph consistent
// (splitting at crossings, merging nodes, cleaning up orphans).
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc;

  // opts: {name, NODES, SEGS, nodePrefix, segPrefix, halfWidth(seg)}
  MB.makeGraph = function (opts) {
    const NODES = opts.NODES, SEGS = opts.SEGS;
    const R = { name: opts.name, NODES, SEGS };
    const NEAR = 0.5; // meters: closer than this to an existing node counts as that node

    let adj = null; // nodeId -> [segment]
    const geoCache = new Map(); // segId -> geometry

    D.on('load', () => {
      adj = null;
      geoCache.clear();
    });
    D.on('op', (op) => {
      if (op.path === NODES) {
        if (op.t === 'upd') {
          for (const s of R.segsAt(op.id)) geoCache.delete(s.id);
        } else adj = null;
      } else if (op.path === SEGS) {
        geoCache.delete(op.t === 'upd' ? op.id : op.obj.id);
        adj = null;
      }
    });

    R.node = (id) => D.get(NODES, id);
    R.seg = (id) => D.get(SEGS, id);
    R.segsAt = function (nodeId) {
      if (!adj) {
        adj = new Map();
        for (const s of D.list(SEGS)) {
          for (const n of [s.from, s.to]) {
            let a = adj.get(n);
            if (!a) adj.set(n, (a = []));
            a.push(s);
          }
        }
      }
      return adj.get(nodeId) || [];
    };

    R.points = function (seg) {
      const a = R.node(seg.from), b = R.node(seg.to);
      return [[a.x, a.y], ...(seg.curve || []), [b.x, b.y]];
    };

    // Flattened centerline of a segment: {P, poly, cum, len, bbox}.
    R.geo = function (seg) {
      let g = geoCache.get(seg.id);
      if (g) return g;
      const P = R.points(seg);
      let poly;
      if (P.length === 2) poly = [P[0], P[1]];
      else {
        let rough = 0;
        for (let i = 1; i < P.length; i++) rough += G.dist(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]);
        poly = G.flatten(P, U.clamp(Math.ceil(rough / 3), 8, 64));
      }
      const cum = G.cum(poly);
      g = { P, poly, cum, len: cum[cum.length - 1], bbox: G.bbox(poly) };
      geoCache.set(seg.id, g);
      return g;
    };
    // The graph's own flattening, whose points step evenly in the curve parameter t. A graph may
    // replace R.geo with geometry drawn differently, as long as point k of n stands at k/n of the
    // way along this one (roads.js eases highway ramps sideways into their merge that way): t,
    // splits and crossings are always worked out on this one, at the same distance along.
    const ownGeo = R.geo;
    R.baseGeo = ownGeo;
    // t at where `n` (G.nearestOnPoly on g = R.geo(s)) lies along segment s
    const tAt = (s, g, n) => {
      const f = (n.i + n.f) / (g.poly.length - 1), bg = ownGeo(s);
      if (g === bg) return f;
      const want = f * bg.len, c = bg.cum;
      let i = 0;
      while (i < c.length - 2 && c[i + 1] < want) i++;
      const seg = c[i + 1] - c[i];
      return (i + (seg > 0 ? U.clamp((want - c[i]) / seg, 0, 1) : 0)) / (bg.poly.length - 1);
    };
    // Curve parameter t (0..1) <-> distance along the segment in meters.
    R.tToDist = function (seg, t) {
      const g = ownGeo(seg);
      const f = U.clamp(t, 0, 1) * (g.poly.length - 1);
      const i = Math.min(g.poly.length - 2, Math.floor(f));
      return g.cum[i] + (g.cum[i + 1] - g.cum[i]) * (f - i);
    };
    R.distToT = function (seg, s) {
      const g = R.geo(seg);
      const p = G.polyAt(g.poly, g.cum, s);
      return (p.i + p.f) / (g.poly.length - 1);
    };

    // ---- hit testing -------------------------------------------------------------------------

    R.hitNode = function (x, y, radius, exclude) {
      let best = null, bd = radius;
      for (const n of D.list(NODES)) {
        if (exclude && exclude.has(n.id)) continue;
        const d = Math.hypot(n.x - x, n.y - y);
        if (d <= bd) {
          bd = d;
          best = n;
        }
      }
      return best;
    };

    // Nearest segment within tol meters (measured from its surface edge when useWidth is set).
    R.hitSegment = function (x, y, tol, useWidth, exclude) {
      let best = null;
      for (const s of D.list(SEGS)) {
        if (exclude && exclude.has(s.id)) continue;
        const g = R.geo(s);
        const reach = tol + (useWidth ? opts.halfWidth(s) : 0);
        const b = g.bbox;
        if (x < b[0] - reach || x > b[2] + reach || y < b[1] - reach || y > b[3] + reach) continue;
        const n = G.nearestOnPoly(g.poly, x, y);
        if (n.d > reach) continue;
        if (!best || n.d < best.d) {
          const a = g.poly[n.i], b2 = g.poly[n.i + 1];
          // which side of the direction of travel the point is on: +1 left, -1 right
          const side = (b2[0] - a[0]) * (y - a[1]) - (b2[1] - a[1]) * (x - a[0]) >= 0 ? 1 : -1;
          best = { seg: s, d: n.d, x: n.x, y: n.y, t: tAt(s, g, n), s: g.cum[n.i] + (g.cum[n.i + 1] - g.cum[n.i]) * n.f, side };
        }
      }
      return best;
    };

    // ---- graph edits (call inside a transaction) -------------------------------------------

    function newNode(x, y, props) {
      return D.add(NODES, Object.assign({ id: D.uid(opts.nodePrefix, NODES), x: U.r2(x), y: U.r2(y) }, props || {})).id;
    }
    const roundCurve = (c) => c.map((p) => [U.r2(p[0]), U.r2(p[1])]);

    // Split a segment at one or more curve parameters; returns the new node ids in ascending t.
    // nodeProps: the new nodes' extra fields, or a function (seg, t) giving them per cut.
    R.splitSegment = function (segId, ts, nodeProps) {
      const seg = R.seg(segId);
      const sorted = ts.slice().sort((a, b) => a - b);
      const proto = U.clone(seg);
      const oldLen = ownGeo(seg).len;
      const cuts = sorted.map((t) => R.tToDist(seg, t) / (oldLen || 1)); // as fractions of length
      let rest = R.points(seg);
      let prev = seg.from, t0 = 0;
      const pieces = [], nodes = [];
      for (const t of sorted) {
        const [L, Rt] = G.splitBez(rest, (t - t0) / (1 - t0));
        const p = L[L.length - 1];
        const nid = newNode(p[0], p[1], typeof nodeProps === 'function' ? nodeProps(seg, t) : nodeProps);
        pieces.push({ from: prev, to: nid, curve: L.slice(1, -1) });
        prev = nid;
        rest = Rt;
        t0 = t;
        nodes.push(nid);
      }
      pieces.push({ from: prev, to: seg.to, curve: rest.slice(1, -1) });
      D.update(SEGS, segId, { to: pieces[0].to, curve: roundCurve(pieces[0].curve) });
      const ids = [segId];
      for (let i = 1; i < pieces.length; i++) {
        const id = D.uid(opts.segPrefix, SEGS);
        D.add(SEGS, Object.assign({}, U.clone(proto), { id, from: pieces[i].from, to: pieces[i].to, curve: roundCurve(pieces[i].curve) }));
        ids.push(id);
      }
      // Things attached along the segment (zones, markings, stations) follow their piece.
      MB.bus.emit('graph-split', { graph: R, segId, pieces: ids, cuts: [0, ...cuts, 1] });
      return nodes;
    };

    // Turn a snap result ({kind:'node'|'seg'|'free', x, y, id}) into a node id, creating or
    // splitting as needed. Segment snaps are re-found by position, since earlier splits in the
    // same edit may have replaced the segment that was originally under the cursor. splitProps
    // (seg, t) gives a node made by splitting a segment its fields (levels.js: the segment's height there).
    R.resolveSnap = function (snap, nodeProps, splitProps) {
      if (snap.kind === 'node' && R.node(snap.id)) return snap.id;
      if (snap.kind !== 'free') {
        const near = R.hitNode(snap.x, snap.y, 0.3);
        if (near) return near.id;
      }
      if (snap.kind === 'seg') {
        const hit = R.hitSegment(snap.x, snap.y, 0.5, false);
        if (hit) return R.splitSegment(hit.seg.id, [hit.t], splitProps || nodeProps)[0];
      }
      return newNode(snap.x, snap.y, nodeProps);
    };

    // Add a path from one snap to another (optionally through a curve control point). Wherever
    // it crosses an existing segment that `crosses(seg)` accepts, both are split and joined at a
    // new node, unless `passes(seg, {ta, tb, x, y}, a, b)` says the path goes over or under it there.
    // o.splitProps(seg, t): fields for nodes made by splitting a segment. Returns {segIds, startNode, endNode}.
    R.addPath = function (startSnap, endSnap, ctrl, props, o) {
      o = o || {};
      const aId = R.resolveSnap(startSnap, o.nodeProps, o.splitProps);
      const bId = R.resolveSnap(endSnap, o.nodeProps, o.splitProps);
      if (aId === bId) return null;
      const a = R.node(aId), b = R.node(bId);
      const P = [[a.x, a.y], ...(ctrl ? [[ctrl.x, ctrl.y]] : []), [b.x, b.y]];
      const poly = G.flatten(P, 48);
      const nA = poly.length - 1;
      const len = G.polyLen(poly);
      const box = G.bbox(poly, 0.01);

      const hits = [];
      for (const s of D.list(SEGS)) {
        if (o.crosses && !o.crosses(s)) continue;
        const g = R.geo(s);
        if (!G.boxOverlap(box, g.bbox)) continue;
        const nB = g.poly.length - 1;
        for (let i = 0; i < nA; i++) {
          for (let j = 0; j < nB; j++) {
            const x = G.segInt(poly[i], poly[i + 1], g.poly[j], g.poly[j + 1]);
            if (!x) continue;
            const ta = (i + x.t) / nA, tb = tAt(s, g, { i: j, f: x.u });
            let nodeId = null;
            if (tb * g.len < NEAR) nodeId = s.from;
            else if ((1 - tb) * g.len < NEAR) nodeId = s.to;
            if (nodeId === aId || nodeId === bId) continue; // just the path meeting its own end node
            if (ta * len < NEAR || (1 - ta) * len < NEAR) continue;
            if (o.passes && o.passes(s, { ta, tb, x: poly[i][0] + (poly[i + 1][0] - poly[i][0]) * x.t, y: poly[i][1] + (poly[i + 1][1] - poly[i][1]) * x.t }, a, b)) continue;
            hits.push({ ta, segId: s.id, tb, nodeId });
          }
        }
      }

      // Split each crossed segment once, at all of its crossing points.
      const bySeg = new Map();
      for (const h of hits) {
        if (h.nodeId) continue;
        if (!bySeg.has(h.segId)) bySeg.set(h.segId, []);
        bySeg.get(h.segId).push(h);
      }
      for (const [segId, list] of bySeg) {
        list.sort((p, q) => p.tb - q.tb);
        // Drop near-duplicate crossings (the same crossing found on two adjacent flattened pieces).
        const uniq = list.filter((h, i) => i === 0 || h.tb - list[i - 1].tb > 1e-6);
        const ids = R.splitSegment(segId, uniq.map((h) => h.tb), o.splitProps || o.nodeProps);
        uniq.forEach((h, i) => (h.nodeId = ids[i]));
      }

      const chain = hits.filter((h) => h.nodeId).sort((p, q) => p.ta - q.ta);
      const made = [];
      let rest = P, t0 = 0, prev = aId;
      // a straight piece laid exactly along an existing straight segment adds nothing
      const twin = (p, q) => D.list(SEGS).some((x) => !(x.curve && x.curve.length) && ((x.from === p && x.to === q) || (x.from === q && x.to === p)));
      const emit = (to, pts) => {
        if (to === prev) return;
        if (pts.length === 2 && twin(prev, to)) {
          prev = to;
          return;
        }
        const seg = Object.assign({ id: D.uid(opts.segPrefix, SEGS), from: prev, to, curve: roundCurve(pts.slice(1, -1)) }, U.clone(props || {}));
        D.add(SEGS, seg);
        made.push(seg.id);
        prev = to;
      };
      for (const h of chain) {
        if (h.nodeId === prev || h.ta <= t0) continue;
        const [L, Rt] = G.splitBez(rest, (h.ta - t0) / (1 - t0));
        emit(h.nodeId, L);
        rest = Rt;
        t0 = h.ta;
      }
      emit(bId, rest);
      return { segIds: made, startNode: aId, endNode: bId };
    };

    R.deleteSegment = function (id) {
      const s = R.seg(id);
      if (!s) return;
      D.remove(SEGS, id);
      for (const n of [s.from, s.to]) if (R.node(n) && R.segsAt(n).length === 0) D.remove(NODES, n);
    };

    R.deleteNode = function (id) {
      for (const s of R.segsAt(id).slice()) R.deleteSegment(s.id);
      if (R.node(id)) D.remove(NODES, id);
    };

    // Move every segment end from `drop` onto `keep`, removing any segment that would loop.
    R.mergeNodes = function (keep, drop) {
      if (keep === drop) return;
      for (const s of R.segsAt(drop).slice()) {
        const other = s.from === drop ? s.to : s.from;
        const straight = !(s.curve && s.curve.length);
        if (other === keep) D.remove(SEGS, s.id);
        else if (straight && R.segsAt(keep).some((x) => x.id !== s.id && !(x.curve && x.curve.length) && (x.from === other || x.to === other))) D.remove(SEGS, s.id); // would lie on top of a road already there
        else D.update(SEGS, s.id, s.from === drop ? { from: keep } : { to: keep });
      }
      D.remove(NODES, drop);
    };

    R.reverse = function (seg) {
      D.update(SEGS, seg.id, { from: seg.to, to: seg.from, curve: (seg.curve || []).slice().reverse() });
      MB.bus.emit('graph-reverse', { graph: R, segId: seg.id });
    };

    R.totalLength = function () {
      let l = 0;
      for (const s of D.list(SEGS)) l += R.geo(s).len;
      return l;
    };

    return R;
  };
})();
