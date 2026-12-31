// Shared clash audit: measures what is drawn, not where it is anchored. Run it on any map with
// houses built, after the 3D view has drawn them (the front steps are recorded as drawn).
//   const a = await clashAudit(page);            // optional RegExp source over building types
//   check('nothing drawn passes through anything else', clashOk(a), a);
// What it checks, each a list of examples and a count (…N):
//   crownOverLot   a yard tree's crown (MB.view3d.crownRadius, the width it is drawn) past its lot line
//   crownInWall    a yard tree's crown into its own house
//   streetCrown    a street tree's crown into a building's wall
//   propOutLot     a garden prop out of its lot
//   propInHouse    a garden prop inside its house
//   propOnPaving   a garden prop on the driveway, the front walk or where the bicycles stand
//   propOverlap    two garden props in each other
//   trunkInProp    a yard tree's trunk through a garden prop
//   stepsOutLot    a flight of front steps past the lot line (into the street or next door)
//   stepsOnDrive   front steps down on to the driveway or parking pad
//   stepsBlocked   a garden prop, a tree or the bicycles on the steps
//   fenceInHouse   a fence through a house
//   houseInHouse   one building's footprint in another's
//   trainOnRoad    a train drawn standing across a level crossing
//   onLine         a building or a lot on a surface line's track bed (or a building at its fence)
//   postOnRoad     a level-crossing post or barrier pivot on a road's carriageway
//   postInBuilding a level-crossing post inside a building
//   mastInBuilding an overhead portal's mast inside a building
//   stationClash   a station's building or platforms in a building, or a lot on its platforms
//   treeAtPole     a tree's crown (street, yard, pad, park or wood) through a utility pole or lamp post, or up into
//                  the wires strung over it (furniture.js polesOn; treegen.js offPoles keeps them clear)
//   windowCut      a window or door cut off by its eave's soffit (facadeAudit, below)
//   partOnOpening  a part hung on a wall across a window or door (facadeAudit, below)
//   partThroughRoof a part hung on a wall up through a roof (facadeAudit, below)
export async function clashAudit(page, typeRe) {
  // the steps are recorded when the 3D view draws a building: draw them all first, then put the
  // view back as it was
  const was = await page.evaluate(() => MB.view3d.mode);
  if (was !== 'full') await page.evaluate(() => MB.view3d.setMode('full'));
  for (let i = 0; i < 150; i++) { await new Promise((r) => setTimeout(r, 400)); if (await page.evaluate(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  const res = await page.evaluate((src) => {
    const D = MB.doc, G = MB.geom, B = MB.buildings, V3 = MB.view3d, TG = MB.treegen, re = src ? new RegExp(src) : null;
    const K = ['crownOverLot', 'crownInWall', 'streetCrown', 'propOutLot', 'propInHouse', 'propOnPaving', 'propOverlap', 'trunkInProp', 'stepsOutLot', 'stepsOnDrive', 'stepsBlocked', 'fenceInHouse', 'houseInHouse', 'trainOnRoad', 'onLine', 'postOnRoad', 'postInBuilding', 'mastInBuilding', 'stationClash', 'treeAtPole'];
    const out = { houses: 0, trees: 0, props: 0, steps: 0, fences: 0, streetTrees: 0, railSegs: 0, crossings: 0, masts: 0, stations: 0 };
    for (const k of K) out[k] = [];
    const ring = (p) => [...p, p[0]];
    const ins = (poly, x, y, m) => G.pointInPoly(poly, x, y) && G.nearestOnPoly(ring(poly), x, y).d > m; // inside by more than m
    const inRect = (rc, pu, pv, pad) => rc && pu > rc.u0 + pad && pu < rc.u1 - pad && pv > (rc.v0 || 0) + pad && pv < rc.v1 - pad;
    const blds = D.list('buildings').filter((b) => b.resolved && b.resolved.footprint && b.resolved.footprint.length > 2);
    // footprints in a 20 m grid, for the street trees, fences and buildings against each other
    const CELL = 20, grid = new Map();
    const cellsOf = (bx, fn) => { for (let cx = Math.floor(bx[0] / CELL); cx <= Math.floor(bx[2] / CELL); cx++) for (let cy = Math.floor(bx[1] / CELL); cy <= Math.floor(bx[3] / CELL); cy++) fn(cx + ',' + cy); };
    for (const b of blds) { const bx = G.bbox(b.resolved.footprint); cellsOf(bx, (k) => { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); }); }
    const near = (x, y, r) => { const s = new Set(); cellsOf([x - r, y - r, x + r, y + r], (k) => (grid.get(k) || []).forEach((b) => s.add(b))); return [...s]; };
    const tag = (b) => b.buildingType;
    for (const b of blds) {
      const r = b.resolved, lot = b.lot && D.get('lots', b.lot);
      if (!lot || !lot.polygon || !lot.front || lot.front.length < 2 || (re && !re.test(b.buildingType))) continue;
      const pad = MB.furniture.pad && MB.furniture.pad(b), farm = B.FARMS.includes(B.character(B.type(b.buildingType)));
      const lr = ring(lot.polygon), fr = ring(r.footprint), fp = r.footprint;
      const fF = B.frontFrame(lot), loc = (p) => fF.local(p);
      const dr = MB.furniture.dress(b), g = MB.garden && MB.garden.applies(b) ? MB.garden.of(b) : null;
      if (g) out.houses++;
      // yard trees
      const trees = pad || farm ? [] : TG.forBuilding(b).filter((t) => t.src.source === 'lot' && t.src.index < 1000);
      // (a paved lot's street-strip trees may lean over the sidewalk, but never into its own walls)
      if (pad) for (const t of TG.forBuilding(b).filter((t) => t.src.source === 'lot')) {
        out.trees++;
        const cr = V3.crownRadius(t);
        for (const o of near(t.x, t.y, cr + 1)) {
          const ofp = o.resolved.footprint, dw = G.pointInPoly(ofp, t.x, t.y) ? -1 : G.nearestOnPoly(ring(ofp), t.x, t.y).d;
          if (cr * 0.8 > dw + 0.05) { out.crownInWall.push(`${tag(b)} lot ${t.species} r${cr.toFixed(2)} wall ${dw.toFixed(2)} ${tag(o)}`); break; }
        }
      }
      for (const t of trees) {
        out.trees++;
        const cr = V3.crownRadius(t), dl = G.nearestOnPoly(lr, t.x, t.y).d, dw = G.nearestOnPoly(fr, t.x, t.y).d;
        if (cr > dl + 0.05) out.crownOverLot.push(`${tag(b)} ${t.species} r${cr.toFixed(2)} lot ${dl.toFixed(2)}`);
        if (cr * 0.8 > dw + 0.05) out.crownInWall.push(`${tag(b)} ${t.species} r${cr.toFixed(2)} wall ${dw.toFixed(2)}`);
      }
      // garden props
      const props = g ? g.props.filter((p) => p.u != null && p.v != null && p.t !== 'patio' && p.t !== 'bed' && p.porch == null) : [];
      const rad = (p) => (p.t === 'potstand' ? (p.w || 0.6) / 2 : (p.t === 'kura' || p.t === 'shed' || p.t === 'toora') && p.w ? Math.min(p.w, p.d || p.w) / 2 : p.r || 0.2);
      for (const p of props) {
        out.props++;
        const [x, y] = g.world(p.u, p.v), pr = rad(p);
        // (a pot stand is long and thin: its own corners)
        const outLot = p.t === 'potstand' ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([a, c]) => { const q = g.world(p.u + (a * p.w) / 2, p.v + c * 0.2); return !G.pointInPoly(lot.polygon, q[0], q[1]); })
          : !G.pointInPoly(lot.polygon, x, y) || G.nearestOnPoly(lr, x, y).d < pr * 0.5 - 0.05;
        // (a shop's planters and boards stand on the sidewalk by design: tests/front-app.mjs checks those)
        if (outLot && !p.front) out.propOutLot.push(`${tag(b)} ${p.t} r${pr.toFixed(2)} edge ${G.nearestOnPoly(lr, x, y).d.toFixed(2)}${G.pointInPoly(lot.polygon, x, y) ? '' : ' (outside)'}`);
        // (a tall plant's whole reach off the walls: a saguaro's arms, an ocotillo's canes, a yucca's leaves)
        const reach = /^(saguaro|ocotillo|yucca|agave|prickly)$/.test(p.t) ? pr : pr * 0.5;
        if (G.pointInPoly(fp, x, y) || G.nearestOnPoly(fr, x, y).d < reach - 0.05) out.propInHouse.push(`${tag(b)} ${p.t}`);
        if (dr && (inRect(dr.drive, p.u, p.v, -pr * 0.3) || inRect(dr.walk, p.u, p.v, -pr * 0.3) || inRect(dr.bikes, p.u, p.v, -pr * 0.3))) out.propOnPaving.push(`${tag(b)} ${p.t}`);
        for (const t of trees) if (Math.hypot(t.x - x, t.y - y) < pr * 0.7 + 0.15) out.trunkInProp.push(`${tag(b)} ${t.species} in ${p.t}`);
      }
      // (a planned yard's own things, js/home-yard.js: measured by their rectangles; a tuft of grass is round; a terrace, a
      // pergola, a low wall round a bed is what the others stand on, under or inside, and counts for nothing here)
      const own = (p) => p.t === 'home' && p.k !== 'tuft' && p.rect, dist = (r, p) => Math.hypot(Math.max(r[0] - p.u, 0, p.u - r[2]), Math.max(r[1] - p.v, 0, p.v - r[3])), what = (p) => (p.t === 'home' ? p.k : p.t);
      for (let i = 0; i < props.length; i++) for (let j = i + 1; j < props.length; j++) {
        const a = props[i], c = props[j], soft = (p) => p.t === 'bush' || p.t === 'azalea' || p.k === 'tuft', pair = soft(a) && soft(c) ? 'bush+bush' : [a.t, c.t].sort().join('+');
        if (a.t === 'umbrella' || c.t === 'umbrella') continue; // (its canopy stands over the table and chairs)
        if (a.k === 'plantbed' || c.k === 'plantbed') continue; // (the bed the plants stand in)
        if ((a.t === 'home' && MB.homeYard.OVER.has(a.k)) || (c.t === 'home' && MB.homeYard.OVER.has(c.k))) continue;
        if (own(a) || own(c)) {
          const [x, y] = own(a) ? [a, c] : [c, a], r = x.rect, q = y.rect;
          if (own(y) ? Math.min(r[2], q[2]) - Math.max(r[0], q[0]) > 0.05 && Math.min(r[3], q[3]) - Math.max(r[1], q[1]) > 0.05 : y.t !== 'umbrella' && dist(r, y) < rad(y) * 0.45) out.propOverlap.push(`${tag(b)} ${what(a)}+${what(c)}`);
          continue;
        }
        // (shrubs may grow into a clump: only one bush on top of another counts)
        if (Math.hypot(a.u - c.u, a.v - c.v) < (rad(a) + rad(c)) * (pair === 'bush+bush' ? 0.3 : 0.55)) out.propOverlap.push(`${tag(b)} ${what(a)}+${what(c)}`);
      }
      // front steps as drawn
      for (const st of V3.stepsOf(b.id)) {
        out.steps++;
        const tx = -st.ny, ty = st.nx, R0 = st.reach;
        const at = (s, o) => [st.x + st.nx * o + tx * s, st.y + st.ny * o + ty * s];
        const corners = [at(-st.hw, 0.1), at(st.hw, 0.1), at(st.hw, R0), at(-st.hw, R0)];
        // (a row house built to the sidewalk brings its steps down on to it, as a city's do)
        // (measured as view3d roomOut does: out in 5 cm steps along the middle and both edges)
        let room = 3;
        for (let d = 0.05; d <= 3 && room === 3; d += 0.05) for (const s0 of [-st.hw, 0, st.hw]) if (!G.pointInPoly(lot.polygon, st.x + st.nx * d + tx * s0, st.y + st.ny * d + ty * s0)) { room = d - 0.05; break; }
        const atLine = room < 0.5;
        if (!atLine && corners.some((q) => !G.pointInPoly(lot.polygon, q[0], q[1]) && G.nearestOnPoly(lr, q[0], q[1]).d > 0.1)) out.stepsOutLot.push(`${tag(b)} reach ${R0.toFixed(2)}`);
        const lc = corners.map(loc), su0 = Math.min(...lc.map((q) => q[0])), su1 = Math.max(...lc.map((q) => q[0])), sv0 = Math.min(...lc.map((q) => q[1])), sv1 = Math.max(...lc.map((q) => q[1]));
        const hit = (rc, m) => rc && su0 < rc.u1 - m && su1 > rc.u0 + m && sv0 < rc.v1 - m && sv1 > (rc.v0 || 0) + m;
        // (a side door's steps down on to the driveway are how American houses are built: front steps only)
        const front = -(st.nx * fF.v[0] + st.ny * fF.v[1]) > 0.5;
        if (front && dr && hit(dr.drive, 0.05) && !dr.drive.under) out.stepsOnDrive.push(`${tag(b)} steps ${su0.toFixed(1)}-${su1.toFixed(1)} drive ${dr.drive.u0.toFixed(1)}-${dr.drive.u1.toFixed(1)}`);
        if (dr && hit(dr.bikes, 0.05)) out.stepsBlocked.push(`${tag(b)} bikes`);
        // (in the steps' own frame: along the flight and out from the door)
        const onSteps = (x, y, m) => { const dx = x - st.x, dy = y - st.y, s = dx * tx + dy * ty, o = dx * st.nx + dy * st.ny; return Math.abs(s) < st.hw + m && o > 0.1 - m && o < R0 + m; };
        const why = () => { // (which door the flight is at: the nearest of the doors the garden knows, for fixing)
          const ds = V3.doors(b).map((d) => Math.hypot(d.x - st.x, d.y - st.y));
          const bb = MB.yard.built ? MB.yard.built(b) : b, cf = MB.yard.ccw(bb.resolved.footprint);
          const xs = MB.yard.extraDoors(b, cf).map((xd) => { const p0 = cf[xd.i], p1 = cf[(xd.i + 1) % cf.length], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; return Math.hypot(p0[0] + ((p1[0] - p0[0]) * xd.d) / l - st.x, p0[1] + ((p1[1] - p0[1]) * xd.d) / l - st.y); });
          const ps = (MB.yard.extras(b) || { steps: [] }).steps.map((q) => Math.hypot(q.x - st.x, q.y - st.y));
          const secs = (b.resolved.sections || []).length;
          return `xdoor ${xs.length ? Math.min(...xs).toFixed(1) : '-'} pstep ${ps.length ? Math.min(...ps).toFixed(1) : '-'} secs ${secs} massing ${!!b.resolved.massing} door ${ds.length ? Math.min(...ds).toFixed(1) : '-'} reach ${R0.toFixed(1)} hw ${st.hw.toFixed(1)} porch ${(MB.yard.extras(b) || { steps: [] }).steps.length}`;
        };
        for (const p of props) { if (p.t === 'home' && MB.homeYard.OVER.has(p.k)) { // (laid over a stretch of ground, not a disc: what stands up is tried along its own lines)
          const r = p.rect, L = p.k === 'railing' && p.a && p.b ? [[p.a, p.b]] : !r ? [] : p.k === 'seatwall' ? [[[r[0], r[3]], [r[2], r[3]]]] : p.k === 'lowfence' || p.k === 'boxedge' ? [[[r[0], r[1]], [r[2], r[1]]], [[r[2], r[1]], [r[2], r[3]]], [[r[2], r[3]], [r[0], r[3]]], [[r[0], r[3]], [r[0], r[1]]]] : [];
          const open = (u) => p.k === 'seatwall' && [(r[0] + r[2]) / 2, ...(p.ways || [])].some((w) => Math.abs(u - w) < 0.9);
          if (L.some(([e, f]) => { const n = Math.ceil(Math.hypot(f[0] - e[0], f[1] - e[1]) / 0.25) || 1; for (let i = 0; i <= n; i++) { const u = e[0] + (f[0] - e[0]) * i / n, v = e[1] + (f[1] - e[1]) * i / n; if (!open(u) && onSteps(...g.world(u, v), 0)) return true; } return false; })) out.stepsBlocked.push(`${tag(b)} ${what(p)} (${why()})`);
          continue;
        } const [x, y] = g.world(p.u, p.v); if (onSteps(x, y, rad(p) * 0.5)) out.stepsBlocked.push(`${tag(b)} ${what(p)} (${why()})`); }
        for (const t of trees) if (onSteps(t.x, t.y, 0.3)) out.stepsBlocked.push(`${tag(b)} tree (${why()})`);
      }
      // other buildings in this one
      for (const o of near(...G.centroid ? [G.centroid(fp)[0], G.centroid(fp)[1], 40] : [fp[0][0], fp[0][1], 40])) {
        if (o === b || o.id < b.id) continue;
        const of = o.resolved.footprint;
        if (of.some((q) => ins(fp, q[0], q[1], 0.2)) || fp.some((q) => ins(of, q[0], q[1], 0.2))) out.houseInHouse.push(`${tag(b)} / ${tag(o)}`);
      }
    }
    // street trees against walls
    for (const s of D.list(MB.roads.SEGS)) for (const t of TG.forSeg(s)) {
      out.streetTrees++;
      const cr = V3.crownRadius(t);
      for (const b of near(t.x, t.y, cr + 1)) {
        const fp = b.resolved.footprint, d = G.pointInPoly(fp, t.x, t.y) ? -1 : G.nearestOnPoly(ring(fp), t.x, t.y).d;
        if (cr * 0.8 > d + 0.05) { out.streetCrown.push(`${t.species} r${cr.toFixed(2)} wall ${d.toFixed(2)} ${tag(b)}`); break; }
      }
    }
    // fences through houses (lot fences and the gardens' own)
    const fences = [...D.list('fences'), ...(MB.garden ? MB.garden.fences() : [])];
    for (const f of fences) {
      const pts = f.points || [];
      out.fences++;
      let bad = null;
      for (let k = 0; k < pts.length - 1 && !bad; k++) {
        const a = pts[k], c = pts[k + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(l / 0.3));
        for (let i = 0; i <= n && !bad; i++) {
          const x = a[0] + ((c[0] - a[0]) * i) / n, y = a[1] + ((c[1] - a[1]) * i) / n;
          for (const b of near(x, y, 1)) if (ins(b.resolved.footprint, x, y, 0.15)) { bad = `${f.style} through ${tag(b)} at ${x.toFixed(1)},${y.toFixed(1)} (${f.id ? 'lot fence ' + f.id : 'garden ' + (f.building || f.b || f.kind || '?')} own:${f.building === b.id || f.b === b.id})`; break; }
        }
      }
      if (bad) out.fenceInHouse.push(bad);
    }
    // ---- the railway (TOKYO_PACKS_PLAN.md phase 1b) ----
    const Rail = MB.rail, R = MB.roads, inAny = (x, y, m) => near(x, y, 2).find((b) => ins(b.resolved.footprint, x, y, m));
    const lots = D.list('lots').filter((l) => l.polygon && l.polygon.length > 2);
    for (const seg of D.list(Rail.SEGS)) {
      if (seg.grade === 'street' || Rail.aerial(seg) || Rail.buried(seg)) continue;
      out.railSegs++;
      const g = Rail.geo(seg), spec = Rail.spec(seg), half = Rail.bedHalf(seg, spec), lim = spec.fence ? half + 0.9 : half;
      const surf = (x, y) => { const n = G.nearestOnPoly(g.poly, x, y); return n.d < lim && Rail.gradeAt(seg, g.cum[n.i] + n.f * ((g.cum[n.i + 1] || g.cum[n.i]) - g.cum[n.i])) === 'surface' ? n.d : null; };
      // buildings: a corner within the bed (and its fence), or the track through its footprint
      const bx = [g.bbox[0] - lim, g.bbox[1] - lim, g.bbox[2] + lim, g.bbox[3] + lim], seen = new Set();
      cellsOf(bx, (k) => (grid.get(k) || []).forEach((b) => seen.add(b)));
      for (const b of seen) {
        const fp = b.resolved.footprint;
        let hit = fp.some((q) => surf(q[0], q[1]) != null);
        for (let s = 0; s <= g.len && !hit; s += 2) { const p = G.polyAt(g.poly, g.cum, s); if (G.pointInPoly(fp, p.x, p.y) && Rail.gradeAt(seg, s) === 'surface') hit = true; }
        if (hit) out.onLine.push(`${tag(b)} on ${seg.id}`);
      }
      for (const l of lots) if (G.boxOverlap(G.bbox(l.polygon), bx) && l.polygon.some((q) => { const d = surf(q[0], q[1]); return d != null && d < half - 0.05; })) out.onLine.push(`lot ${l.id} on ${seg.id}`);
      // the overhead's masts
      for (const p of Rail.portals(seg, spec)) for (const sg of [1, -1]) {
        out.masts++;
        const x = p.x + p.nx * p.mast * sg, y = p.y + p.ny * p.mast * sg, b = inAny(x, y, -0.25);
        if (b) out.mastInBuilding.push(`${seg.id} s${Math.round(p.s)} in ${tag(b)}`);
      }
    }
    // trains standing across a level crossing (as drawn: V3.transitStats.spans)
    for (const sp of (V3.transitStats && V3.transitStats.spans) || []) {
      const seg = Rail.seg(sp.seg);
      if (!seg) continue;
      for (const q of Rail.crossingsOn(seg)) { const dm = R.dims(R.seg(q.c.road)); if (q.s > sp.span[0] - dm.roadway / 2 && q.s < sp.span[1] + dm.roadway / 2) out.trainOnRoad.push(`${sp.station ? 'station ' + sp.station : 'line'} train on ${seg.id} over ${q.c.road}`); }
    }
    // level crossings' posts and arms
    for (const c of Rail.crossings()) {
      if (c.kind !== 'level') continue;
      const L = Rail.crossingLayout(c);
      if (!L) continue;
      out.crossings++;
      for (const p of [...L.posts, ...L.arms]) {
        for (const s of D.list(R.SEGS)) {
          const rg = R.geo(s);
          if (p.x < rg.bbox[0] - 30 || p.x > rg.bbox[2] + 30 || p.y < rg.bbox[1] - 30 || p.y > rg.bbox[3] + 30) continue;
          if (G.nearestOnPoly(rg.poly, p.x, p.y).d < R.dims(s).roadway / 2 - 0.05) { out.postOnRoad.push(`${L.style} on ${s.id}`); break; }
        }
        const b = inAny(p.x, p.y, -0.2);
        if (b) out.postInBuilding.push(`${L.style} in ${tag(b)}`);
      }
    }
    // stations: their building and platforms against buildings, lots off the platforms
    for (const st of D.list(Rail.STATIONS)) {
      const L = Rail.stationLayout(st);
      if (!L) continue;
      out.stations++;
      const mine = [...L.platforms, ...(L.building ? [L.building.footprint] : [])];
      for (const pg of mine) {
        const c = G.centroid ? G.centroid(pg) : pg[0];
        for (const b of near(c[0], c[1], L.half + 10)) {
          const fp = b.resolved.footprint;
          if (fp.some((q) => ins(pg, q[0], q[1], 0.1)) || pg.some((q) => ins(fp, q[0], q[1], 0.1))) out.stationClash.push(`${st.id} / ${tag(b)}`);
        }
      }
      for (const l of lots) for (const pg of L.platforms) if (l.polygon.some((q) => ins(pg, q[0], q[1], 0.1))) out.stationClash.push(`${st.id} platform / lot ${l.id}`);
    }
    // trees against the utility poles and the wires between them
    if (V3.treeTop) {
      const pts = [], spans = [];
      for (const s of D.list(MB.roads.SEGS)) {
        const ps = MB.furniture.polesOn(s);
        for (const p of ps) pts.push(p);
        const w = ps.filter((p) => p.wires);
        for (let i = 0; i < w.length - 1; i++) if (!w[i + 1].breakBefore) spans.push([w[i], w[i + 1], w[i].jp ? 7.05 : 7.95]);
      }
      const all = [...D.list(MB.roads.SEGS).flatMap((s) => TG.forSeg(s)), ...blds.filter((b) => !re || re.test(b.buildingType)).flatMap((b) => TG.forBuilding(b)), ...(re ? [] : D.list('greenery').flatMap((g) => TG.forArea(g).filter((t) => t.src.source !== 'under')))]; // (and the parks' and woods' trees)
      for (const t of all) {
        const cr = V3.crownRadius(t);
        for (const p of pts) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < cr * 0.8 && d < cr + 1) { out.treeAtPole.push(`${t.species} r${cr.toFixed(2)} pole ${d.toFixed(2)}`); break; } }
        for (const [a, b, h] of spans) {
          const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((t.x - a.x) * dx + (t.y - a.y) * dy) / L2)), d = Math.hypot(t.x - a.x - dx * u, t.y - a.y - dy * u);
          if (d < cr * 0.9 && V3.treeTop(t) > h - 0.3) { out.treeAtPole.push(`${t.species} top ${V3.treeTop(t).toFixed(1)} wire ${h} at ${d.toFixed(2)}`); break; }
        }
      }
    }
    for (const k of K) { out[k + 'N'] = out[k].length; out[k] = [...new Set(out[k])].slice(0, 6); }
    return out;
  }, typeRe ? String(typeRe) : null);
  Object.assign(res, await facadeAudit(page, typeRe)); // (windowCut, partOnOpening: below)
  if (was !== 'full') await page.evaluate((m) => MB.view3d.setMode(m), was);
  return res;
}
const KEYS = ['crownOverLot', 'crownInWall', 'streetCrown', 'propOutLot', 'propInHouse', 'propOnPaving', 'propOverlap', 'trunkInProp', 'stepsOutLot', 'stepsOnDrive', 'stepsBlocked', 'fenceInHouse', 'houseInHouse', 'trainOnRoad', 'onLine', 'postOnRoad', 'postInBuilding', 'mastInBuilding', 'stationClash', 'treeAtPole', 'windowCut', 'partOnOpening', 'partThroughRoof'];
export const clashOk = (a) => KEYS.every((k) => !a[k + 'N']);
export const clashBad = (a) => Object.fromEntries(KEYS.filter((k) => a[k + 'N']).map((k) => [k, [a[k + 'N'], a[k]]]));

