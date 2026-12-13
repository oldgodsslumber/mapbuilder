// Zones and lots. A zone is painted along one side of a road segment (use + density); its
// frontage is split into evenly sized lots, each clipped against roads and neighbouring lots.
// Lots are derived data: they are regenerated inside the same transaction as any edit that
// affects them, so they always match the roads and undo cleanly.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads, V = MB.view, P = MB.poly, T = MB.tools;
  const ZONES = 'zones', LOTS = 'lots';
  const Z = (MB.zones = { ZONES, LOTS, blockers: [], dirtyBoxFns: [], beforeDerive: [] });

  Z.USES = [
    { id: 'residential', name: 'Residential', color: '#5fbf6a' },
    { id: 'commercial', name: 'Commercial', color: '#5a9bf0' },
    { id: 'office', name: 'Office', color: '#4fd0d0' },
    { id: 'industrial', name: 'Industrial', color: '#e0b84a' },
    // hidden: not offered for zoning any more (civic buildings are placed by hand); zones a map
    // already has keep it and still build
    { id: 'civic', name: 'Civic', color: '#b58cf0', hidden: true },
  ];
  // [id, name] choices for a zone-use picker: the uses on offer, plus `cur` if it is a hidden one
  Z.pickUses = (cur) => Z.USES.filter((u) => !u.hidden || u.id === cur).map((u) => [u.id, u.name]);
  // "estate" is the roomiest: a few large lots along a street, for mansions and grand houses.
  Z.DENSITIES = ['estate', 'low', 'medium', 'high'];
  // Target lot frontage and depth in meters.
  const SPEC = {
    residential: { estate: [48, 62], low: [26, 40], medium: [18, 34], high: [24, 36] },
    // low: roadside pads, about 0.7 acre: parking on three sides, a drive-through, a patio
    commercial: { low: [46, 60], medium: [12, 28], high: [26, 36] },
    office: { low: [26, 36], medium: [32, 40], high: [40, 46] },
    // low: workshops and small warehouses (about 0.6 acre); medium: warehouses (1.6 acres);
    // high: plants (5.5 acres; a double lot, 11 acres, holds a distribution center)
    industrial: { low: [40, 60], medium: [68, 95], high: [130, 170] },
    civic: { low: [36, 42], medium: [40, 46], high: [46, 50] },
  };
  // A biome may lay out its own lots (Old Town's are a fraction of a suburban one).
  Z.spec = (use, density, biomeId) => {
    const biome = biomeId && D.get('styleLibrary.biomes', biomeId);
    const own = biome && biome.lots && biome.lots[use] && biome.lots[use][density];
    if (own && own[0] > 3 && own[1] > 3) return { width: +own[0], depth: +own[1] };
    const table = SPEC[use] || SPEC.residential;
    // only homes come in estate size; anything else zoned "estate" is laid out as low density
    const s = table[density] || (density === 'estate' && table.low) || SPEC.residential.medium;
    return { width: s[0], depth: s[1] };
  };
  // The biome a zone builds in: its own, else the one painted under the middle of its street.
  Z.biomeOf = function (zone, segId) {
    if (zone && zone.biome) return zone.biome;
    const seg = R.seg(segId || (zone && zone.segment));
    if (!seg || !MB.buildings) return D.world.meta.baseBiome;
    const g = R.geo(seg), a = g.poly[0], b = g.poly[g.poly.length - 1];
    return MB.buildings.biomeAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  };
  Z.use = (id) => Z.USES.find((u) => u.id === id) || Z.USES[0];
  const GAP = 0.5; // meters between the sidewalk edge and the lot line
  const MIN_LOT_AREA = 60;

  Z.zoneAt = (segId, side) => D.list(ZONES).find((z) => z.segment === segId && z.side === side);
  Z.lotsOf = (zoneId) => D.list(LOTS).filter((l) => l.zone === zoneId);

  // Zone (or re-zone) one side of a segment. side: 1 = left of the segment's direction, -1 = right.
  Z.setZone = function (segId, side, use, density, extra) {
    const seg = R.seg(segId);
    if (seg && (R.type(seg).ring || seg.roundabout)) return; // roundabout rings carry no frontage (alleys may be zoned by hand)
    const cur = Z.zoneAt(segId, side);
    const spec = Z.spec(use, density, (extra && extra.biome) || Z.biomeOf(extra && 'biome' in extra ? null : cur, segId));
    const patch = Object.assign({ use, density, depth: spec.depth }, extra || {});
    if (cur) D.update(ZONES, cur.id, patch);
    else D.add(ZONES, Object.assign({ id: D.uid('z', ZONES), biome: null, segment: segId, side, polygon: [] }, patch));
  };
  Z.clearZone = function (segId, side) {
    const cur = Z.zoneAt(segId, side);
    if (cur) Z.removeZone(cur);
  };
  Z.removeZone = function (zone) {
    for (const l of Z.lotsOf(zone.id)) if (!(Z.beforeRemoveLot && Z.beforeRemoveLot(l))) D.remove(LOTS, l.id);
    D.remove(ZONES, zone.id);
  };

  // ---- attached data follows road edits ----------------------------------------------------

  MB.bus.on('graph-split', ({ graph, segId, pieces }) => {
    if (graph !== R) return;
    for (const z of D.list(ZONES).filter((z) => z.segment === segId)) {
      for (let i = 1; i < pieces.length; i++) D.add(ZONES, Object.assign(U.clone(z), { id: D.uid('z', ZONES), segment: pieces[i], polygon: [] }));
    }
  });
  MB.bus.on('graph-reverse', ({ graph, segId }) => {
    if (graph !== R) return;
    for (const z of D.list(ZONES).filter((z) => z.segment === segId)) D.update(ZONES, z.id, { side: -z.side });
  });

  // ---- lot generation ----------------------------------------------------------------------

  const corridorCache = new Map();
  function corridor(seg) {
    const g = R.geo(seg), total = R.dims(seg).total;
    let c = corridorCache.get(seg.id);
    if (!c || c.geo !== g || c.total !== total) {
      c = { geo: g, total, shapes: P.buffer(g.poly, total / 2 + 0.2), bbox: G.bbox(g.poly, total / 2 + 0.2) };
      corridorCache.set(seg.id, c);
    }
    return c;
  }
  D.on('load', () => {
    corridorCache.clear();
    // A map from an older version asks for its lots to be laid out again at the current sizes.
    if (D.world && D.world.pendingRelot) {
      setTimeout(() => {
        if (!D.world || !D.world.pendingRelot || D.inTx()) return;
        delete D.world.pendingRelot;
        Z.regenerateAll();
        D.clearHistory(); // part of opening the file, not an edit to undo
      }, 0);
    }
  });
  Z.roadCorridor = (seg) => corridor(seg).shapes;

  // How far lots start from a segment end, so corner lots don't sit in the cross street.
  function clearance(seg, nodeId) {
    const others = R.segsAt(nodeId).filter((s) => s !== seg);
    if (!others.length) return 0;
    if (others.length === 1) {
      // A road simply continuing (split, or a gentle bend) needs no gap.
      const dirOut = (s) => {
        const g = R.geo(s);
        const a = s.from === nodeId ? g.poly[0] : g.poly[g.poly.length - 1];
        const b = s.from === nodeId ? g.poly[1] : g.poly[g.poly.length - 2];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      };
      const d1 = dirOut(seg), d2 = dirOut(others[0]);
      if (d1[0] * d2[0] + d1[1] * d2[1] < -0.8) return 0;
    }
    let w = 0;
    for (const s of others) w = Math.max(w, R.dims(s).total / 2);
    return w + 1;
  }

  // Points along one side of a segment between distances s0..s1, `off` meters from the centerline.
  function sideLine(g, side, s0, s1, off) {
    const out = [];
    const n = Math.max(1, Math.ceil((s1 - s0) / 4));
    for (let i = 0; i <= n; i++) {
      const p = G.polyAt(g.poly, g.cum, s0 + ((s1 - s0) * i) / n);
      out.push([p.x - p.ty * side * off, p.y + p.tx * side * off]);
    }
    return out;
  }

  // Where two zoned streets back onto each other (parallel streets close together, or streets
  // running together at a narrow angle) the ground between them is shared out down the middle:
  // a lot only reaches as far back as it is nearer its own street than the other one. Without
  // this, whichever street was zoned first took its full depth and the other got the scraps.
  // Streets meeting at a corner are left alone: there the corner lot keeps its square shape.
  const BACK_GAP = 0.3, MIN_LOT_DEPTH = 12;
  function frontsOf(zones) {
    const out = [];
    for (const z of zones) {
      const seg = R.seg(z.segment);
      if (!seg) continue;
      const g = R.geo(seg), off = R.dims(seg).total / 2 + GAP;
      const c0 = clearance(seg, seg.from), c1 = clearance(seg, seg.to), L = g.len - c0 - c1;
      if (L < 6) continue;
      const a = sideLine(g, z.side, c0, c0 + L, off), b = sideLine(g, z.side, c0, c0 + L, off + 1);
      for (let i = 0; i + 1 < a.length; i++) {
        const mx = (a[i][0] + a[i + 1][0]) / 2, my = (a[i][1] + a[i + 1][1]) / 2, bx = (b[i][0] + b[i + 1][0]) / 2, by = (b[i][1] + b[i + 1][1]) / 2;
        out.push({ zone: z.id, ax: a[i][0], ay: a[i][1], bx: a[i + 1][0], by: a[i + 1][1], nx: bx - mx, ny: by - my });
      }
    }
    return out;
  }
  function distToPiece(px, py, f) {
    const dx = f.bx - f.ax, dy = f.by - f.ay, l2 = dx * dx + dy * dy;
    const t = l2 ? U.clamp(((px - f.ax) * dx + (py - f.ay) * dy) / l2, 0, 1) : 0;
    return Math.hypot(px - f.ax - dx * t, py - f.ay - dy * t);
  }
  // How deep a lot may reach at station s of its street before the ground belongs to a street behind.
  function reach(zone, g, s, off, fronts) {
    const p = G.polyAt(g.poly, g.cum, s), nx = -p.ty * zone.side, ny = p.tx * zone.side;
    const fx = p.x + nx * off, fy = p.y + ny * off;
    const ok = (d) => {
      const x = fx + nx * d, y = fy + ny * d;
      for (const f of fronts) if (f.nx * nx + f.ny * ny < -0.3 && distToPiece(x, y, f) < d) return false;
      return true;
    };
    if (ok(zone.depth)) return zone.depth;
    let lo = 0, hi = zone.depth;
    for (let d = 2; d <= zone.depth; d += 2) {
      if (!ok(d)) { hi = d; break; }
      lo = d;
    }
    for (let i = 0; i < 5; i++) {
      const m = (lo + hi) / 2;
      if (ok(m)) lo = m;
      else hi = m;
    }
    return Math.max(0.5, lo - BACK_GAP);
  }

  // The band a zone covers and the lot outlines along it, before clipping.
  function layout(zone, fronts) {
    const seg = R.seg(zone.segment);
    if (!seg) return null;
    const g = R.geo(seg);
    const off = R.dims(seg).total / 2 + GAP;
    const c0 = clearance(seg, seg.from), c1 = clearance(seg, seg.to);
    const L = g.len - c0 - c1;
    if (L < 6) return { band: [], lots: [] };
    const straight = g.poly.length === 2;
    const line = (s0, s1, o) => (straight ? [sideLine(g, zone.side, s0, s0, o)[0], sideLine(g, zone.side, s1, s1, o)[0]] : sideLine(g, zone.side, s0, s1, o));
    const band = [...line(c0, c0 + L, off), ...line(c0, c0 + L, off + zone.depth).reverse()];
    const width = Z.spec(zone.use, zone.density, Z.biomeOf(zone)).width;
    const n = Math.max(1, Math.round(L / width));
    const lots = [];
    // only the fronts that could come within reach of this band
    const bb = G.bbox(band, zone.depth + 2);
    const near = (fronts || []).filter((f) => f.zone !== zone.id && Math.max(f.ax, f.bx) >= bb[0] && Math.min(f.ax, f.bx) <= bb[2] && Math.max(f.ay, f.by) >= bb[1] && Math.min(f.ay, f.by) <= bb[3]);
    const depths = new Map();
    const depthAt = (st) => {
      const k = Math.round(st * 100);
      if (!depths.has(k)) depths.set(k, near.length ? reach(zone, g, st, off, near) : zone.depth);
      return depths.get(k);
    };
    // Heavy industry now and then takes two lots as one (a distribution center's ground): the
    // street decides which, the same way every time it is laid out.
    const spans = [];
    const pairs = zone.use === 'industrial' && zone.density === 'high' && MB.buildings;
    for (let i = 0; i < n; i++) {
      const big = pairs && i + 1 < n && (MB.buildings.hash(zone.id + '|big|' + i) >>> 0) / 4294967296 < 0.3;
      spans.push({ i, s0: c0 + (L * i) / n, s1: c0 + (L * (i + (big ? 2 : 1))) / n, big });
      if (big) i++;
    }
    for (const { i, s0, s1, big } of spans) {
      const front = line(s0, s1, off);
      const probe = sideLine(g, zone.side, (s0 + s1) / 2, (s0 + s1) / 2, off + 2)[0];
      let quad = null;
      if (near.length) {
        const m = Math.max(2, Math.ceil((s1 - s0) / 3));
        const st = [], dp = [];
        let full = true, sum = 0;
        for (let q = 0; q <= m; q++) {
          st.push(s0 + ((s1 - s0) * q) / m);
          dp.push(depthAt(st[q]));
          sum += dp[q];
          if (dp[q] < zone.depth) full = false;
        }
        if (!full) {
          if (sum / (m + 1) < MIN_LOT_DEPTH) continue; // too shallow for a house: left as open ground
          const back = st.map((v, q) => sideLine(g, zone.side, v, v, off + dp[q])[0]);
          // drop back corners that lie on a straight run, so the outline stays simple
          const slim = back.filter((pt, q) => {
            if (q === 0 || q === back.length - 1) return true;
            const a = back[q - 1], b = back[q + 1];
            const cr = (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]);
            return Math.abs(cr) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) > 0.05;
          });
          const fr = straight ? front : sideLine(g, zone.side, s0, s1, off);
          quad = [...fr, ...slim.reverse()];
        }
      }
      lots.push({ index: i, big, quad: quad || [...front, ...line(s0, s1, off + zone.depth).reverse()], front: [front[0], front[front.length - 1]], probe, squeezed: !!quad, plump: (2 * (L / n) * zone.depth) / (L / n + zone.depth) });
    }
    return { band, lots };
  }

  const lotBox = new WeakMap();
  function boxOfLot(l) {
    let b = lotBox.get(l.polygon);
    if (!b) lotBox.set(l.polygon, (b = G.bbox(l.polygon)));
    return b;
  }

  // Regenerate the lots of the given zones, in order; earlier lots block later ones.
  // `adrift`: lots whose zone has just been removed (its road went, or was replaced by pieces);
  // a rebuilt zone may take them over, and any left unclaimed are removed at the end.
  function regenerate(zones, adrift) {
    adrift = adrift || [];
    const adriftIds = new Set(adrift.map((l) => l.id));
    const dirtyIds = new Set(zones.map((z) => z.id));
    // Everything a rebuilt lot could touch lies near the zones being rebuilt; in a big city that
    // is a small share of the map, so gather it once instead of scanning the world per lot.
    let region = null;
    const grow = (b) => (region = region ? [Math.min(region[0], b[0]), Math.min(region[1], b[1]), Math.max(region[2], b[2]), Math.max(region[3], b[3])] : b.slice());
    for (const zone of zones) {
      const seg = R.seg(zone.segment);
      if (seg) grow(G.bbox(R.geo(seg).poly, R.dims(seg).total / 2 + (zone.depth || 60) + 20));
    }
    region = region || [0, 0, 0, 0];
    const fixedLots = D.list(LOTS).filter((l) => !dirtyIds.has(l.zone) && !adriftIds.has(l.id) && G.boxOverlap(boxOfLot(l), region));
    const nearSegs = D.list(R.SEGS).filter((s) => G.boxOverlap(corridor(s).bbox, region));
    const fresh = []; // lots made in this pass: {polygon, bbox}
    // A lot is the same lot if it is still in the same place, whatever happened to the road
    // behind it (split by a new crossing, cut by a roundabout, reversed). Each new lot outline is
    // matched to the old lot whose street front was nearest, and takes over its id, so the name,
    // the building and everything else chosen for that lot stay with it.
    const frontMid = (f) => [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2];
    const pool = new Map(); // old lots of the zones being rebuilt, not yet claimed
    for (const zone of zones) for (const l of Z.lotsOf(zone.id)) if (l.front && l.front.length === 2) pool.set(l.id, l);
    for (const l of adrift) if (D.get(LOTS, l.id) && l.front && l.front.length === 2) pool.set(l.id, l);
    const lays = new Map(), open = [];
    const fronts = frontsOf(D.list(ZONES));
    for (const zone of zones) {
      const lay = layout(zone, fronts);
      lays.set(zone.id, lay);
      if (!lay) continue;
      const tol = Math.min(16, Z.spec(zone.use, zone.density, Z.biomeOf(zone)).width * 0.8);
      for (const cand of lay.lots) {
        cand.mid = frontMid(cand.front);
        cand.tol = tol;
        const same = pool.get(zone.id + '-' + cand.index);
        if (same) {
          const m = frontMid(same.front);
          if (Math.hypot(m[0] - cand.mid[0], m[1] - cand.mid[1]) <= tol) {
            cand.keep = same.id;
            pool.delete(same.id);
            continue;
          }
        }
        open.push(cand);
      }
    }
    if (open.length && pool.size) {
      const pairs = [];
      const olds = [...pool.values()].map((l) => ({ l, m: frontMid(l.front) }));
      for (const cand of open) {
        for (const o of olds) {
          const d = Math.hypot(o.m[0] - cand.mid[0], o.m[1] - cand.mid[1]);
          if (d <= cand.tol) pairs.push({ cand, id: o.l.id, d });
        }
      }
      pairs.sort((a, b) => a.d - b.d);
      for (const p of pairs) {
        if (p.cand.keep || !pool.has(p.id)) continue;
        p.cand.keep = p.id;
        pool.delete(p.id);
      }
    }
    const claimed = new Set();
    for (const zone of zones) {
      const lay = lays.get(zone.id);
      if (!lay) {
        Z.removeZone(zone);
        continue;
      }
      D.update(ZONES, zone.id, { polygon: P.round(lay.band) });
      for (const cand of lay.lots) {
        const box = G.bbox(cand.quad);
        const block = [];
        for (const s of nearSegs) {
          const c = corridor(s);
          if (G.boxOverlap(box, c.bbox)) block.push(...c.shapes);
        }
        for (const l of fixedLots) if (G.boxOverlap(box, boxOfLot(l))) block.push({ polygon: l.polygon });
        for (const f of fresh) if (G.boxOverlap(box, f.bbox)) block.push({ polygon: f.polygon });
        for (const fn of Z.blockers) block.push(...fn(box));
        const quadArea = Math.abs(P.area(cand.quad));
        let pieces = block.length ? P.diff([{ polygon: cand.quad }], block, 4) : [{ polygon: cand.quad }];
        // Keep the piece that still touches the street.
        let piece = pieces.find((s) => G.pointInPoly(s.polygon, cand.probe[0], cand.probe[1]));
        if (!piece || P.shapeArea(piece) < Math.max(MIN_LOT_AREA, quadArea * 0.3)) continue;
        const polygon = P.round(piece.polygon);
        // A wedge or sliver (the point where two streets run together) has the area but no room
        // for a house: compare how plump the piece is (area against outline length) with a full lot.
        let outline = 0;
        for (let q = 0; q < polygon.length; q++) { const a = polygon[q], b = polygon[(q + 1) % polygon.length]; outline += Math.hypot(b[0] - a[0], b[1] - a[1]); }
        // (a full lot that a roundabout or cross street only bites a corner off keeps its place)
        if ((4 * P.shapeArea(piece)) / (outline || 1) < cand.plump * 0.6 && cand.squeezed) continue;
        // A corner lot can end up facing the other street: it is still the same ground.
        if (!cand.keep && pool.size) {
          for (const [oid, old] of pool) {
            if (!D.get(LOTS, oid) || !G.boxOverlap(boxOfLot(old), box)) continue;
            const oc = P.centroid(old.polygon), nc = P.centroid(polygon);
            if (G.pointInPoly(polygon, oc[0], oc[1]) && G.pointInPoly(old.polygon, nc[0], nc[1])) {
              cand.keep = oid;
              pool.delete(oid);
              break;
            }
          }
        }
        const patch = { polygon, front: P.round(cand.front), frontageSegment: zone.segment, zone: zone.id };
        if (cand.big || (cand.keep && (D.get(LOTS, cand.keep) || {}).big)) patch.big = !!cand.big;
        if (cand.keep && D.get(LOTS, cand.keep)) {
          D.update(LOTS, cand.keep, patch);
          claimed.add(cand.keep);
        } else {
          let id = zone.id + '-' + cand.index;
          if (D.get(LOTS, id)) id = D.uid('l', LOTS); // that id belongs to a lot somewhere else along the street
          D.add(LOTS, Object.assign({ id }, patch));
          claimed.add(id);
        }
        fresh.push({ polygon, bbox: G.bbox(polygon) });
      }
    }
    // Old lots nothing took over are gone (a manual building may keep its ground: see buildings.js).
    for (const zone of zones) {
      if (!D.get(ZONES, zone.id)) continue;
      for (const l of Z.lotsOf(zone.id)) if (!claimed.has(l.id) && !(Z.beforeRemoveLot && Z.beforeRemoveLot(l))) D.remove(LOTS, l.id);
    }
    for (const l of adrift) {
      const cur = D.get(LOTS, l.id);
      if (cur && !claimed.has(cur.id) && !(Z.beforeRemoveLot && Z.beforeRemoveLot(cur))) D.remove(LOTS, cur.id);
    }
    for (const l of D.list(LOTS).slice()) {
      // a lot whose zone was rebuilt elsewhere and that nothing claimed
      if (l.zone && !claimed.has(l.id) && dirtyIds.has(l.zone) && !D.get(ZONES, l.zone) && !(Z.beforeRemoveLot && Z.beforeRemoveLot(l))) D.remove(LOTS, l.id);
    }
  }
  Z.regenerate = regenerate;
  Z.regenerateAll = () => D.transact('Rebuild lots', () => regenerate(D.list(ZONES).slice()));

  // After any edit: find the zones it could have affected and rebuild their lots.
  D.on('precommit', (liveOps) => {
    // Anything that puts the roads themselves right (roundabout rings) goes first, so lots are
    // laid out against the roads as they will be saved.
    for (const fn of Z.beforeDerive) fn(liveOps);
    const ops = liveOps.slice();
    const zones = D.list(ZONES);
    // where things were before this edit: a road taken away or moved frees the ground it was on
    const goneNodes = new Map();
    for (const op of ops) if (op.path === R.NODES && op.t === 'rem') goneNodes.set(op.obj.id, op.obj);
    const oldBox = (seg, moved) => {
      const pts = [];
      for (const id of [seg.from, seg.to]) {
        const n = (moved && moved.get(id)) || R.node(id) || goneNodes.get(id);
        if (n) pts.push([n.x, n.y]);
      }
      for (const p of seg.curve || []) pts.push(p);
      if (!pts.length) return null;
      let total = 20;
      try {
        total = R.dims(seg).total;
      } catch (e) {}
      return G.bbox(pts, total / 2 + 2);
    };
    const dirtySegs = new Set(), boxes = [], dirtyZones = new Set();
    let zoneOps = false;
    for (const op of ops) {
      if (op.path === R.SEGS) {
        const id = op.t === 'upd' ? op.id : op.obj.id;
        dirtySegs.add(id);
        if (op.t === 'rem') {
          const ob = oldBox(op.obj);
          if (ob) boxes.push(ob);
          for (const n of [op.obj.from, op.obj.to]) if (R.node(n)) for (const o of R.segsAt(n)) dirtySegs.add(o.id);
        } else if (op.t === 'upd' && (op.before.curve || op.before.from || op.before.to)) {
          const cur = R.seg(op.id);
          const ob = cur && oldBox(Object.assign({}, cur, op.before));
          if (ob) boxes.push(ob);
          for (const n of [op.before.from, op.before.to]) if (n && R.node(n)) for (const o of R.segsAt(n)) dirtySegs.add(o.id);
        }
      } else if (op.path === R.NODES && op.t === 'upd') {
        const was = new Map([[op.id, { x: op.before.x != null ? op.before.x : (R.node(op.id) || {}).x, y: op.before.y != null ? op.before.y : (R.node(op.id) || {}).y }]]);
        for (const s of R.segsAt(op.id)) {
          dirtySegs.add(s.id);
          const ob = oldBox(s, was);
          if (ob) boxes.push(ob);
        }
      } else if (op.path === ZONES) {
        zoneOps = true;
        const z = op.t === 'upd' ? D.get(ZONES, op.id) : op.obj;
        if (z && z.polygon && z.polygon.length) boxes.push(G.bbox(z.polygon, 2));
        if (z) dirtyZones.add(z.id);
      } else if (op.path === R.TYPES && op.t === 'upd') {
        for (const s of D.list(R.SEGS)) if (s.roadType === op.id) dirtySegs.add(s.id);
      } else {
        const b = Z.dirtyBoxFor && Z.dirtyBoxFor(op);
        if (b) boxes.push(b);
        for (const fn of Z.dirtyBoxFns) {
          const fb = fn(op);
          if (fb) boxes.push(fb);
        }
      }
    }
    if (!dirtySegs.size && !boxes.length && !zoneOps) return;
    if (!zones.length) return;
    // Zones whose road is gone go away with it.
    // ...and so do zones on a road that has become part of a roundabout.
    const adrift = [];
    for (const z of zones.slice()) {
      const zs = R.seg(z.segment);
      if (zs && !zs.roundabout && !R.type(zs).ring) continue;
      if (z.polygon.length) boxes.push(G.bbox(z.polygon, 2));
      // its lots are kept for the moment: if the road was only cut up, the pieces' zones take them over
      adrift.push(...Z.lotsOf(z.id));
      D.remove(ZONES, z.id);
    }
    for (const id of dirtySegs) {
      const s = R.seg(id);
      if (!s) continue;
      boxes.push(G.bbox(R.geo(s).poly, R.dims(s).total / 2 + 2));
      for (const n of [s.from, s.to]) for (const o of R.segsAt(n)) dirtySegs.add(o.id); // corner gaps depend on neighbours
    }
    const dirty = D.list(ZONES).filter((z) => {
      if (dirtySegs.has(z.segment) || dirtyZones.has(z.id)) return true;
      if (!z.polygon.length) return true;
      const zb = G.bbox(z.polygon);
      return boxes.some((b) => G.boxOverlap(zb, b));
    });
    // Old outlines of the dirty zones free up room for their neighbours too.
    const more = dirty.filter((z) => z.polygon.length).map((z) => G.bbox(z.polygon, 2));
    // a zone with no outline yet (just drawn) reaches as far as its depth from its street; and a
    // zone that has gone or changed frees or takes ground from the streets backing onto it
    for (const z of dirty) {
      const zs = R.seg(z.segment);
      if (zs) more.push(G.bbox(R.geo(zs).poly, R.dims(zs).total / 2 + (z.depth || 40) + 4));
    }
    more.push(...boxes);
    const dirtySet = new Set(dirty);
    for (const z of D.list(ZONES)) {
      if (dirtySet.has(z) || !z.polygon.length) continue;
      const zb = G.bbox(z.polygon);
      if (more.some((b) => G.boxOverlap(zb, b))) dirtySet.add(z);
    }
    regenerate(D.list(ZONES).filter((z) => dirtySet.has(z)), adrift);
  });

  // ---- drawing -----------------------------------------------------------------------------

  const DENSITY_ALPHA = { estate: 0.1, low: 0.16, medium: 0.26, high: 0.38 };
  function draw(ctx) {
    const b = V.bounds(), z = V.cam.zoom;
    V.worldSpace(ctx);
    const lotsOn = V.layer('lots').visible;
    // The tint covers the zone's lots, not its whole band: where two roads run close together
    // the bands cross, but the ground belongs to only one of them.
    const groups = new Map();
    for (const l of D.list(LOTS)) {
      if (!l.zone || !G.boxOverlap(boxOfLot(l), b)) continue;
      const zone = D.get(ZONES, l.zone);
      if (!zone) continue;
      const k = zone.use + '|' + zone.density;
      if (!groups.has(k)) groups.set(k, { zone, lots: [] });
      groups.get(k).lots.push(l);
    }
    for (const { zone, lots } of groups.values()) {
      ctx.fillStyle = Z.use(zone.use).color;
      ctx.globalAlpha = (DENSITY_ALPHA[zone.density] || 0.25) * (lotsOn ? 0.6 : 1);
      for (let i = 0; i < lots.length; i += 100) {
        ctx.beginPath();
        for (let k = i, e = Math.min(lots.length, i + 100); k < e; k++) P.trace(ctx, { polygon: lots[k].polygon });
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    V.screenSpace(ctx);
  }
  function drawLots(ctx) {
    const b = V.bounds(), z = V.cam.zoom;
    if (z < 0.25) return;
    V.worldSpace(ctx);
    const byUse = new Map();
    for (const l of D.list(LOTS)) {
      if (!G.boxOverlap(boxOfLot(l), b)) continue;
      const zone = D.get(ZONES, l.zone);
      const use = zone ? zone.use : 'none';
      if (!byUse.has(use)) byUse.set(use, []);
      byUse.get(use).push(l);
    }
    ctx.lineJoin = 'miter';
    ctx.lineWidth = 1 / z;
    for (const [use, lots] of byUse) {
      const color = use === 'none' ? '#cfd3d8' : Z.use(use).color;
      ctx.fillStyle = ctx.strokeStyle = color;
      // One huge path is slow to fill and stroke; batches of a hundred lots are not.
      for (let i = 0; i < lots.length; i += 100) {
        ctx.beginPath();
        for (let k = i, e = Math.min(lots.length, i + 100); k < e; k++) P.trace(ctx, { polygon: lots[k].polygon });
        ctx.globalAlpha = 0.14;
        ctx.fill();
        ctx.globalAlpha = 0.75;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    V.screenSpace(ctx);
  }
  V.addLayer({ id: 'zones', name: 'Zones', order: 40, draw });
  V.addLayer({ id: 'lots', name: 'Lots', order: 42, draw: drawLots });

  // ---- selecting zones (via their band) ----------------------------------------------------

  MB.kinds.add({
    path: ZONES, layer: 'zones', order: 40,
    pick(ev) {
      // The zone that owns the ground under the cursor; a zone with no lots is picked by its band.
      const withLots = new Set();
      let hit = null;
      for (const l of D.list(LOTS)) {
        if (!l.zone) continue;
        withLots.add(l.zone);
        const lb = boxOfLot(l);
        if (!hit && ev.x >= lb[0] && ev.x <= lb[2] && ev.y >= lb[1] && ev.y <= lb[3] && G.pointInPoly(l.polygon, ev.x, ev.y)) hit = D.get(ZONES, l.zone);
      }
      return hit || D.list(ZONES).find((z) => !withLots.has(z.id) && z.polygon.length > 2 && G.pointInPoly(z.polygon, ev.x, ev.y)) || null;
    },
    highlight(ctx, z, color) {
      const lots = Z.lotsOf(z.id);
      if (!lots.length) return z.polygon.length > 2 && T.strokePoly(ctx, z.polygon, color, 0, 3, true);
      for (const l of lots) T.strokePoly(ctx, l.polygon, color, 0, 2, true);
    },
    inBox: (b) => D.list(ZONES).filter((z) => z.polygon.length > 2 && z.polygon.every((p) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3])),
    remove: (z) => Z.removeZone(z),
    inspect(zones) {
      const ui = MB.ui;
      const one = (key) => (new Set(zones.map((z) => z[key])).size === 1 ? zones[0][key] : null);
      const set = (patch) => D.transact('Change zone', () => zones.forEach((z) => Z.setZone(z.segment, z.side, patch.use || z.use, patch.density || z.density)));
      return [
        ui.title(zones.length === 1 ? 'Zone' : zones.length + ' zones'),
        ui.field('Use', ui.select(one('use'), [...(one('use') ? [] : [['', 'Mixed']]), ...Z.pickUses(one('use'))], (v) => v && set({ use: v }))),
        ui.field('Density', ui.select(one('density'), [...(one('density') ? [] : [['', 'Mixed']]), ...Z.DENSITIES.map((d) => [d, d[0].toUpperCase() + d.slice(1)])], (v) => v && set({ density: v }))),
        ui.readout('Lots', String(zones.reduce((a, z) => a + Z.lotsOf(z.id).length, 0))),
        ui.readout('Depth', zones[0].depth + ' m'),
        ui.actions([ui.deleteBtn()]),
      ];
    },
  });

  // ---- Zoning tool -------------------------------------------------------------------------

  T.defOpts({ zoneUse: 'residential', zoneDensity: 'medium', zoneErase: false });
  if (Z.use(T.opts.zoneUse).hidden) T.opts.zoneUse = 'residential'; // a saved choice of a use no longer offered

  T.register({
    id: 'zone', name: 'Zoning', short: 'Zone', key: 'z', cursor: 'crosshair', group: 'build',
    icon: '<path d="M3 21V10l5-4 5 4v11zM13 21V7l4-3 4 3v14zM6 13h2M6 17h2M16 10h2M16 14h2M16 18h2"/>',
    get hint() {
      return T.opts.zoneErase ? 'Click or drag along roads to remove zoning from that side · Shift does both sides' : 'Click or drag along roads to zone the side under the cursor · Shift zones both sides · lots appear automatically';
    },
    hover: null, painting: false, done: null,
    pick(ev) {
      if (!V.editable('zones') || !V.layer('roads').visible) return null;
      const depth = Z.spec(T.opts.zoneUse, T.opts.zoneDensity).depth;
      const hit = R.hitSegment(ev.x, ev.y, depth + 6, true);
      return hit && R.type(hit.seg).ring ? null : hit;
    },
    apply(hit, both) {
      for (const side of both ? [1, -1] : [hit.side]) {
        const key = hit.seg.id + '|' + side;
        if (this.done.has(key)) continue;
        this.done.add(key);
        if (T.opts.zoneErase) Z.clearZone(hit.seg.id, side);
        else Z.setZone(hit.seg.id, side, T.opts.zoneUse, T.opts.zoneDensity);
      }
    },
    onDown(ev) {
      if (!V.editable('zones')) return MB.ui.toast('The Zones layer is hidden or locked.');
      this.painting = true;
      this.done = new Set();
      D.begin(T.opts.zoneErase ? 'Remove zoning' : 'Zone');
      const hit = this.pick(ev);
      if (hit) this.apply(hit, ev.shift);
    },
    onMove(ev) {
      this.hover = this.pick(ev);
      this.shift = ev.shift;
      if (this.painting && this.hover) this.apply(this.hover, ev.shift);
    },
    onUp() {
      if (!this.painting) return;
      this.painting = false;
      D.commit();
    },
    onCancel() {
      if (this.painting) {
        this.painting = false;
        D.cancel();
      }
    },
    onKey(e) {
      if (e.key === 'Escape') {
        this.onCancel();
        return true;
      }
    },
    deactivate() {
      this.onCancel();
      this.hover = null;
    },
    subbar() {
      const ui = MB.ui;
      return [
        ui.group(Z.USES.filter((u) => !u.hidden).map((u) => ui.chip([ui.swatch(u.color), u.name], !T.opts.zoneErase && T.opts.zoneUse === u.id, u.name, () => ((T.opts.zoneUse = u.id), (T.opts.zoneErase = false), T.saveOpts())))),
        ui.group(Z.DENSITIES.map((d) => ui.chip(d[0].toUpperCase() + d.slice(1), T.opts.zoneDensity === d, d + ' density', () => ((T.opts.zoneDensity = d), T.saveOpts())))),
        ui.group(ui.chip('Dezone', T.opts.zoneErase, 'Remove zoning instead of adding it', () => ((T.opts.zoneErase = !T.opts.zoneErase), T.saveOpts()))),
      ];
    },
    draw(ctx) {
      const hit = this.hover;
      if (!hit || !V.mouse.inside || !R.seg(hit.seg.id)) return;
      const g = R.geo(hit.seg);
      const off = R.dims(hit.seg).total / 2 + GAP;
      const depth = Z.spec(T.opts.zoneUse, T.opts.zoneDensity).depth;
      V.worldSpace(ctx);
      for (const side of this.shift ? [1, -1] : [hit.side]) {
        const band = [...sideLine(g, side, 0, g.len, off), ...sideLine(g, side, 0, g.len, off + depth).reverse()];
        ctx.beginPath();
        P.trace(ctx, { polygon: band });
        ctx.fillStyle = T.opts.zoneErase ? V.COLORS.danger : Z.use(T.opts.zoneUse).color;
        ctx.globalAlpha = 0.35;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      V.screenSpace(ctx);
    },
  });
})();
