// Smaller layers: hand-placed trees, footpaths and points of interest.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, V = MB.view, T = MB.tools;
  const h = U.h;

  // ================================ Trees ====================================================

  const TREES = 'trees';
  const Tr = (MB.trees = { TREES });
  Tr.SPECIES = [
    { id: 'maple', name: 'Maple', color: '#5c9a50', crown: 4.5 },
    { id: 'oak', name: 'Oak', color: '#46803f', crown: 5.5 },
    { id: 'pitch-pine', name: 'Pitch pine', color: '#2f6447', crown: 3.2 },
    { id: 'birch', name: 'Birch', color: '#86ad5c', crown: 3.4 },
    // bushes: low, no trunk to speak of. Never part of 'Mixed species'.
    { id: 'boxwood', name: 'Bush · boxwood', color: '#3f7a3a', crown: 1.2, shrub: true },
    { id: 'rhododendron', name: 'Bush · rhododendron', color: '#35693c', crown: 2.2, shrub: true },
    { id: 'hydrangea', name: 'Bush · hydrangea (blue)', color: '#8f9fd8', crown: 1.5, shrub: true },
    { id: 'rose', name: 'Bush · roses', color: '#c8526c', crown: 1.1, shrub: true },
    { id: 'forsythia', name: 'Bush · forsythia (yellow)', color: '#d9c13e', crown: 1.8, shrub: true },
  ];
  Tr.species = (id) => Tr.SPECIES.find((s) => s.id === id) || Tr.SPECIES[0];

  // Spatial hash of hand-placed trees, rebuilt lazily after edits.
  const CELL = 32;
  let grid = null;
  const cellKey = (x, y) => Math.floor(x / CELL) + ',' + Math.floor(y / CELL);
  function index() {
    if (!grid) {
      grid = new Map();
      for (const t of D.list(TREES)) insert(t);
    }
    return grid;
  }
  function insert(t) {
    const k = cellKey(t.x, t.y);
    let c = grid.get(k);
    if (!c) grid.set(k, (c = []));
    c.push(t);
  }
  D.on('load', () => (grid = null));
  D.on('op', (op) => {
    if (op.path !== TREES) return;
    if (op.t === 'addm' && grid) for (const t of op.items) insert(t);
    else grid = null;
  });
  Tr.within = function (x, y, r) {
    const out = [], g = index();
    for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++) {
      for (let cy = Math.floor((y - r) / CELL); cy <= Math.floor((y + r) / CELL); cy++) {
        const c = g.get(cx + ',' + cy);
        if (c) for (const t of c) if (Math.hypot(t.x - x, t.y - y) <= r) out.push(t);
      }
    }
    return out;
  };

  // Draw a list of trees ({x, y, species, scale}); shared with generated trees in later milestones.
  Tr.paint = function (ctx, trees) {
    const z = V.cam.zoom;
    if (z < 0.12 || !trees.length) return;
    V.worldSpace(ctx);
    const bySpecies = new Map();
    for (const t of trees) {
      if (z < 2.5 && Tr.species(t.species).meadow) continue; // (a meadow's grass: its painted ground says it from far off)
      if (!bySpecies.has(t.species)) bySpecies.set(t.species, []);
      bySpecies.get(t.species).push(t);
    }
    for (const [id, list] of bySpecies) {
      const sp = Tr.species(id);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      if (z < 0.7) {
        const s = Math.max(sp.crown, 1.6 / z);
        for (const t of list) ctx.rect(t.x - s / 2, t.y - s / 2, s, s);
      } else {
        for (const t of list) {
          const r = (sp.crown / 2) * (t.scale || 1);
          ctx.moveTo(t.x + r, t.y);
          ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      if (z >= 2.5) {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 0.25;
        ctx.stroke();
      }
    }
    V.screenSpace(ctx);
  };

  V.addLayer({
    id: 'trees', name: 'Trees', order: 80,
    draw(ctx) {
      const b = V.bounds(), g = index(), vis = [];
      const cells = ((b[2] - b[0]) / CELL) * ((b[3] - b[1]) / CELL);
      if (cells > g.size * 4) {
        for (const c of g.values()) for (const t of c) if (t.x >= b[0] - 6 && t.x <= b[2] + 6 && t.y >= b[1] - 6 && t.y <= b[3] + 6) vis.push(t);
      } else {
        for (let cx = Math.floor((b[0] - 6) / CELL); cx <= Math.floor((b[2] + 6) / CELL); cx++) {
          for (let cy = Math.floor((b[1] - 6) / CELL); cy <= Math.floor((b[3] + 6) / CELL); cy++) {
            const c = g.get(cx + ',' + cy);
            if (c) for (const t of c) vis.push(t);
          }
        }
      }
      Tr.paint(ctx, vis);
      for (const fn of Tr.extraDraw) fn(ctx, b);
    },
  });
  Tr.extraDraw = [];
  // the list to pick a tree from: what grows where the map is, then the rest of the world
  Tr.options = () => { const near = MB.woods.speciesHere(MB.buildings.biomeAt(V.cam.x, V.cam.y)), all = Tr.SPECIES.map((s) => [s.id, s.name]); return [['mixed', 'This region\'s trees'], { group: 'From here', options: all.filter((s) => near.has(s[0])) }, { group: 'From other places', options: all.filter((s) => !near.has(s[0])) }]; };

  T.defOpts({ treeSpecies: 'mixed', treeDensity: 1.2, treeErase: false, brushRadius: 20 });
  T.register({
    id: 'trees', name: 'Tree scatter', short: 'Trees', key: 't', cursor: 'crosshair', group: 'nature',
    icon: '<path d="M12 22v-5M12 17l-6 0 4-5H7l5-8 5 8h-3l4 5z"/>',
    hint: 'Drag to scatter trees · click for a single tree · [ ] brush size · Shift erases',
    painting: null, cur: null,
    stamp(x, y, erase) {
      const r = T.opts.brushRadius;
      if (erase) return D.removeItems(TREES, Tr.within(x, y, r));
      // Density is trees per 100 m²; each stamp only tops the circle up to that density.
      const want = Math.max(1, Math.round((Math.PI * r * r * T.opts.treeDensity) / 100));
      const have = Tr.within(x, y, r).length;
      const added = [];
      for (let i = 0, tries = 0; i < want - have && tries < want * 6; tries++) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r;
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
        if (Tr.within(px, py, 2.6).length || added.some((t) => Math.hypot(t.x - px, t.y - py) < 2.6)) continue;
        added.push(this.make(px, py));
        i++;
      }
      D.addItems(TREES, added);
    },
    make(x, y) {
      const sp = T.opts.treeSpecies === 'mixed' ? MB.woods.scatter(x, y, Math.random) : T.opts.treeSpecies; // (what grows wild there: js/woods.js)
      return { x: U.r2(x), y: U.r2(y), species: sp, scale: Math.round((0.8 + Math.random() * 0.5) * 100) / 100 };
    },
    onDown(ev) {
      if (!V.editable('trees')) return MB.ui.toast('The Trees layer is hidden or locked.');
      const erase = T.opts.treeErase || ev.shift;
      D.begin(erase ? 'Erase trees' : 'Scatter trees');
      this.painting = { x: ev.x, y: ev.y, erase, moved: false };
      if (erase) this.stamp(ev.x, ev.y, true);
    },
    onMove(ev) {
      this.cur = [ev.x, ev.y];
      this.shift = ev.shift;
      const p = this.painting;
      if (!p) return;
      if (Math.hypot(ev.x - p.x, ev.y - p.y) < T.opts.brushRadius / 3) return;
      if (!p.moved && !p.erase) this.stamp(p.x, p.y, false);
      p.moved = true;
      p.x = ev.x;
      p.y = ev.y;
      this.stamp(ev.x, ev.y, p.erase);
    },
    onUp() {
      const p = this.painting;
      this.painting = null;
      if (!p) return;
      if (!p.moved && !p.erase) D.addItems(TREES, [this.make(p.x, p.y)]); // a plain click plants one tree
      D.commit();
    },
    onCancel() {
      if (this.painting) {
        this.painting = null;
        D.cancel();
      }
    },
    onKey(e) {
      if (e.key === '[' || e.key === ']') {
        T.opts.brushRadius = U.clamp(Math.round(T.opts.brushRadius * (e.key === ']' ? 1.25 : 0.8)), 2, 400);
        T.saveOpts();
        return true;
      }
      if (e.key === 'Escape') {
        this.onCancel();
        return true;
      }
    },
    deactivate() {
      this.onCancel();
    },
    subbar() {
      const ui = MB.ui;
      return [
        ui.group(ui.select(T.opts.treeSpecies, Tr.options(), (v) => ((T.opts.treeSpecies = v), T.saveOpts()))),
        ui.optSlider('Size', 'brushRadius', 2, 200, 1, (v) => v * 2 + ' m'),
        ui.optSlider('Density', 'treeDensity', 0.2, 4, 0.1, (v) => v.toFixed(1) + ' / 100 m²'),
        ui.group(ui.chip('Erase', T.opts.treeErase, 'Erase trees instead (or hold Shift)', () => ((T.opts.treeErase = !T.opts.treeErase), T.saveOpts()))),
      ];
    },
    draw(ctx) {
      if (!this.cur || !V.mouse.inside) return;
      const [sx, sy] = V.w2s(this.cur[0], this.cur[1]);
      ctx.beginPath();
      ctx.arc(sx, sy, T.opts.brushRadius * V.cam.zoom, 0, Math.PI * 2);
      ctx.strokeStyle = T.opts.treeErase || this.shift ? V.COLORS.danger : '#9fe08f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    },
  });

  // ================================ Footpaths ================================================

  // Pedestrian paths: a polyline with a type (dirt trail, paved walkway, promenade) and a width.
  // Paved ones are public ground: lots keep clear of them. All of them clear the tree fill.
  const PATHS = 'footpaths';
  const Pa = (MB.paths = { PATHS });
  Pa.TYPES = [
    { id: 'trail', name: 'Dirt trail', width: 1.5, surface: 'dirt', color: '#c9b48a', dashed: true, carves: false },
    { id: 'walkway', name: 'Paved walkway', width: 2.5, surface: 'concrete', color: '#b9bcc2', carves: true },
    { id: 'promenade', name: 'Promenade', width: 5, surface: 'cobblestone', color: '#a59f96', carves: true },
    // (rural Japan's port towns and onsen slopes: concrete steps up the hill, a handrail down the middle; view3d.js stairLane)
    { id: 'stair-lane', name: 'Stair lane (concrete steps)', width: 2.2, surface: 'concrete', color: '#a8aab0', carves: true, stairs: true },
  ];
  Pa.type = (f) => Pa.TYPES.find((t) => t.id === ((f && f.pathType) || 'trail')) || Pa.TYPES[0];
  Pa.width = (f) => (f && f.width) || Pa.type(f).width;
  // The ground a path takes up, `pad` meters wider on each side.
  Pa.corridor = (f, pad) => (f.points.length > 1 ? MB.poly.buffer(f.points, Pa.width(f) / 2 + (pad || 0)) : []);
  const boxOf = (f) => G.boxOf(f.points, 7);
  Pa.box = boxOf;
  // a path's corridor as a lot blocker, buffered once per outline and width (asked per candidate lot)
  const blockCache = new WeakMap();
  const blockOf = (f) => {
    const w = Pa.width(f), c = blockCache.get(f.points);
    if (c && c.w === w) return c.rings;
    const rings = Pa.corridor(f, 0.3);
    blockCache.set(f.points, { w, rings });
    return rings;
  };
  MB.zones.blockers.push((box) => {
    const out = [];
    for (const f of D.list(PATHS)) if (Pa.type(f).carves && G.boxOverlap(box, boxOf(f))) out.push(...blockOf(f));
    return out;
  });
  // Houses along a stair lane (RURAL_JAPAN_PACKS_PLAN.md, port towns and onsen slopes): a stair
  // lane with `houses: {use, density}` lays out lots down both sides of itself, each facing the
  // steps (lot.front on the lane's edge; lot.lane {path, use, density}: buildings.js fills it as a
  // zone of that use and density would, its pack the ground's, no driveway). They stand beyond the
  // streets' lots (each street's corridor and the depth its zones take), clear of every other
  // lot, path and blocker, 1.5 m back from each bend, and of each other at the bends; laid out
  // again (zones.js lets them give way) whenever the lane, a street, a zone or another lot moves.
  Pa.laneLots = function (f) {
    const Z = MB.zones, R = MB.roads, P = MB.poly;
    if (!f || !f.houses || !Pa.type(f).stairs || !f.points || f.points.length < 2) return [];
    const use = f.houses.use || 'residential', density = f.houses.density || 'low';
    const mp = f.points[Math.floor(f.points.length / 2)], biome = f.houses.biome || (MB.buildings ? MB.buildings.biomeAt(mp[0], mp[1]) : D.world.meta.baseBiome);
    const sp = Z.spec(use, density, biome), width = U.clamp(sp.width, 7, 13), depth = U.clamp(sp.depth, 9, 16), off = Pa.width(f) / 2 + 0.6;
    const deep = new Map();
    for (const z of D.list(Z.ZONES)) deep.set(z.segment, Math.max(deep.get(z.segment) || 0, z.depth || 0));
    const streets = D.list(R.SEGS).map((sg) => { const g = R.geo(sg), reach = R.dims(sg).total / 2 + 1 + (deep.has(sg.id) ? deep.get(sg.id) + 0.5 : 0); return { g, reach, bb: G.bbox(g.poly, reach) }; });
    const fresh = [], out = [];
    const block = (box) => {
      const res = [];
      for (const st of streets) if (G.boxOverlap(st.bb, box)) res.push(...P.buffer(st.g.poly, st.reach));
      for (const l of D.list('lots')) if (!(l.lane && l.lane.path === f.id) && G.boxOverlap(G.bbox(l.polygon), box)) res.push({ polygon: l.polygon });
      for (const q of fresh) if (G.boxOverlap(G.bbox(q), box)) res.push({ polygon: q });
      for (const fn of Z.blockers) res.push(...fn(box));
      return res;
    };
    for (let i = 0; i + 1 < f.points.length; i++) {
      const a = f.points[i], b = f.points[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const s0 = 1.5, s1 = L - 1.5, n = Math.floor((s1 - s0) / width);
      if (n < 1) continue;
      const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], w = (s1 - s0) / n;
      for (const side of [1, -1]) {
        const nn = [-t[1] * side, t[0] * side], at = (sv, o) => [a[0] + t[0] * sv + nn[0] * o, a[1] + t[1] * sv + nn[1] * o];
        for (let k = 0; k < n; k++) {
          const sa = s0 + k * w, sb = sa + w, front = [at(sa, off), at(sb, off)];
          const quad = [front[0], front[1], at(sb, off + depth), at(sa, off + depth)];
          const blk = block(G.bbox(quad, 1));
          const pieces = blk.length ? P.diff([{ polygon: quad }], blk, 4) : [{ polygon: quad }];
          const probe = at((sa + sb) / 2, off + 1.5), piece = pieces.find((q) => G.pointInPoly(q.polygon, probe[0], probe[1]));
          if (!piece || P.shapeArea(piece) < Math.max(50, w * depth * 0.55)) continue;
          const polygon = P.round(piece.polygon);
          let outline = 0;
          for (let q = 0; q < polygon.length; q++) { const p0 = polygon[q], p1 = polygon[(q + 1) % polygon.length]; outline += Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); }
          if ((4 * P.shapeArea(piece)) / (outline || 1) < ((2 * w * depth) / (w + depth)) * 0.6) continue;
          fresh.push(polygon);
          const lane = { path: f.id, use, density };
          if (f.houses.biome) lane.biome = f.houses.biome;
          out.push({ id: f.id + '-L' + i + (side > 0 ? 'a' : 'b') + k, polygon, front: P.round(front), frontageSegment: null, zone: null, lane });
        }
      }
    }
    return out;
  };
  // bring one lane's lots in line with what it lays out now (ids are stable: a lot that stays keeps its building)
  Pa.syncLaneLots = function (id) {
    const f = D.get(PATHS, id), want = Pa.laneLots(f), keep = new Set(), same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    for (const l of want) {
      keep.add(l.id);
      const cur = D.get('lots', l.id);
      if (!cur) D.add('lots', l);
      else if (!same(cur.polygon, l.polygon) || !same(cur.front, l.front) || !same(cur.lane, l.lane)) D.update('lots', l.id, { polygon: l.polygon, front: l.front, lane: l.lane });
    }
    for (const l of D.list('lots').slice()) if (l.lane && l.lane.path === id && !keep.has(l.id)) D.remove('lots', l.id);
  };
  D.on('precommit', (live) => {
    const Z = MB.zones, R = MB.roads, ids = new Set();
    let near = false;
    for (const op of live) {
      if (op.path === PATHS) ids.add(op.t === 'upd' ? op.id : op.obj.id);
      else if (op.path === Z.ZONES || op.path === R.SEGS || op.path === R.NODES || op.path === 'biomeRegions') near = true;
      else if (op.path === 'lots') { const l = op.t === 'upd' ? D.get('lots', op.id) : op.obj; if (l && !l.lane) near = true; }
    }
    if (near) for (const f of D.list(PATHS)) if (f.houses) ids.add(f.id);
    for (const id of ids) {
      const f = D.get(PATHS, id);
      if ((f && f.houses) || D.list('lots').some((l) => l.lane && l.lane.path === id)) Pa.syncLaneLots(id);
    }
  });
  MB.zones.dirtyBoxFns.push((op) => {
    if (op.path !== PATHS) return null;
    const f = op.t === 'upd' ? D.get(PATHS, op.id) : op.obj;
    const pts = [...((f && f.points) || []), ...((op.before && op.before.points) || [])];
    return pts.length ? G.bbox(pts, 8) : null;
  });
  // Where a new path crosses a street it gets a crosswalk (not on highways, alleys or dirt roads,
  // not inside a junction, and not where one is already painted).
  Pa.addCrossings = function (f) {
    const M = MB.markings, R = MB.roads;
    if (!M || !R) return 0;
    let made = 0;
    for (const seg of D.list(R.SEGS)) {
      const t = R.type(seg);
      if (t.divided || t.service || t.surface === 'dirt' || t.surface === 'coral-sand') continue;
      const g = R.geo(seg);
      if (g.len < 16 || !G.boxOverlap(G.boxOf(g.poly, 1), boxOf(f))) continue;
      for (let i = 0; i < f.points.length - 1; i++) {
        for (let j = 0; j < g.poly.length - 1; j++) {
          const hit = G.segInt(f.points[i], f.points[i + 1], g.poly[j], g.poly[j + 1]);
          if (!hit) continue;
          const s = g.cum[j] + hit.u * (g.cum[j + 1] - g.cum[j]);
          if (s < 7 || s > g.len - 7) continue;
          if (D.list(M.MARKS).some((m) => m.kind === 'crosswalk' && m.segment === seg.id && Math.abs(m.at * g.len - s) < 6)) continue;
          D.add(M.MARKS, { id: D.uid('m', M.MARKS), kind: 'crosswalk', segment: seg.id, at: Math.round((s / g.len) * 1000) / 1000 });
          made++;
        }
      }
    }
    return made;
  };
  T.defOpts({ pathType: 'walkway' });
  V.addLayer({
    id: 'footpaths', name: 'Footpaths', order: 50,
    draw(ctx) {
      const b = V.bounds(), z = V.cam.zoom;
      V.worldSpace(ctx);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Drawn at true width; never thinner than a couple of pixels so they stay visible zoomed out.
      const seen = D.list(PATHS).filter((f) => f.points.length > 1 && G.boxOverlap(boxOf(f), b));
      for (const pass of [0, 1]) {
        for (const f of seen) {
          const t = Pa.type(f), w = Math.max(Pa.width(f), 2.2 / z);
          ctx.beginPath();
          V.tracePoly(ctx, f.points);
          ctx.strokeStyle = pass ? t.color : '#1c1f1d';
          ctx.lineWidth = pass ? w : w + 1.5 / z;
          ctx.setLineDash(pass && t.dashed && z > 0.8 ? [3, 2] : []);
          if (pass && t.dashed) ctx.lineCap = 'butt';
          ctx.stroke();
          ctx.lineCap = 'round';
        }
      }
      ctx.setLineDash([]);
      V.screenSpace(ctx);
    },
  });
  MB.kinds.add(T.polylineKind({
    path: PATHS, layer: 'footpaths', order: 50,
    box: boxOf, width: (f) => Pa.width(f),
    inspect(objs) {
      const ui = MB.ui;
      const types = new Set(objs.map((f) => Pa.type(f).id)), one = types.size === 1 ? [...types][0] : '';
      const all = (label, patch) => D.transact(label, () => objs.forEach((f) => D.update(PATHS, f.id, patch)));
      return [
        ui.title(objs.length === 1 ? Pa.type(objs[0]).name : objs.length + ' paths'),
        ui.field('Type', ui.select(one, [...(one ? [] : [['', 'Mixed']]), ...Pa.TYPES.map((t) => [t.id, t.name])], (v) => v && all('Change path type', { pathType: v, width: null }))),
        ui.field('Width (m)', ui.num(Pa.width(objs[0]), { min: 0.8, max: 12, step: 0.1 }, (v) => v && all('Change path width', { width: U.clamp(Math.round(v * 10) / 10, 0.8, 12) }))),
        ui.readout('Length', U.fmtLen(objs.reduce((a, f) => a + G.polyLen(f.points), 0))),
        objs.every((f) => Pa.type(f).stairs) ? ui.check('Houses along it, facing the steps', objs.every((f) => f.houses), (on) => all(on ? 'Houses along the stair lane' : 'No houses along the stair lane', { houses: on ? { use: 'residential', density: 'low' } : undefined }), 'path-houses') : null,
        ui.actions([ui.deleteBtn()]),
        ui.note(objs.some((f) => Pa.type(f).carves) ? 'Paved paths are public ground: lots keep clear of them. Exported as pedestrian paths with type, width and surface.' : 'Trails cross lots without cutting them. Exported as pedestrian paths with type, width and surface.'),
      ];
    },
  }));
  T.register(T.makePolylineTool({
    id: 'footpath', name: 'Footpath', short: 'Path', key: 'p', group: 'build', layer: 'footpaths',
    icon: '<path d="M5 20c2-3 0-5 2-8s5-2 6-5 3-3 6-3" stroke-dasharray="3 3"/>',
    hint: 'Click to add points · click the last point again, double-click or Enter to finish · click the first point to close a loop · right-click removes the last point · Esc cancels · snaps to paths, sidewalks and road ends (hold Alt for none) · crossing a street adds a crosswalk',
    commit(pts) {
      let crossings = 0;
      D.transact('Draw path', () => {
        const f = { id: D.uid('f', PATHS), points: pts, pathType: Pa.type({ pathType: T.opts.pathType }).id };
        D.add(PATHS, f);
        crossings = Pa.addCrossings(f);
      });
      if (crossings) MB.ui.toast(crossings === 1 ? 'Added a crosswalk where the path crosses the street.' : 'Added ' + crossings + ' crosswalks where the path crosses streets.');
    },
    stroke: () => [Pa.type({ pathType: T.opts.pathType }).color + 'cc', Pa.type({ pathType: T.opts.pathType }).width],
    // snaps to corners of other paths and road ends, then along paths and street edges
    snapAt(ev, { r, near, out }) {
      // 1. corners of other paths, and where roads end or meet
      let best = null, bd = r;
      for (const f of D.list(PATHS)) {
        if (out(boxOf(f))) continue;
        for (const p of f.points) {
          const dd = near(p);
          if (dd < bd) {
            bd = dd;
            best = [p[0], p[1]];
          }
        }
      }
      const R = MB.roads, roadsOn = R && V.editable('roads');
      if (roadsOn) {
        const n = R.hitNode(ev.x, ev.y, bd);
        if (n) best = [U.r2(n.x), U.r2(n.y)];
      }
      if (best) return { p: best, kind: 'node' };
      // 2. along another path
      bd = r * 0.75;
      for (const f of D.list(PATHS)) {
        if (f.points.length < 2 || out(boxOf(f))) continue;
        const n = G.nearestOnPoly(f.points, ev.x, ev.y);
        if (n.d < bd) {
          bd = n.d;
          best = [U.r2(n.x), U.r2(n.y)];
        }
      }
      // 3. the outer edge of a street (the back of its sidewalk), so a path meets it cleanly
      if (roadsOn) {
        for (const seg of D.list(R.SEGS)) {
          const g = R.geo(seg), dm = R.dims(seg), edge = dm.total / 2;
          if (out(G.boxOf(g.poly, edge))) continue;
          const n = G.nearestOnPoly(g.poly, ev.x, ev.y);
          if (n.d < 0.01 || n.d > edge + r) continue;
          const i = Math.min(n.i, g.poly.length - 2), tx = g.poly[i + 1][0] - g.poly[i][0], ty = g.poly[i + 1][1] - g.poly[i][1];
          // only beside the road, not off its ends
          if (Math.abs((ev.x - n.x) * tx + (ev.y - n.y) * ty) > 0.02 * Math.hypot(tx, ty) * n.d + 0.05) continue;
          const dd = Math.abs(n.d - edge);
          if (dd < bd) {
            bd = dd;
            best = [U.r2(n.x + ((ev.x - n.x) / n.d) * edge), U.r2(n.y + ((ev.y - n.y) / n.d) * edge)];
          }
        }
      }
      return best ? { p: best, kind: 'seg' } : null;
    },
    subbar() {
      const ui = MB.ui;
      return [ui.group(Pa.TYPES.map((t) => ui.optChip([ui.swatch(t.color), t.name], 'pathType', t.id, t.name + ' · ' + t.width + ' m wide' + (t.carves ? ' · lots keep clear of it' : ''))))];
    },
  }));

  // ================================ Points of interest =======================================

  const POIS = 'pois';
  const Poi = (MB.pois = { POIS });
  Poi.TYPES = [
    { id: 'landmark', name: 'Landmark', color: '#ffc857' },
    { id: 'shop', name: 'Shop', color: '#5a9bf0' },
    { id: 'spawn', name: 'Spawn point', color: '#6fd08c' },
    { id: 'mission', name: 'Mission location', color: '#ff7a59' },
    { id: 'other', name: 'Other', color: '#c9ced6' },
  ];
  Poi.type = (id) => Poi.TYPES.find((t) => t.id === id) || Poi.TYPES[Poi.TYPES.length - 1];
  // Draw a map pin with an optional label; shared with rail stations.
  Poi.pin = function (ctx, sx, sy, color, label, big) {
    const r = big ? 8 : 6.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx - r * 1.6, sy - r * 1.7, sx - r, sy - r * 3.2, sx, sy - r * 3.2);
    ctx.bezierCurveTo(sx + r, sy - r * 3.2, sx + r * 1.6, sy - r * 1.7, sx, sy);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#14161a';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy - r * 2.1, r * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = '#14161a';
    ctx.fill();
    if (label) {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(16,18,20,0.9)';
      ctx.strokeText(label, sx, sy + 15);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, sx, sy + 15);
    }
  };
  V.addLayer({
    id: 'pois', name: 'Points of interest', order: 90,
    draw(ctx) {
      const b = V.bounds(), z = V.cam.zoom, pad = 40 / z;
      for (const p of D.list(POIS)) {
        if (p.x < b[0] - pad || p.x > b[2] + pad || p.y < b[1] - pad || p.y > b[3] + pad) continue;
        const [sx, sy] = V.w2s(p.x, p.y);
        Poi.pin(ctx, sx, sy, Poi.type(p.type).color, z > 0.25 ? p.name : null);
      }
    },
  });
  MB.kinds.add({
    path: POIS, layer: 'pois', order: 90,
    pick(ev) {
      for (const p of D.list(POIS)) {
        const [sx, sy] = V.w2s(p.x, p.y);
        if (Math.abs(ev.sx - sx) <= 10 && ev.sy <= sy + 4 && ev.sy >= sy - 24) return p;
      }
      return null;
    },
    highlight(ctx, p, color) {
      const [sx, sy] = V.w2s(p.x, p.y);
      ctx.beginPath();
      ctx.arc(sx, sy - 12, 17, 0, Math.PI * 2);
      ctx.strokeStyle = color === T.COLOR.sel ? V.COLORS.accent : color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    },
    inBox: (b) => D.list(POIS).filter((p) => p.x >= b[0] && p.x <= b[2] && p.y >= b[1] && p.y <= b[3]),
    mover(items) {
      const orig = items.map((it) => ({ id: it.id, x: it.obj.x, y: it.obj.y }));
      return { apply: (dx, dy) => orig.forEach((o) => D.update(POIS, o.id, { x: U.r2(o.x + dx), y: U.r2(o.y + dy) })) };
    },
    remove: (p) => D.remove(POIS, p.id),
    inspect(objs) {
      const ui = MB.ui;
      if (objs.length > 1) return [ui.title(objs.length + ' points of interest'), ui.actions([ui.deleteBtn()])];
      const p = objs[0];
      const upd = (patch) => D.transact('Edit point of interest', () => D.update(POIS, p.id, patch));
      return [
        ui.title('Point of interest'),
        ui.field('Name', ui.text(p.name, (v) => upd({ name: v || p.name }), { id: 'poi-name' })),
        ui.field('Type', ui.select(p.type, Poi.TYPES.map((t) => [t.id, t.name]), (v) => upd({ type: v }))),
        ui.field('Tags', ui.text((p.tags || []).join(', '), (v) => upd({ tags: v.split(',').map((s) => s.trim()).filter(Boolean) }), { placeholder: 'comma, separated' })),
        ui.readout('Position', `${p.x.toFixed(1)}, ${p.y.toFixed(1)} m`),
        ui.actions([ui.deleteBtn()]),
        ui.note('Exported with the map as gameplay data: name, type, position and tags.'),
      ];
    },
  });
  T.defOpts({ poiType: 'landmark' });
  T.register({
    id: 'poi', name: 'Point of interest', short: 'POI', key: 'o', cursor: 'crosshair', group: 'build',
    icon: '<path d="M12 21s-6-6.5-6-11a6 6 0 0112 0c0 4.500-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
    hint: 'Click to drop a marker, then name it in the inspector',
    onDown(ev) {
      if (!V.editable('pois')) return MB.ui.toast('The Points of interest layer is hidden or locked.');
      const poi = { id: D.uid('p', POIS), name: Poi.type(T.opts.poiType).name + ' ' + (D.list(POIS).length + 1), type: T.opts.poiType, x: U.r2(ev.x), y: U.r2(ev.y), tags: [] };
      D.transact('Add point of interest', () => D.add(POIS, poi));
      MB.sel.only(MB.sel.key(POIS, poi.id));
      setTimeout(() => {
        const inp = document.getElementById('poi-name');
        if (inp) {
          inp.focus();
          inp.select();
        }
      }, 80);
    },
    subbar: () => [MB.ui.group(Poi.TYPES.map((t) => MB.ui.chip([MB.ui.swatch(t.color), t.name], T.opts.poiType === t.id, t.name, () => ((T.opts.poiType = t.id), T.saveOpts()))))],
    draw(ctx) {
      for (const it of MB.sel.items()) MB.kinds.byPath[it.path].highlight(ctx, it.obj, T.COLOR.sel);
    },
  });
})();