// The facade audit (view3d V3.facadeOf): each building rebuilt out of sight, its openings against
// its own eaves and the parts hung on its walls. No shot needed, so it covers every building in
// every pack a test lays out.
//   windowCut      a window or door that straddles the soffit where the eave meets that wall,
//                  its head (trim included) above it: the eave cuts it off
//   partOnOpening  a part hung on a wall (knee brace, downspout, buoys, surf rack, shower) across
//                  a window or door on that wall, its trim included
//   partThroughRoof a part hung on a wall that reaches up through a roof face over it (the main
//                  roof's slopes and overhangs, a porch roof), or a downspout run passing through one
export async function facadeAudit(page, typeRe) {
  return page.evaluate((src) => {
    const re = src ? new RegExp(src) : null, out = { facades: 0, windowCut: [], partOnOpening: [], partThroughRoof: [] };
    // a roof face (map x, y, z corners): its height over (x, y), or null where (x, y) is not under it
    const inPoly = (pg, x, y) => { let c = false; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const a = pg[i], b = pg[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1e-9) + a[0]) c = !c; } return c; };
    const roofZ = (f, x, y) => {
      if (!inPoly(f, x, y)) return null;
      const [a, b, c] = f, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (Math.abs(nz) < 1e-6) return null; // (an upright face: no height over a point)
      return a[2] - (nx * (x - a[0]) + ny * (y - a[1])) / nz;
    };
    for (const b of MB.doc.list('buildings')) {
      if (re && !re.test(b.buildingType || '')) continue;
      let f = null;
      try { f = MB.view3d.facadeOf(b); } catch (e) { continue; }
      if (!f) continue;
      out.facades++;
      const tag = `${b.buildingType} ${b.id}`;
      // the openings that are holes in the wall (signs, screens and the like are role 3: not windows)
      const ops = f.wins.filter((w) => !(w.role >= 2.9) && w.w > 0.25 && w.h > 0.3);
      for (const e of f.eaves) {
        const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
        if (L < 0.5) continue;
        const tx = (e.b[0] - e.a[0]) / L, ty = (e.b[1] - e.a[1]) / L;
        for (const w of ops) {
          if (w.nx * e.n[0] + w.ny * e.n[1] < 0.9) continue;
          const dx = w.x - e.a[0], dy = w.y - e.a[1], off = dx * e.n[0] + dy * e.n[1], u = dx * tx + dy * ty;
          if (Math.abs(off) > 0.35 || u < e.ins[0] - 0.05 || u > L - e.ins[1] + 0.05) continue;
          const head = w.z + w.h / 2 + 0.06; // (the head trim)
          if (head > e.z + 0.02 && w.z - w.h / 2 < e.z) out.windowCut.push(`${tag}: head ${head.toFixed(2)} > soffit ${e.z.toFixed(2)}`);
        }
      }
      for (const p of f.parts) {
        for (const w of ops) {
          if (w.nx * p.nx + w.ny * p.ny < 0.8) continue;
          const dx = p.x - w.x, dy = p.y - w.y;
          if (Math.abs(dx * w.nx + dy * w.ny) > 0.5) continue;
          const along = Math.abs(-dx * w.ny + dy * w.nx);
          if (along < w.w / 2 + p.hw + 0.08 && p.z1 > w.z - w.h / 2 - 0.06 && p.z0 < w.z + w.h / 2 + 0.06) out.partOnOpening.push(`${tag}: ${p.kind}`);
        }
        // (a run crosses a roof face where, along it, it is under the face at one point and over it at another)
        for (const rf of f.roofs || []) for (const [a, c] of p.segs || []) {
          let lo = false, hi = false;
          for (let k = 0; k <= 8; k++) {
            const t2 = k / 8, x = a[0] + (c[0] - a[0]) * t2, y = a[1] + (c[1] - a[1]) * t2, z = a[2] + (c[2] - a[2]) * t2, zr = roofZ(rf, x, y);
            if (zr == null) continue;
            if (z < zr - 0.03) lo = true;
            if (z > zr + 0.03) hi = true;
          }
          if (lo && hi) out.partThroughRoof.push(`${tag}: ${p.kind}`);
        }
      }
    }
    for (const k of ['windowCut', 'partOnOpening', 'partThroughRoof']) { out[k + 'N'] = out[k].length; out[k] = [...new Set(out[k])].slice(0, 8); }
    return out;
  }, typeRe ? String(typeRe) : null);
}
