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
  // A biome may lay out its own lots (Northeast Colonial's are a fraction of a suburban one).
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
  // The regional pack a street belongs to (its lamps, its sidewalks): the one most of the zones
  // along it (on one side, if given) build in, else the one painted under its middle.
  Z.streetPack = function (segId, side) {
    const n = {};
    for (const z of D.list(ZONES)) if (z.segment === segId && (side == null || z.side === side)) { const k = Z.biomeOf(z); n[k] = (n[k] || 0) + 1; }
    const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    return best || (side != null ? Z.streetPack(segId) : Z.biomeOf(null, segId));
  };
  Z.use = (id) => Z.USES.find((u) => u.id === id) || Z.USES[0];
  const GAP = 0.5; // meters between the sidewalk edge and the lot line
  const MIN_LOT_AREA = 60;

  // A zone is a run: a stretch of one side of a segment, from..to as fractions of the segment's
  // length (missing: the whole side). A side may carry any number of runs; they never overlap.
  Z.runsOn = (segId, side) => D.list(ZONES).filter((z) => z.segment === segId && z.side === side).sort((a, b) => (a.from || 0) - (b.from || 0));
  Z.lotsOf = (zoneId) => D.list(LOTS).filter((l) => l.zone === zoneId);
  const rangeOf = (z) => [z.from == null ? 0 : z.from, z.to == null ? 1 : z.to];
  const EPS = 1e-4;
  const fracs = (f0, f1) => (f0 <= EPS && f1 >= 1 - EPS ? { from: undefined, to: undefined } : { from: Math.round(f0 * 1e5) / 1e5, to: Math.round(f1 * 1e5) / 1e5 });

  // The frontage cells of one side: the usable length between the corner clearances, cut into a
  // whole number of equal cells of about CELL metres. Stations are metres from the segment's start.
  Z.CELL = 4;
  Z.cellsOf = function (seg) {
    const g = R.geo(seg), c0 = clearance(seg, seg.from), c1 = clearance(seg, seg.to), L = g.len - c0 - c1;
    const n = L >= 6 ? Math.max(1, Math.round(L / Z.CELL)) : 0; // the same 6 m a run needs to lay out (stretch)
    return { len: g.len, c0, L, n, cell: n ? L / n : 0 };
  };
  // Stations s0..s1 widened out to whole cells, as fractions; the first and last cell reach the ends.
  Z.snapRange = function (seg, s0, s1) {
    const c = Z.cellsOf(seg);
    if (!c.n) return null;
    if (s1 < s0) [s0, s1] = [s1, s0];
    const k0 = U.clamp(Math.floor((s0 - c.c0) / c.cell + 1e-6), 0, c.n - 1), k1 = U.clamp(Math.ceil((s1 - c.c0) / c.cell - 1e-6), k0 + 1, c.n);
    return [k0 === 0 ? 0 : (c.c0 + k0 * c.cell) / c.len, k1 === c.n ? 1 : (c.c0 + k1 * c.cell) / c.len];
  };

  // The lots of a zone that is going away move to `keeper`, so the next layout can take them over.
  function adopt(from, keeper) {
    for (const l of Z.lotsOf(from.id)) D.update(LOTS, l.id, { zone: keeper.id });
    D.remove(ZONES, from.id);
  }
  const sameKind = (z, use, density, single) => !single && !z.single && z.use === use && z.density === density;
  // Zone the stretch f0..f1 (fractions) of one side of a segment. The runs it overlaps are cut
  // back; a run of the same use and density beside or under it joins it; a run it covers whole
  // is turned into it (keeping its id and so its lots' identity). extra: {biome, single, depth}.
  Z.paint = function (segId, side, f0, f1, use, density, extra) {
    const seg = R.seg(segId);
    if (!seg || R.type(seg).ring || seg.roundabout) return null; // roundabout rings carry no frontage
    if (f1 < f0) [f0, f1] = [f1, f0];
    f0 = U.clamp(f0, 0, 1);
    f1 = U.clamp(f1, 0, 1);
    if (f1 - f0 < EPS) return null;
    const single = !!(extra && extra.single);
    let keeper = null, lo = f0, hi = f1;
    for (const z of Z.runsOn(segId, side)) {
      const [a, b] = rangeOf(z);
      if (sameKind(z, use, density, single) && a <= f1 + EPS && b >= f0 - EPS) {
        // touching or overlapping: one run
        lo = Math.min(lo, a);
        hi = Math.max(hi, b);
        if (!keeper) keeper = z;
        else adopt(z, keeper);
        continue;
      }
      if (a >= f1 - EPS || b <= f0 + EPS) continue;
      const left = a < f0 - EPS, right = b > f1 + EPS;
      if (left && right) {
        D.update(ZONES, z.id, fracs(a, f0));
        D.add(ZONES, Object.assign(U.clone(z), { id: D.uid('z', ZONES), polygon: [] }, fracs(f1, b)));
      } else if (left) D.update(ZONES, z.id, fracs(a, f0));
      else if (right) D.update(ZONES, z.id, fracs(f1, b));
      else if (!keeper) keeper = z; // covered whole: becomes the new run
      else adopt(z, keeper);
    }
    const spec = Z.spec(use, density, (extra && extra.biome) || Z.biomeOf(keeper, segId));
    const patch = Object.assign({ use, density, depth: spec.depth, single: single || undefined }, extra || {}, fracs(lo, hi));
    if (!keeper || keeper.use !== use || keeper.density !== density || (extra && 'biome' in extra && (extra.biome || null) !== (keeper.biome || null))) patch.deal = Z.DEAL;
    if (keeper && keeper.ownDepth && !(extra && 'depth' in extra)) delete patch.depth;
    if (keeper) {
      D.update(ZONES, keeper.id, patch);
      return D.get(ZONES, keeper.id);
    }
    const z = Object.assign({ id: D.uid('z', ZONES), biome: null, segment: segId, side, polygon: [] }, patch);
    for (const k of Object.keys(z)) if (z[k] === undefined) delete z[k];
    D.add(ZONES, z);
    return z;
  };
  // Take the zoning off the stretch f0..f1 of one side.
  Z.unpaint = function (segId, side, f0, f1) {
    if (f1 < f0) [f0, f1] = [f1, f0];
    for (const z of Z.runsOn(segId, side)) {
      const [a, b] = rangeOf(z);
      if (a >= f1 - EPS || b <= f0 + EPS) continue;
      const left = a < f0 - EPS, right = b > f1 + EPS;
      if (left && right) {
        D.update(ZONES, z.id, fracs(a, f0));
        D.add(ZONES, Object.assign(U.clone(z), { id: D.uid('z', ZONES), polygon: [] }, fracs(f1, b)));
      } else if (left) D.update(ZONES, z.id, fracs(a, f0));
      else if (right) D.update(ZONES, z.id, fracs(f1, b));
      else Z.removeZone(z);
    }
  };
  // Zone (or re-zone) the whole of one side of a segment. side: 1 = left of the segment's direction, -1 = right.
  Z.setZone = (segId, side, use, density, extra) => Z.paint(segId, side, 0, 1, use, density, extra);
  // Change one run's use, density or regional pack, leaving the rest of its street alone.
  Z.retype = function (zone, patch) {
    const use = patch.use || zone.use, density = patch.density || zone.density;
    const p = Object.assign({}, patch, { use, density });
    if (use !== zone.use || density !== zone.density || ('biome' in patch && (patch.biome || null) !== (zone.biome || null))) p.deal = Z.DEAL;
    if (!zone.ownDepth || ('ownDepth' in patch && !patch.ownDepth)) p.depth = Z.spec(use, density, 'biome' in patch ? patch.biome || Z.biomeOf(null, zone.segment) : Z.biomeOf(zone)).depth;
    D.update(ZONES, zone.id, p);
  };
  // Give a zoned lot a run of its own (single), covering its front, so it keeps its size and can
  // take a use apart from its neighbours. Its id carries over through the usual front matching.
  Z.makeSingle = function (lot) {
    const zone = lot && lot.zone && D.get(ZONES, lot.zone), seg = zone && R.seg(zone.segment);
    if (!seg || !lot.front || lot.front.length !== 2) return null;
    const g = R.geo(seg);
    const st = lot.front.map((p) => {
      const n = G.nearestOnPoly(g.poly, p[0], p[1]);
      return g.cum[n.i] + (g.cum[n.i + 1] - g.cum[n.i]) * n.f;
    });
    return Z.paint(zone.segment, zone.side, Math.min(...st) / g.len, Math.max(...st) / g.len, zone.use, zone.density, { single: true, biome: zone.biome || null });
  };
  Z.removeZone = function (zone) {
    for (const l of Z.lotsOf(zone.id)) if (!(Z.beforeRemoveLot && Z.beforeRemoveLot(l))) D.remove(LOTS, l.id);
    D.remove(ZONES, zone.id);
  };

  // ---- attached data follows road edits ----------------------------------------------------

  // A split road: each run is cut where the road was and goes to the piece(s) it lies on; the
  // first piece it touches keeps the zone (and so its lots). cuts: fractions, [0, ..., 1].
  MB.bus.on('graph-split', ({ graph, segId, pieces, cuts }) => {
    if (graph !== R) return;
    const cs = cuts || pieces.map((_, i) => i / pieces.length).concat([1]);
    for (const z of D.list(ZONES).filter((z) => z.segment === segId)) {
      const [f0, f1] = rangeOf(z);
      let first = true;
      for (let i = 0; i < pieces.length; i++) {
        const a = cs[i], b = cs[i + 1], lo = Math.max(f0, a), hi = Math.min(f1, b);
        if (hi - lo < EPS || b - a < EPS) continue;
        const part = Object.assign({ segment: pieces[i] }, fracs((lo - a) / (b - a), (hi - a) / (b - a)));
        if (first) D.update(ZONES, z.id, part);
        else {
          const c = Object.assign(U.clone(z), { id: D.uid('z', ZONES), polygon: [] }, part);
          for (const k of Object.keys(c)) if (c[k] === undefined) delete c[k];
          D.add(ZONES, c);
        }
        first = false;
      }
    }
  });
  MB.bus.on('graph-reverse', ({ graph, segId }) => {
    if (graph !== R) return;
    for (const z of D.list(ZONES).filter((z) => z.segment === segId)) {
      const [f0, f1] = rangeOf(z);
      D.update(ZONES, z.id, Object.assign({ side: -z.side }, fracs(1 - f1, 1 - f0)));
    }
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
  // Clearances only change when the roads do: cached per segment end, emptied on any road edit.
  const clearCache = new Map();
  D.on('op', (op) => {
    if (op.path === R.SEGS || op.path === R.NODES || op.path === R.TYPES) {
      clearCache.clear();
      if (op.path === R.SEGS && op.t === 'rem') corridorCache.delete(op.obj.id);
    }
  });
  D.on('load', () => clearCache.clear());

  // How far lots start from a segment end, so corner lots don't sit in the cross street.
  function clearance(seg, nodeId) {
    const key = seg.id + '|' + nodeId;
    let v = clearCache.get(key);
    if (v === undefined) clearCache.set(key, (v = clearanceOf(seg, nodeId)));
    return v;
  }
  function clearanceOf(seg, nodeId) {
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
  // Where a run lies along its street, in metres from the segment's start, inside the corner clearances.
  function stretch(zone, seg, g) {
    const c0 = clearance(seg, seg.from), c1 = clearance(seg, seg.to), L = g.len - c0 - c1;
    if (L < 6) return null;
    const [f0, f1] = rangeOf(zone), a = Math.max(c0, f0 * g.len), b = Math.min(c0 + L, f1 * g.len);
    return b - a >= 2 ? [a, b] : null;
  }
  function frontsOf(zones) {
    const out = [];
    for (const z of zones) {
      const seg = R.seg(z.segment);
      if (!seg) continue;
      const g = R.geo(seg), off = R.dims(seg).total / 2 + GAP;
      const st = stretch(z, seg, g);
      if (!st) continue;
      const a = sideLine(g, z.side, st[0], st[1], off), b = sideLine(g, z.side, st[0], st[1], off + 1);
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
  // Farmland (the northeast packs: a pack with building types marked inland for this use and
  // density). Along such a zone the lots inland are not cut at the usual width: each run of them
  // becomes one or more farms, FARM_WIDTH wide and up to FARM_DEPTH deep (ground shared halfway
  // with any street behind), and a run too short for a farm (under FARM_MIN) one roadside place:
  // a country store, a delivery depot, the last gas before the long road. Lots near water
  // (buildings.js nearWater, looking from the whole depth a farm would take) keep the usual cut
  // for the boatyards and fisheries. Each lot records which it is (lot.land: farm | stop | coast).
  Z.FARM_DEPTH = 180;
  Z.FARM_MIN = 100;
  Z.FARM_WIDTH = [120, 200];
  Z.farmland = function (zone) {
    if (!zone || zone.single || zone.use !== 'industrial' || zone.density !== 'low') return false;
    const bid = Z.biomeOf(zone);
    return !!bid && D.list('styleLibrary.buildingTypes').some((t) => t.inland && (t.fills || []).some((f) => f.biome === bid && f.use === zone.use && f.density === zone.density));
  };
  // Shopping centres and housing complexes (the suburban packs' medium and high density commerce,
  // and their high density housing: building types marked spread 'plaza', 'mall' or 'complex'
  // for the zone's pack, use and density) take runs of lots the same way: a strip plaza (a
  // grocery anchor, a row of shops, parking in front, a pad or two by the road), an enclosed mall
  // (department stores at its ends, a ring road, a sea of parking) or a garden apartment or
  // townhome complex on a private drive; where a run is too short, a small strip of shops or a
  // walk-up (type.roadside, lot.land 'stop').
  // Tiers are tried biggest first: a high density run too short for a mall may still hold a plaza.
  Z.CENTERS = {
    mall: { depth: 300, min: 240, width: [300, 420], minDepth: 150 },
    plaza: { depth: 150, min: 110, width: [150, 240], minDepth: 70 },
    // the suburban packs' high density housing: a garden-apartment complex or a townhome community
    complex: { depth: 150, min: 110, width: [140, 230], minDepth: 80 },
  };
  // the share of a zone's lots paired into double lots for its pack's bigLot types (0: none): the
  // largest of those types' own (type.bigLotShare: a village's drive-through pads, few), else 0.3
  Z.bigLots = function (zone) {
    const bid = Z.biomeOf(zone);
    if (!bid) return 0;
    let share = 0;
    if (zone.deal) return Z.bigDeal(zone, bid).share;
    for (const t of D.list('styleLibrary.buildingTypes')) if (t.bigLot && (t.fills || []).some((f) => f.biome === bid && f.use === zone.use && f.density === zone.density)) share = Math.max(share, t.bigLotShare != null ? t.bigLotShare : 0.3);
    return share;
  };
  // A zone painted or rezoned since zone.deal 2: its double lots are as many as the types made for one weigh among
  // the zone's types (never over 0.3; their own bigLotShare where they give one), and lone: only one type is made for
  // one, so no two of them stand side by side. (A zone without it keeps the lots it was laid out with: its roll hardly
  // changed from one lot to the next, so its double lots came by the block.)
  Z.DEAL = 2;
  Z.bigDeal = function (zone, bid) {
    let big = 0, all = 0, n = 0, given = null;
    for (const t of D.list('styleLibrary.buildingTypes')) for (const f of t.fills || []) {
      if (f.biome !== bid || f.use !== zone.use || f.density !== zone.density) continue;
      const w = f.w == null ? 1 : f.w;
      all += w;
      if (!t.bigLot) continue;
      big += w; n++;
      if (t.bigLotShare != null) given = Math.max(given || 0, t.bigLotShare);
    }
    return { share: !n ? 0 : given != null ? given : Math.min(0.3, big / all), lone: n === 1 };
  };
  Z.STRIP_DEPTH = 50; // a small strip's (or walk-up's) lot: the building behind a few rows of parking
  Z.centers = function (zone) {
    if (!zone || zone.single || (zone.use !== 'commercial' && zone.use !== 'residential')) return null;
    const bid = Z.biomeOf(zone);
    if (!bid) return null;
    // a pack may keep some of its commercial streets as ordinary lots (biome.centerShare, the share
    // of street sides that become centres): Suburban Midwest's big boxes, hotels and pads
    const bm = D.get('styleLibrary.biomes', bid);
    if (zone.use === 'commercial' && bm && bm.centerShare != null && MB.buildings && (MB.buildings.hash(zone.id + '|centres') >>> 0) / 4294967296 >= bm.centerShare) return null;
    const out = [];
    for (const kind of ['mall', 'plaza', 'complex']) if (D.list('styleLibrary.buildingTypes').some((t) => t.spread === kind && (t.fills || []).some((f) => f.biome === bid && f.use === zone.use && f.density === zone.density))) out.push(Object.assign({ land: kind }, Z.CENTERS[kind]));
    return out.length ? out : null;
  };
  // how far back a zone's lots may reach
  Z.reachOf = (zone) => {
    if (Z.farmland(zone)) return Math.max(zone.depth || 0, Z.FARM_DEPTH);
    const cs = Z.centers(zone);
    return cs ? Math.max(zone.depth || 0, ...cs.map((c) => c.depth)) : zone.depth || 60;
  };
  // How deep a lot may reach at station s of its street before the ground belongs to a street behind.
  function reach(zone, g, s, off, fronts, maxD) {
    const full = maxD || zone.depth;
    const p = G.polyAt(g.poly, g.cum, s), nx = -p.ty * zone.side, ny = p.tx * zone.side;
    const fx = p.x + nx * off, fy = p.y + ny * off;
    const ok = (d) => {
      const x = fx + nx * d, y = fy + ny * d;
      for (const f of fronts) if (f.nx * nx + f.ny * ny < -0.3 && distToPiece(x, y, f) < d) return false;
      return true;
    };
    if (ok(full)) return full;
    let lo = 0, hi = full;
    for (let d = 2; d <= full; d += 2) {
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
    const st = stretch(zone, seg, g);
    if (!st) return { band: [], lots: [] };
    const c0 = st[0], L = st[1] - st[0];
    const straight = g.poly.length === 2;
    const line = (s0, s1, o) => (straight ? [sideLine(g, zone.side, s0, s0, o)[0], sideLine(g, zone.side, s1, s1, o)[0]] : sideLine(g, zone.side, s0, s1, o));
    const band = [...line(c0, c0 + L, off), ...line(c0, c0 + L, off + zone.depth).reverse()];
    const width = Z.spec(zone.use, zone.density, Z.biomeOf(zone)).width;
    const lots = [];
    // only the fronts that could come within reach of this band
    const farmland = Z.farmland(zone), centers = !farmland && MB.buildings ? Z.centers(zone) : null, FD = farmland || centers ? Z.reachOf(zone) : zone.depth;
    const bb = G.bbox(band, FD + 2);
    const near = (fronts || []).filter((f) => f.zone !== zone.id && Math.max(f.ax, f.bx) >= bb[0] && Math.min(f.ax, f.bx) <= bb[2] && Math.max(f.ay, f.by) >= bb[1] && Math.min(f.ay, f.by) <= bb[3]);
    const depths = new Map();
    const depthAt = (st, dd) => {
      const k = Math.round(st * 100) + '|' + (dd || zone.depth);
      if (!depths.has(k)) depths.set(k, near.length ? reach(zone, g, st, off, near, dd) : dd || zone.depth);
      return depths.get(k);
    };
    // Heavy industry now and then takes two lots as one (a distribution center's ground): the
    // street decides which, the same way every time it is laid out.
    // The lots fall on a pattern fixed to the whole side (its usable length split evenly at this
    // use's lot width), so a run that is cut or grown keeps the lots it still holds exactly where
    // they were; a zone of the whole side is laid out as it always was. A short end piece joins
    // its neighbour; a run too short for half a lot stays zoned but empty. A single lot is one lot.
    const sideC = Z.cellsOf(seg), pn = Math.max(1, Math.round(sideC.L / width)), pw = sideC.L / pn;
    const idx = (s) => U.clamp(Math.floor((s - sideC.c0) / pw + 1e-6), 0, pn - 1);
    let pieces = [];
    if (zone.single) pieces.push({ i: idx(c0 + L / 2), s0: c0, s1: c0 + L });
    else {
      const cuts = [c0];
      for (let i = idx(c0) + 1; sideC.c0 + i * pw < c0 + L - 0.05; i++) if (sideC.c0 + i * pw > c0 + 0.05) cuts.push(sideC.c0 + i * pw);
      cuts.push(c0 + L);
      for (let k = 0; k + 1 < cuts.length; k++) pieces.push({ i: idx((cuts[k] + cuts[k + 1]) / 2), s0: cuts[k], s1: cuts[k + 1] });
      const short = (q) => q.s1 - q.s0 < pw * 0.5;
      if (pieces.length > 1 && short(pieces[0])) pieces[1].s0 = pieces.shift().s0;
      if (pieces.length > 1 && short(pieces[pieces.length - 1])) pieces[pieces.length - 2].s1 = pieces.pop().s1;
      if (pieces.length === 1 && short(pieces[0])) pieces = [];
    }
    const spans = [];
    // double lots: high industry (a distribution center), and any zone whose pack has a type made
    // for one (type.bigLot: the NYC packs' prewar apartment houses)
    const pairs = !zone.single && MB.buildings ? (zone.use === 'industrial' && zone.density === 'high' ? Math.max(0.3, Z.bigLots(zone)) : Z.bigLots(zone)) : 0;
    if (farmland && MB.buildings) {
      // farmland: near water each piece stays a lot; inland, runs of pieces join into farms
      const Bd = MB.buildings, quadAt = (a, b, d) => [...line(a, b, off), ...line(a, b, off + d).reverse()];
      const wet = pieces.map((q) => Bd.nearWater({ polygon: quadAt(q.s0, q.s1, FD) }));
      for (let k = 0; k < pieces.length; ) {
        if (wet[k]) {
          spans.push({ i: pieces[k].i, s0: pieces[k].s0, s1: pieces[k].s1, land: 'coast' });
          k++;
          continue;
        }
        let e = k;
        while (e + 1 < pieces.length && !wet[e + 1]) e++;
        const run = pieces.slice(k, e + 1), len = run[run.length - 1].s1 - run[0].s0;
        if (len < Z.FARM_MIN) spans.push({ i: run[0].i, s0: run[0].s0, s1: run[run.length - 1].s1, land: 'stop' });
        else {
          // farms about FARM_WIDTH wide, the street deciding the width the same way every time
          const t = (Bd.hash(zone.id + '|farm|' + run[0].i) >>> 0) / 4294967296, want = Z.FARM_WIDTH[0] + t * (Z.FARM_WIDTH[1] - Z.FARM_WIDTH[0]);
          const n = Math.max(1, Math.min(run.length, Math.round(len / want)));
          let j = 0;
          for (let f = 0; f < n; f++) {
            const end = run[0].s0 + (len * (f + 1)) / n, first = run[j];
            while (j + 1 < run.length && (f === n - 1 || run[j].s1 < end - 1)) j++;
            const last = f === n - 1 ? run[run.length - 1] : run[j];
            spans.push({ i: first.i, s0: first.s0, s1: last.s1, land: 'farm' });
            j++;
            if (j >= run.length) break;
          }
        }
        k = e + 1;
      }
    }
    if (centers) {
      // shopping centres: each run of pieces split into the biggest centres that fit it (as wide
      // as the street decides, and deep enough where the streets behind leave room), else one
      // small strip
      const Bd = MB.buildings, deepAt = (a, b, d) => {
        let sum = 0;
        for (let q = 0; q <= 4; q++) sum += depthAt(a + ((b - a) * q) / 4, d);
        return sum / 5;
      };
      const run = pieces, len = run.length ? run[run.length - 1].s1 - run[0].s0 : 0;
      const fill = (j0, j1) => {
        // pieces j0..j1 (inclusive) as centres of the first tier that fits, or one strip
        if (j0 > j1) return;
        const a = run[j0].s0, b = run[j1].s1, L2 = b - a;
        for (const c of centers) {
          if (L2 < c.min) continue;
          const t = (Bd.hash(zone.id + '|' + c.land + '|' + run[j0].i) >>> 0) / 4294967296, want = c.width[0] + t * (c.width[1] - c.width[0]);
          const n = Math.max(1, Math.round(L2 / want));
          const parts = [];
          let j = j0;
          for (let f = 0; f < n && j <= j1; f++) {
            const end = a + (L2 * (f + 1)) / n, first = j;
            while (j < j1 && (f === n - 1 || run[j].s1 < end - 1)) j++;
            parts.push([first, f === n - 1 ? j1 : j]);
            j = (f === n - 1 ? j1 : j) + 1;
          }
          // every part long and deep enough for this tier, or try the next
          if (parts.every(([p0, p1]) => run[p1].s1 - run[p0].s0 >= c.min * 0.9 && deepAt(run[p0].s0, run[p1].s1, c.depth) >= c.minDepth)) {
            for (const [p0, p1] of parts) spans.push({ i: run[p0].i, s0: run[p0].s0, s1: run[p1].s1, land: c.land });
            return;
          }
        }
        spans.push({ i: run[j0].i, s0: a, s1: b, land: 'stop' });
      };
      if (len > 0) fill(0, run.length - 1);
    }
    // (each lot's own roll; the lone type's: none where one of the two lots before it could be one)
    const dealt = zone.deal && pairs, lone = dealt && Z.bigDeal(zone, Z.biomeOf(zone)).lone, wins = (i) => MB.buildings.rng(zone.id + '|big|' + i, 'big')() < pairs;
    const isBig = (i) => (dealt ? wins(i) && !(lone && (wins(i - 1) || wins(i - 2))) : (MB.buildings.hash(zone.id + '|big|' + i) >>> 0) / 4294967296 < pairs);
    for (let k = 0; k < pieces.length && !(farmland && MB.buildings) && !centers; k++) {
      const q = pieces[k], big = pairs && k + 1 < pieces.length && isBig(q.i);
      spans.push({ i: q.i, s0: q.s0, s1: big ? pieces[k + 1].s1 : q.s1, big });
      if (big) k++;
    }
    for (const { i, s0, s1, big, land } of spans) {
      const front = line(s0, s1, off), dd = land === 'farm' ? FD : Z.CENTERS[land] ? Math.max(zone.depth, Z.CENTERS[land].depth) : land === 'stop' && centers ? Math.max(zone.depth, Z.STRIP_DEPTH) : zone.depth;
      const probe = sideLine(g, zone.side, (s0 + s1) / 2, (s0 + s1) / 2, off + 2)[0];
      let quad = null;
      if (near.length) {
        const m = Math.max(2, Math.ceil((s1 - s0) / 3));
        const st = [], dp = [];
        let full = true, sum = 0;
        for (let q = 0; q <= m; q++) {
          st.push(s0 + ((s1 - s0) * q) / m);
          dp.push(depthAt(st[q], dd));
          sum += dp[q];
          if (dp[q] < dd) full = false;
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
      lots.push({ index: i, big, land, quad: quad || [...front, ...line(s0, s1, off + dd).reverse()], front: [front[0], front[front.length - 1]], probe, squeezed: !!quad, plump: (2 * (s1 - s0) / (big ? 2 : 1) * dd) / ((s1 - s0) / (big ? 2 : 1) + dd) });
    }
    return { band, lots };
  }

  const boxOfLot = (l) => G.boxOf(l.polygon);
  const startLow = (pts) => {
    let k = 0;
    for (let i = 1; i < pts.length; i++) if (pts[i][0] < pts[k][0] || (pts[i][0] === pts[k][0] && pts[i][1] < pts[k][1])) k = i;
    return k ? pts.slice(k).concat(pts.slice(0, k)) : pts;
  };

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
      if (seg) grow(G.bbox(R.geo(seg).poly, R.dims(seg).total / 2 + Z.reachOf(zone) + 20));
    }
    region = region || [0, 0, 0, 0];
    // (a stair lane's own lots, features.js, give way: it lays them out again after this, clear of the streets' lots)
    const fixedLots = D.list(LOTS).filter((l) => !l.lane && !dirtyIds.has(l.zone) && !adriftIds.has(l.id) && G.boxOverlap(boxOfLot(l), region));
    const nearSegs = D.list(R.SEGS).filter((s) => G.boxOverlap(corridor(s).bbox, region));
    const fresh = []; // lots made in this pass: {polygon, bbox}
    // A lot is the same lot if it is still in the same place, whatever happened to the road
    // behind it (split by a new crossing, cut by a roundabout, reversed). Each new lot outline is
    // matched to the old lot whose street front was nearest, and takes over its id, so the name,
    // the building and everything else chosen for that lot stay with it.
    const frontMid = (f) => [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2];
    const pool = new Map(); // old lots of the zones being rebuilt, not yet claimed
    const lotsByZone = () => {
      const m = new Map();
      for (const l of D.list(LOTS)) if (l.zone) (m.get(l.zone) || m.set(l.zone, []).get(l.zone)).push(l);
      return m;
    };
    let byZone = lotsByZone();
    for (const zone of zones) for (const l of byZone.get(zone.id) || []) if (l.front && l.front.length === 2) pool.set(l.id, l);
    for (const l of adrift) if (D.get(LOTS, l.id) && l.front && l.front.length === 2) pool.set(l.id, l);
    const lays = new Map(), open = [];
    // only the streets whose lots could reach the region matter for shared backs
    const fronts = frontsOf(D.list(ZONES).filter((z) => {
      const sg = R.seg(z.segment);
      if (!sg) return false;
      const b = R.geo(sg).bbox, pad = R.dims(sg).total / 2 + Z.reachOf(z) + 2;
      return b[2] + pad >= region[0] && b[0] - pad <= region[2] && b[3] + pad >= region[1] && b[1] - pad <= region[3];
    }));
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
        // (the outline starts at its lowest corner, x then y: the clipper starts it wherever the
        // blockers of this pass left it, and a lot laid out again unchanged must come out the same)
        const polygon = startLow(P.round(piece.polygon));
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
        if (cand.land || (cand.keep && (D.get(LOTS, cand.keep) || {}).land)) patch.land = cand.land || undefined;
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
    byZone = lotsByZone();
    for (const zone of zones) {
      if (!D.get(ZONES, zone.id)) continue;
      for (const l of byZone.get(zone.id) || []) if (!claimed.has(l.id) && !(Z.beforeRemoveLot && Z.beforeRemoveLot(l))) D.remove(LOTS, l.id);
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
        // a zone's band written by the last layout (regenerate's own output) asks for nothing more
        if (op.t === 'upd' && Object.keys(op.after).every((k) => k === 'polygon')) continue;
        zoneOps = true;
        const z = op.t === 'upd' ? D.get(ZONES, op.id) : op.obj;
        if (z && z.polygon && z.polygon.length) boxes.push(G.bbox(z.polygon, 2));
        if (z) dirtyZones.add(z.id);
      } else if (op.path === R.TYPES && op.t === 'upd') {
        for (const s of D.list(R.SEGS)) if (s.roadType === op.id) dirtySegs.add(s.id);
      } else {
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
    // one ring of neighbours (their corner gaps), not the whole network: loop over a snapshot
    for (const id of [...dirtySegs]) {
      const s = R.seg(id);
      if (!s) continue;
      boxes.push(G.bbox(R.geo(s).poly, R.dims(s).total / 2 + 2));
      for (const n of [s.from, s.to]) for (const o of R.segsAt(n)) dirtySegs.add(o.id); // corner gaps depend on neighbours
    }
    const dirty = D.list(ZONES).filter((z) => {
      if (dirtySegs.has(z.segment) || dirtyZones.has(z.id)) return true;
      // a zone with no band yet is new (it has a zone op) or too short to lay out: left alone otherwise
      if (!z.polygon.length) return false;
      const zb = G.bbox(z.polygon);
      return boxes.some((b) => G.boxOverlap(zb, b));
    });
    // Old outlines of the dirty zones free up room for their neighbours too.
    const more = dirty.filter((z) => z.polygon.length).map((z) => G.bbox(z.polygon, 2));
    // a zone with no outline yet (just drawn) reaches as far as its depth from its street; and a
    // zone that has gone or changed frees or takes ground from the streets backing onto it
    for (const z of dirty) {
      const zs = R.seg(z.segment);
      if (zs) more.push(G.bbox(R.geo(zs).poly, R.dims(zs).total / 2 + (Z.farmland(z) || Z.centers(z) ? Z.reachOf(z) : z.depth || 40) + 4));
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
    const groups = new Map(), withLots = new Set();
    for (const l of D.list(LOTS)) {
      if (l.zone) withLots.add(l.zone);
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
    // a run too short for a lot (or squeezed out) is still zoned: its band, faint and dashed
    ctx.setLineDash([4 / z, 3 / z]);
    ctx.lineWidth = 1 / z;
    for (const zone of D.list(ZONES)) {
      if (withLots.has(zone.id) || zone.polygon.length < 3 || !G.boxOverlap(G.bbox(zone.polygon), b)) continue;
      ctx.beginPath();
      P.trace(ctx, { polygon: zone.polygon });
      ctx.fillStyle = ctx.strokeStyle = Z.use(zone.use).color;
      ctx.globalAlpha = 0.1;
      ctx.fill();
      ctx.globalAlpha = 0.6;
      ctx.stroke();
    }
    ctx.setLineDash([]);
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
      for (const l of D.list(LOTS)) {
        if (!l.zone) continue;
        const lb = boxOfLot(l);
        if (ev.x >= lb[0] && ev.x <= lb[2] && ev.y >= lb[1] && ev.y <= lb[3] && G.pointInPoly(l.polygon, ev.x, ev.y)) {
          const z = D.get(ZONES, l.zone);
          if (z) return z;
        }
      }
      // no lot under the cursor: a zone without lots, by its band
      const bands = D.list(ZONES).filter((z) => z.polygon.length > 2 && G.pointInPoly(z.polygon, ev.x, ev.y));
      if (!bands.length) return null;
      const withLots = new Set();
      for (const l of D.list(LOTS)) if (l.zone) withLots.add(l.zone);
      return bands.find((z) => !withLots.has(z.id)) || null;
    },
    highlight(ctx, z, color) {
      const lots = Z.lotsOf(z.id);
      if (!lots.length) return z.polygon.length > 2 && T.strokePoly(ctx, z.polygon, color, 0, 3, true);
      for (const l of lots) T.strokePoly(ctx, l.polygon, color, 0, 2, true);
    },
    inBox: (b) => D.list(ZONES).filter((z) => z.polygon.length > 2 && z.polygon.every((p) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3])),
    remove: (z) => Z.removeZone(z),
    // one handle in the middle of the back edge: drag it to set how deep the lots reach
    handles(z) {
      const seg = R.seg(z.segment);
      if (!seg) return [];
      const g = R.geo(seg), st = stretch(z, seg, g);
      if (!st) return [];
      const off = R.dims(seg).total / 2 + GAP, sm = (st[0] + st[1]) / 2, p = G.polyAt(g.poly, g.cum, sm);
      const nx = -p.ty * z.side, ny = p.tx * z.side, fx = p.x + nx * off, fy = p.y + ny * off;
      return [{
        x: fx + nx * z.depth, y: fy + ny * z.depth, anchor: [fx, fy],
        set(x, y) {
          const d = Math.round(U.clamp((x - fx) * nx + (y - fy) * ny, 8, 300));
          if (d !== D.get(ZONES, z.id).depth) D.update(ZONES, z.id, { depth: d, ownDepth: true });
        },
      }];
    },
    inspect(zones) {
      const ui = MB.ui;
      const one = (key) => (new Set(zones.map((z) => z[key])).size === 1 ? zones[0][key] : null);
      const set = (patch) => D.transact('Change zone', () => zones.forEach((z) => Z.retype(z, patch)));
      return [
        ui.title(zones.length === 1 ? 'Zone' : zones.length + ' zones'),
        ui.field('Use', ui.select(one('use'), [...(one('use') ? [] : [['', 'Mixed']]), ...Z.pickUses(one('use'))], (v) => v && set({ use: v }))),
        ui.field('Density', ui.select(one('density'), [...(one('density') ? [] : [['', 'Mixed']]), ...Z.DENSITIES.map((d) => [d, d[0].toUpperCase() + d.slice(1)])], (v) => v && set({ density: v }))),
        ui.readout('Lots', String(zones.reduce((a, z) => a + Z.lotsOf(z.id).length, 0))),
        zones.length === 1 && zones[0].single ? ui.readout('Single lot', Math.round(((z) => (rangeOf(z)[1] - rangeOf(z)[0]) * (R.seg(z.segment) ? R.geo(R.seg(z.segment)).len : 0))(zones[0])) + ' m along the street') : null,
        ui.field('Depth (m)', ui.num(one('depth') != null && zones.every((z) => z.ownDepth) ? one('depth') : null, { min: 8, max: 300, step: 1, placeholder: one('depth') != null ? String(one('depth')) : 'mixed', title: 'How far back from the street the lots reach; empty for the density’s own' }, (v) => D.transact('Change zone depth', () => zones.forEach((z) => (v == null ? Z.retype(z, { ownDepth: undefined }) : D.update(ZONES, z.id, { depth: U.clamp(v, 8, 300), ownDepth: true })))))),
        ui.actions([ui.deleteBtn()]),
      ];
    },
  });

  // ---- Zoning tool -------------------------------------------------------------------------
  // City-builder zoning on frontage cells. Brushes: Brush (drag along streets), Box (drag a
  // rectangle), Street (a whole side), Lot (one lot). Right-drag dezones with any of them.

  T.defOpts({ zoneUse: 'residential', zoneDensity: 'medium', zoneErase: false, zoneBrush: 'brush', zoneSize: 'M', zoneLotCells: 0 });
  if (Z.use(T.opts.zoneUse).hidden) T.opts.zoneUse = 'residential'; // a saved choice of a use no longer offered
  const BRUSH_REACH = { S: 4, M: 12, L: 26 }; // metres either side of the cursor, along the street
  const BRUSHES = [
    ['brush', 'Brush', 'Drag along streets to zone the cells under the cursor'],
    ['box', 'Box', 'Drag a rectangle: every street front inside it is zoned'],
    ['street', 'Street', 'Click or drag to zone the whole side of a street'],
    ['lot', 'Lot', 'Click to put down one lot of this use and density · [ and ] make it narrower or wider'],
  ];
  const lotSpec = (seg) => Z.spec(T.opts.zoneUse, T.opts.zoneDensity, Z.biomeOf(null, seg.id));
  // what painting here would lay out: the depth of the current use in this street's regional pack
  const depthOn = (seg) => lotSpec(seg).depth;
  // the cells a single lot takes at station s: the lot's width in whole cells, centred on s
  function lotRange(seg, s) {
    const c = Z.cellsOf(seg);
    if (!c.n) return null;
    const k = U.clamp(Math.round(lotSpec(seg).width / c.cell) + (T.opts.zoneLotCells | 0), 1, c.n);
    const k0 = U.clamp(Math.round((s - c.c0) / c.cell - k / 2), 0, c.n - k);
    return [k0 === 0 ? 0 : (c.c0 + k0 * c.cell) / c.len, k0 + k === c.n ? 1 : (c.c0 + (k0 + k) * c.cell) / c.len];
  }
  // the street fronts a rectangle takes: for every side, the runs of cells whose lot ground (from the
  // front back to the zone's depth) the rectangle reaches into
  let boxMemo = null; // the last box asked for, while dragging it is asked every frame
  D.on('op', () => (boxMemo = null));
  function boxRanges(b) {
    const key = b.join(',') + '|' + T.opts.zoneUse + '|' + T.opts.zoneDensity;
    if (boxMemo && boxMemo.key === key) return boxMemo.out;
    const out = [];
    for (const seg of D.list(R.SEGS)) {
      if (R.type(seg).ring || seg.roundabout) continue;
      const g = R.geo(seg), gb = g.bbox;
      if (gb[2] + 320 < b[0] || gb[0] - 320 > b[2] || gb[3] + 320 < b[1] || gb[1] - 320 > b[3]) continue; // nowhere near, before the costlier depth lookup
      const depth = depthOn(seg), off = R.dims(seg).total / 2 + GAP + 1, reachOut = off + depth;
      if (gb[2] + reachOut < b[0] || gb[0] - reachOut > b[2] || gb[3] + reachOut < b[1] || gb[1] - reachOut > b[3]) continue;
      const c = Z.cellsOf(seg);
      for (const side of [1, -1]) {
        let k0 = -1;
        for (let k = 0; k <= c.n; k++) {
          let inside = false;
          if (k < c.n) {
            const st = c.c0 + (k + 0.5) * c.cell, p = sideLine(g, side, st, st, off)[0], q = sideLine(g, side, st, st, off + depth - 2)[0];
            inside = segHitsBox(p, q, b);
          }
          if (inside && k0 < 0) k0 = k;
          if (!inside && k0 >= 0) {
            out.push({ seg, side, f: [k0 === 0 ? 0 : (c.c0 + k0 * c.cell) / c.len, k === c.n ? 1 : (c.c0 + k * c.cell) / c.len] });
            k0 = -1;
          }
        }
      }
    }
    boxMemo = { key, out };
    return out;
  }

  // does the line p..q pass through the box b?
  function segHitsBox(p, q, b) {
    let t0 = 0, t1 = 1;
    const dx = q[0] - p[0], dy = q[1] - p[1];
    for (const [pp, qq] of [[-dx, p[0] - b[0]], [dx, b[2] - p[0]], [-dy, p[1] - b[1]], [dy, b[3] - p[1]]]) {
      if (pp === 0) {
        if (qq < 0) return false;
      } else {
        const r = qq / pp;
        if (pp < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
        if (t0 > t1) return false;
      }
    }
    return true;
  }

  T.register({
    id: 'zone', name: 'Zoning', short: 'Zone', key: 'z', cursor: 'crosshair', group: 'build', takesRight: true,
    icon: '<path d="M3 21V10l5-4 5 4v11zM13 21V7l4-3 4 3v14zM6 13h2M6 17h2M16 10h2M16 14h2M16 18h2"/>',
    get hint() {
      const er = T.opts.zoneErase ? 'Removes zoning · ' : '';
      const b = T.opts.zoneBrush;
      const how = b === 'box' ? 'Drag a rectangle over the streets to zone their fronts'
        : b === 'street' ? 'Click or drag along roads to zone the whole side under the cursor · Shift does both sides'
          : b === 'lot' ? 'Click beside a road to put down one lot · [ and ] make it narrower or wider'
            : 'Drag along roads to zone the cells under the cursor · Shift does both sides';
      return er + how + ' · right-drag dezones';
    },
    hover: null, painting: false, erase: false, last: null, box: null,
    pick(ev) {
      if (!V.editable('zones') || !V.layer('roads').visible) return null;
      const depth = Z.spec(T.opts.zoneUse, T.opts.zoneDensity).depth;
      const hit = R.hitSegment(ev.x, ev.y, depth + 6, true);
      return hit && (R.type(hit.seg).ring || hit.seg.roundabout) ? null : hit;
    },
    // the stretch (fractions) the current brush covers at a hit; `from`: the station the drag was last at
    range(hit, from) {
      const seg = hit.seg, b = T.opts.zoneBrush;
      if (b === 'street') return [0, 1];
      if (b === 'lot') return lotRange(seg, hit.s);
      const r = BRUSH_REACH[T.opts.zoneSize] || 12;
      return Z.snapRange(seg, Math.min(hit.s, from == null ? hit.s : from) - r, Math.max(hit.s, from == null ? hit.s : from) + r);
    },
    sides(hit, shift) {
      return shift && T.opts.zoneBrush !== 'lot' ? [1, -1] : [hit.side];
    },
    apply(hit, shift) {
      const from = this.last && this.last.seg === hit.seg.id ? this.last.s : null;
      const f = this.range(hit, from);
      this.last = { seg: hit.seg.id, s: hit.s };
      if (!f) return;
      for (const side of this.sides(hit, shift)) {
        const key = hit.seg.id + '|' + side + '|' + f[0].toFixed(4) + '|' + f[1].toFixed(4);
        if (this.done.has(key)) continue;
        this.done.add(key);
        if (this.erase) Z.unpaint(hit.seg.id, side, f[0], f[1]);
        else Z.paint(hit.seg.id, side, f[0], f[1], T.opts.zoneUse, T.opts.zoneDensity, T.opts.zoneBrush === 'lot' ? { single: true } : null);
      }
    },
    onDown(ev) {
      if (!V.editable('zones')) return MB.ui.toast('The Zones layer is hidden or locked.');
      this.erase = ev.button === 2 || T.opts.zoneErase;
      this.done = new Set();
      this.last = null;
      if (T.opts.zoneBrush === 'box') {
        this.box = { x0: ev.x, y0: ev.y, x1: ev.x, y1: ev.y };
        this.painting = true;
        return;
      }
      this.painting = true;
      D.begin(this.erase ? 'Remove zoning' : T.opts.zoneBrush === 'lot' ? 'Place lot' : 'Zone');
      const hit = this.pick(ev);
      if (hit) this.apply(hit, ev.shift);
    },
    onMove(ev) {
      this.hover = this.pick(ev);
      this.shift = ev.shift;
      if (this.box && this.painting) {
        this.box.x1 = ev.x;
        this.box.y1 = ev.y;
        return;
      }
      if (this.painting && this.hover && T.opts.zoneBrush !== 'lot') this.apply(this.hover, ev.shift);
    },
    onUp() {
      if (!this.painting) return;
      this.painting = false;
      if (this.box) {
        const bx = this.box, b = [Math.min(bx.x0, bx.x1), Math.min(bx.y0, bx.y1), Math.max(bx.x0, bx.x1), Math.max(bx.y0, bx.y1)];
        this.box = null;
        if (b[2] - b[0] < 2 && b[3] - b[1] < 2) return;
        const list = boxRanges(b);
        if (!list.length) return;
        D.transact(this.erase ? 'Remove zoning' : 'Zone', () => {
          for (const it of list) {
            if (this.erase) Z.unpaint(it.seg.id, it.side, it.f[0], it.f[1]);
            else Z.paint(it.seg.id, it.side, it.f[0], it.f[1], T.opts.zoneUse, T.opts.zoneDensity);
          }
        });
        return;
      }
      D.commit();
    },
    onCancel() {
      if (this.box) this.box = null;
      else if (this.painting) D.cancel();
      this.painting = false;
    },
    onKey(e) {
      if (e.key === 'Escape') {
        this.onCancel();
        return true;
      }
      if (T.opts.zoneBrush === 'lot' && (e.key === '[' || e.key === ']')) {
        T.opts.zoneLotCells = U.clamp((T.opts.zoneLotCells | 0) + (e.key === ']' ? 1 : -1), -20, 40);
        T.saveOpts();
        V.request();
        return true;
      }
    },
    deactivate() {
      this.onCancel();
      this.hover = null;
    },
    subbar() {
      const ui = MB.ui, o = T.opts;
      return [
        ui.group(BRUSHES.map(([id, name, tip]) => ui.chip(name, o.zoneBrush === id, tip, () => ((o.zoneBrush = id), T.saveOpts())))),
        o.zoneBrush === 'brush' ? ui.group(['S', 'M', 'L'].map((k) => ui.chip(k, o.zoneSize === k, 'Brush size: about ' + BRUSH_REACH[k] * 2 + ' m of street', () => ((o.zoneSize = k), T.saveOpts())))) : null,
        o.zoneBrush === 'lot' ? ui.group(ui.chip('Width ' + (o.zoneLotCells > 0 ? '+' : '') + (o.zoneLotCells | 0), false, 'Cells added to or taken from the density’s lot width ([ and ] change it); click to reset', () => ((o.zoneLotCells = 0), T.saveOpts()))) : null,
        ui.group(Z.USES.filter((u) => !u.hidden).map((u) => ui.chip([ui.swatch(u.color), u.name], !o.zoneErase && o.zoneUse === u.id, u.name, () => ((o.zoneUse = u.id), (o.zoneErase = false), T.saveOpts())))),
        ui.group(Z.DENSITIES.map((d) => ui.chip(d[0].toUpperCase() + d.slice(1), o.zoneDensity === d, d + ' density', () => ((o.zoneDensity = d), T.saveOpts())))),
        ui.group(ui.chip('Dezone', o.zoneErase, 'Remove zoning instead of adding it (or right-drag with any brush)', () => ((o.zoneErase = !o.zoneErase), T.saveOpts()))),
      ];
    },
    draw(ctx) {
      if (!V.mouse.inside && !this.box) return;
      const erase = this.painting ? this.erase : T.opts.zoneErase;
      const col = erase ? V.COLORS.danger : Z.use(T.opts.zoneUse).color;
      V.worldSpace(ctx);
      const z = V.cam.zoom;
      // the cell grid of the streets near the cursor (or inside the box)
      const bx = this.box ? [Math.min(this.box.x0, this.box.x1), Math.min(this.box.y0, this.box.y1), Math.max(this.box.x0, this.box.x1), Math.max(this.box.y0, this.box.y1)] : null;
      const around = bx ? [bx[0] - 20, bx[1] - 20, bx[2] + 20, bx[3] + 20] : [V.mouse.x - 140, V.mouse.y - 140, V.mouse.x + 140, V.mouse.y + 140];
      if (z > 0.6) {
        // one path for every cell outline and one per use for the zoned cells, not a path per cell
        const runsBy = new Map();
        for (const zn of D.list(ZONES)) {
          const k = zn.segment + '|' + zn.side;
          if (!runsBy.has(k)) runsBy.set(k, []);
          runsBy.get(k).push({ r: rangeOf(zn), use: zn.use });
        }
        const all = new Path2D(), byUse = new Map();
        for (const seg of D.list(R.SEGS)) {
          if (R.type(seg).ring || seg.roundabout) continue;
          const g = R.geo(seg), gb = g.bbox;
          if (gb[2] < around[0] || gb[0] > around[2] || gb[3] < around[1] || gb[1] > around[3]) continue;
          const c = Z.cellsOf(seg), off = R.dims(seg).total / 2 + GAP, inner = off + 0.3, outer = off + Math.min(3.4, c.cell - 0.6);
          for (const side of [1, -1]) {
            const runs = runsBy.get(seg.id + '|' + side) || [];
            for (let k = 0; k < c.n; k++) {
              const s0 = c.c0 + k * c.cell, s1 = s0 + c.cell, mid = (s0 + s1) / 2 / c.len;
              const run = runs.find((q) => mid >= q.r[0] && mid <= q.r[1]);
              const a = sideLine(g, side, s0, s1, inner), b = sideLine(g, side, s0, s1, outer);
              const path = new Path2D();
              path.moveTo(a[0][0], a[0][1]);
              for (let i = 1; i < a.length; i++) path.lineTo(a[i][0], a[i][1]);
              for (let i = b.length - 1; i >= 0; i--) path.lineTo(b[i][0], b[i][1]);
              path.closePath();
              all.addPath(path);
              if (run) {
                if (!byUse.has(run.use)) byUse.set(run.use, new Path2D());
                byUse.get(run.use).addPath(path);
              }
            }
          }
        }
        ctx.globalAlpha = 0.55;
        for (const [use, path] of byUse) {
          ctx.fillStyle = Z.use(use).color;
          ctx.fill(path);
        }
        ctx.lineWidth = 1 / z;
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.28;
        ctx.stroke(all);
        ctx.globalAlpha = 1;
      }
      const shade = (seg, side, f, d) => {
        const g = R.geo(seg), off = R.dims(seg).total / 2 + GAP;
        const band = [...sideLine(g, side, f[0] * g.len, f[1] * g.len, off), ...sideLine(g, side, f[0] * g.len, f[1] * g.len, off + d).reverse()];
        ctx.beginPath();
        P.trace(ctx, { polygon: band });
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.3;
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2 / z;
        ctx.stroke();
      };
      if (bx) {
        for (const it of boxRanges(bx)) shade(it.seg, it.side, it.f, erase ? Z.CELL : depthOn(it.seg));
        ctx.globalAlpha = 1;
        ctx.setLineDash([6 / z, 4 / z]);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.5 / z;
        ctx.strokeRect(bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1]);
        ctx.setLineDash([]);
      } else if (this.hover && R.seg(this.hover.seg.id) && T.opts.zoneBrush !== 'box') {
        const f = this.range(this.hover, this.painting && this.last && this.last.seg === this.hover.seg.id ? this.last.s : null);
        const depth = depthOn(this.hover.seg);
        if (f) for (const side of this.sides(this.hover, this.shift)) shade(this.hover.seg, side, f, erase ? Z.CELL : depth);
        if (f && T.opts.zoneBrush === 'lot' && !erase) {
          // the lot's size, beside it
          const g = R.geo(this.hover.seg), w = (f[1] - f[0]) * g.len, p = G.polyAt(g.poly, g.cum, ((f[0] + f[1]) / 2) * g.len), sd = this.hover.side, off = R.dims(this.hover.seg).total / 2 + GAP + depth / 2;
          V.screenSpace(ctx);
          const sp = V.w2s(p.x - p.ty * sd * off, p.y + p.tx * sd * off);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff';
          ctx.font = '12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(Math.round(w) + ' × ' + Math.round(depth) + ' m', sp[0], sp[1]);
          V.worldSpace(ctx);
        }
      }
      ctx.globalAlpha = 1;
      V.screenSpace(ctx);
    },
  });
})();
