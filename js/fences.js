// Fences, walls and hedges: lines drawn like a path, each with a design. They are decoration:
// lots, roads and trees take no notice of them. Stored in world.fences as
// {id, points: [[x, y], ...], style, height?}.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, V = MB.view, T = MB.tools;
  const FENCES = 'fences';
  const Fe = (MB.fences = { FENCES });

  // kind: how it is built in 3D. width: thickness on the ground, metres. post: spacing of posts.
  Fe.TYPES = [
    { id: 'picket', group: 'Fences', name: 'Picket fence', kind: 'picket', height: 1.0, width: 0.1, post: 2.4, color: '#f1efe8', map: '#e9e6dc' },
    { id: 'privacy', group: 'Fences', name: 'Board fence', kind: 'board', height: 1.8, width: 0.12, post: 2.4, color: '#9a7a55', map: '#8f7350' },
    { id: 'vinyl-privacy', group: 'Fences', name: 'White vinyl fence', kind: 'board', height: 1.8, width: 0.12, post: 2.4, color: '#eceae3', map: '#e2e0d8' },
    { id: 'split-rail', group: 'Fences', name: 'Split rail', kind: 'rail', height: 1.1, width: 0.14, post: 3, rails: 2, color: '#8a7a66', map: '#8a7a66' },
    // a pasture's fence: four strands of wire on round wood posts
    { id: 'farm-wire', group: 'Fences', name: 'Farm wire', kind: 'rail', height: 1.25, width: 0.1, post: 3.4, rails: 4, wire: true, color: '#8f959a', map: '#8f959a' },
    // the West's buck-and-rail: X-legged bucks with rails along them, standing on the ground (no post holes)
    { id: 'buck-and-rail', group: 'Fences', name: 'Buck and rail', kind: 'buck', height: 1.15, width: 1.3, post: 3.2, color: '#8b7d6b', map: '#8b7d6b' },
    { id: 'ranch', group: 'Fences', name: 'Ranch rail (white)', kind: 'rail', height: 1.3, width: 0.12, post: 2.6, rails: 3, color: '#eeeeea', map: '#e4e4de' },
    { id: 'chain-link', group: 'Fences', name: 'Chain link', kind: 'mesh', height: 1.5, width: 0.06, post: 3, color: '#9aa0a6', map: '#9aa0a6' },
    // a base fence (Okinawa): chain link 2.7 m high, an arm at each post leaning out at 45 degrees
    // carrying three strands of barbed wire (outrigger)
    { id: 'base-fence', group: 'Fences', name: 'Base fence with barbed wire (Okinawa)', kind: 'mesh', height: 2.7, width: 0.06, post: 3, color: '#8f969c', map: '#8f969c', outrigger: true },
    { id: 'wrought-iron', group: 'Fences', name: 'Wrought iron', kind: 'bars', height: 1.4, width: 0.06, post: 2.4, color: '#1d1f22', map: '#2a2c30' },
    // an aluminium fence on a house front (Japan): flat slats close together between a broad flat
    // top rail and a bottom rail, square posts, silver; waist high, no points
    { id: 'aluminium-fence', group: 'Fences', name: 'Aluminum fence (Japan)', kind: 'alu', height: 1.15, width: 0.05, post: 2, color: '#b9bdc0', map: '#a9adb0' },
    // the same in dark bronze
    { id: 'aluminium-fence-bronze', group: 'Fences', name: 'Aluminum fence, bronze (Japan)', kind: 'alu', height: 1.15, width: 0.05, post: 2, color: '#5b5048', map: '#5b5048' },
    // a split-bamboo garden fence (Japan, kenninji-gaki): a close wall of upright bamboo strips held
    // by three horizontal battens, on dark posts
    { id: 'bamboo-fence', group: 'Fences', name: 'Bamboo fence (Japan)', kind: 'bamboo', height: 1.8, width: 0.08, post: 1.8, color: '#bba560', map: '#a8955a' },
    { id: 'stone-wall', group: 'Walls', name: 'Dry stone wall', kind: 'wall', height: 0.9, width: 0.55, color: '#8d8a83', map: '#8d8a83', rough: 0.14 },
    // the Southwest's back-yard wall: grey or tan concrete block with a cap, six feet tall
    { id: 'block-wall', group: 'Walls', name: 'Concrete block wall', kind: 'wall', height: 1.85, width: 0.2, color: '#c2b29a', map: '#c2b29a', cap: '#a8977e' },
    // a New Orleans cemetery's wall vaults ("ovens"): tiers of burial niches in a thick plastered
    // wall round the block (parks.js cemetery layout; view3d draws the tablets on its inner face)
    { id: 'oven-wall', group: 'Walls', name: 'Wall vaults (cemetery ovens)', kind: 'wall', height: 3.0, width: 2.6, color: '#e2ddd2', map: '#cfc9bb', cap: '#b9b2a4' },
    // a floodwall (New Orleans): a concrete I-wall on a levee or standing alone, a thick cap
    { id: 'floodwall', group: 'Walls', shelf: 'Barriers', name: 'Floodwall (concrete)', kind: 'wall', height: 2.6, width: 0.45, color: '#b7b3aa', map: '#9b978e', cap: '#a19d94' },
    // Tokyo's front-garden wall: grey concrete block, chest high, a cap course
    { id: 'block-wall-low', group: 'Walls', name: 'Low block wall (Japan)', kind: 'wall', height: 1.2, width: 0.15, color: '#b9b8b2', map: '#b9b8b2', cap: '#9a9993' },
    // a temple's wall (Japan, tsuiji-bei): white plaster over a stone footing, chest-and-head high,
    // under a little roof of grey tiles on both sides (capRoof)
    // rural Japan: the low dry-laid stone face (ishigaki) a farmhouse lot stands on above the lane
    { id: 'stone-terrace', group: 'Walls', name: 'Stone terrace wall (rural Japan)', kind: 'wall', height: 0.8, width: 0.6, color: '#8a8678', map: '#8a8678', rough: 0.18 },
    // an Edo samurai quarter's black board fence (kuroita-bei): boards stained black, a little tiled cap
    { id: 'kuroita-bei', group: 'Walls', name: 'Black board fence, tile-capped (Japan)', kind: 'wall', height: 1.9, width: 0.14, color: '#26282a', map: '#26282a', cap: '#3a3d42', capRoof: true },
    { id: 'temple-wall', group: 'Walls', name: 'Temple wall, tile-capped (Japan)', kind: 'wall', height: 2.0, width: 0.4, color: '#ece6d8', map: '#d8d0c0', cap: '#4f5358', capRoof: true },
    // Okinawa's garden wall: painted concrete block, a band of open breeze blocks (hana-block) along
    // its top half (hana: the share of the height that is open screen), a cap over it
    { id: 'hana-block-wall', group: 'Walls', name: 'Breeze-block wall (Okinawa)', kind: 'wall', height: 1.4, width: 0.15, color: '#e6e2d8', map: '#dcd8cc', cap: '#cfcbc0', hana: 0.42 },
    // a coral-stone wall (Okinawa, ishigaki of nozura-zumi): pale grey-white rounded limestone,
    // about 1.5 m, thick, its top uneven
    { id: 'coral-wall', group: 'Walls', name: 'Coral-stone wall (Okinawa)', kind: 'wall', height: 1.5, width: 0.55, color: '#d4cdb8', map: '#c8c0aa', rough: 0.12 },
    // a hinpun: the free-standing screen wall just inside an Okinawan gateway (garden.js draws it)
    { id: 'hinpun', group: 'Walls', name: 'Hinpun screen wall (Okinawa)', kind: 'wall', height: 1.7, width: 0.35, color: '#d8d2c0', map: '#c8c0aa', cap: '#c2bba6' },
    { id: 'brick-wall', group: 'Walls', name: 'Brick wall', kind: 'wall', height: 1.8, width: 0.26, color: '#8a4b3c', map: '#8a4b3c', cap: '#c9c4b8' },
    // a concrete highway barrier (the safety-shaped kind): hip high, in 3 m sections; highways get
    // them along both edges by themselves (view3d), and drawn by hand it snaps to a road's edges
    { id: 'concrete-barrier', group: 'Barriers', name: 'Concrete barrier', kind: 'barrier', height: 0.95, width: 0.6, post: 3, color: '#bcb8ae', map: '#bcb8ae' },
    { id: 'hedge-low', group: 'Hedges', name: 'Low clipped hedge', kind: 'hedge', height: 0.8, width: 0.7, color: '#3f7a3a', map: '#3f7a3a' },
    // a Japanese house's hedge (ikegaki): dark holly or podocarpus clipped tall, narrow and even
    { id: 'hedge-ikegaki', group: 'Hedges', name: 'Holly hedge (Japan)', kind: 'hedge', height: 1.6, width: 0.6, color: '#2f4d2e', map: '#2f4d2e' },
    // Okinawa's hibiscus hedge: glossy green flecked with red flowers
    { id: 'hedge-hibiscus', group: 'Hedges', name: 'Hibiscus hedge (Okinawa)', kind: 'hedge', height: 1.3, width: 0.8, color: '#3a6f36', map: '#3a6f36', bloom: '#c8323c', rough: 0.12 },
    { id: 'hedge-tall', group: 'Hedges', name: 'Tall privet hedge', kind: 'hedge', height: 2.1, width: 1.0, color: '#2f6a35', map: '#2f6a35' },
    { id: 'hedge-wild', group: 'Hedges', name: 'Wild hedgerow', kind: 'hedge', height: 1.7, width: 1.5, color: '#4c7a3a', map: '#4c7a3a', rough: 0.45 },
    { id: 'hedge-flower', group: 'Hedges', name: 'Flowering hedge', kind: 'hedge', height: 1.3, width: 1.0, color: '#4a8440', map: '#4a8440', bloom: '#e9a9c4', rough: 0.15 },
  ];
  Fe.type = (f) => Fe.TYPES.find((t) => t.id === ((f && f.style) || 'picket')) || Fe.TYPES[0];
  Fe.height = (f) => (f && f.height) || Fe.type(f).height;
  const boxOf = (f) => G.boxOf(f.points, 3);
  Fe.box = boxOf;
  // A floodwall's floodgates (NEW_ORLEANS_PACKS_PLAN.md "Levee and floodwall"): where a road or a
  // rail line crosses the wall, the wall stops for it, the road's width and a metre either side
  // (more where it crosses at a slant), and a steel gate panel stands rolled to one side on rails
  // (view3d draws the panel). Returns {runs: [[points]], gates: [{p, t, w, kind}]}: the wall in runs
  // between the openings, and each opening's middle, the wall's direction there, its width and
  // whether a road or the rail crosses; gates [] and the one run where nothing crosses.
  Fe.floodgates = function (f) {
    const pts = f.points || [], out = { runs: [pts], gates: [] };
    if (Fe.type(f).id !== 'floodwall' || pts.length < 2) return out;
    const R = MB.roads, Rail = MB.rail, lines = [];
    if (R) for (const s of D.list('roads.segments')) { const g = R.geo(s); if (g && g.poly) lines.push({ poly: g.poly, w: R.dims(s).roadway, kind: 'road' }); }
    if (Rail && Rail.geo) for (const s of D.list('rail.segments')) { const g = Rail.geo(s); if (g && g.poly) lines.push({ poly: g.poly, w: 5, kind: 'rail' }); }
    // every crossing: how far along the wall, its width along the wall, and what crosses
    const cuts = [];
    let s0 = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 0.05) continue;
      const tx = (q[0] - p[0]) / L, ty = (q[1] - p[1]) / L;
      for (const ln of lines) {
        for (let j = 0; j < ln.poly.length - 1; j++) {
          const a = ln.poly[j], b = ln.poly[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], den = tx * dy - ty * dx;
          if (Math.abs(den) < 1e-6) continue; // (running along it)
          const ax = a[0] - p[0], ay = a[1] - p[1], u = (ax * dy - ay * dx) / den, v = (ax * ty - ay * tx) / den;
          if (u < 0 || u > L || v < 0 || v > 1) continue;
          const sin = Math.abs(den) / (Math.hypot(dx, dy) || 1), w = Math.min((ln.w + 2) / Math.max(sin, 0.35), ln.w * 3 + 6);
          cuts.push({ s: s0 + u, w, kind: ln.kind, p: [p[0] + tx * u, p[1] + ty * u], t: [tx, ty] });
        }
      }
      s0 += L;
    }
    if (!cuts.length) return out;
    cuts.sort((a, b) => a.s - b.s);
    // overlapping openings become one
    const ivs = [];
    for (const c of cuts) {
      const a = c.s - c.w / 2, b = c.s + c.w / 2, last = ivs[ivs.length - 1];
      if (last && a <= last.b + 0.5) { last.b = Math.max(last.b, b); last.kinds.add(c.kind); } else ivs.push({ a, b, kinds: new Set([c.kind]), t: c.t });
    }
    // the point `s` metres along the wall, and its direction there
    const along = (s) => {
      let acc = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (s <= acc + L || i === pts.length - 2) { const k = L ? U.clamp((s - acc) / L, 0, 1) : 0; return { x: [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], i }; }
        acc += L;
      }
      return { x: pts[pts.length - 1].slice(), i: pts.length - 2 };
    };
    // the runs between: from each opening's end to the next one's start, with the corners between
    const total = s0, runs = [];
    let from = 0;
    const cum = [0];
    for (let i = 0; i < pts.length - 1; i++) cum.push(cum[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
    const runOf = (a, b) => {
      if (b - a < 0.6) return;
      const A = along(a), Bq = along(b), r = [A.x];
      for (let i = A.i + 1; i <= Bq.i; i++) if (cum[i] > a + 0.05 && cum[i] < b - 0.05) r.push(pts[i].slice());
      r.push(Bq.x);
      runs.push(r.map((q) => q.map((v) => U.r2(v))));
    };
    for (const iv of ivs) { runOf(from, Math.max(from, iv.a)); from = Math.max(from, iv.b); }
    runOf(from, total);
    out.runs = runs;
    out.gates = ivs.map((iv) => ({ p: along((iv.a + iv.b) / 2).x.map((v) => U.r2(v)), t: iv.t.map((v) => U.r2(v)), w: U.r2(Math.min(iv.b, total) - Math.max(iv.a, 0)), kind: iv.kinds.has('road') ? 'road' : 'rail', a: U.r2(Math.max(iv.a, 0)), b: U.r2(Math.min(iv.b, total)) }));
    return out;
  };
  const closed = (f) => f.points.length > 3 && f.points[0][0] === f.points[f.points.length - 1][0] && f.points[0][1] === f.points[f.points.length - 1][1];

  // How one is drawn on the map: solid things at their true width, open fences as a thin line
  // with a dot at each post.
  function paint(ctx, f, z) {
    const t = Fe.type(f), solid = t.kind === 'wall' || t.kind === 'hedge' || t.kind === 'barrier';
    ctx.beginPath();
    V.tracePoly(ctx, f.points);
    if (solid) {
      const w = Math.max(t.width, 2.4 / z);
      ctx.lineCap = 'butt';
      ctx.lineJoin = t.kind === 'hedge' ? 'round' : 'miter';
      ctx.strokeStyle = t.kind === 'hedge' ? '#1f3a1e' : '#3a3936';
      ctx.lineWidth = w + 1.4 / z;
      ctx.stroke();
      ctx.strokeStyle = t.map;
      ctx.lineWidth = w;
      ctx.stroke();
    } else {
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';
      ctx.strokeStyle = '#23252a';
      ctx.lineWidth = 3.4 / z;
      ctx.stroke();
      ctx.strokeStyle = t.map;
      ctx.lineWidth = 1.8 / z;
      ctx.stroke();
      if (z >= 2.5) {
        ctx.fillStyle = t.map;
        const r = Math.max(0.13, 2.2 / z);
        for (const p of Fe.posts(f)) {
          ctx.beginPath();
          ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 0.8 / z;
          ctx.strokeStyle = '#23252a';
          ctx.stroke();
        }
      }
    }
  }
  // Where the posts stand: every corner, and evenly between corners.
  Fe.posts = function (f) {
    const t = Fe.type(f), step = t.post || 2.4, out = [];
    for (let i = 0; i < f.points.length - 1; i++) {
      const a = f.points[i], b = f.points[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    if (f.points.length && !closed(f)) out.push(f.points[f.points.length - 1].slice());
    return out;
  };

  V.addLayer({
    id: 'fences', name: 'Fences & hedges', order: 57,
    draw(ctx) {
      const b = V.bounds(), z = V.cam.zoom;
      if (z < 0.5) return;
      V.worldSpace(ctx);
      for (const f of D.list(FENCES)) if (f.points.length > 1 && G.boxOverlap(boxOf(f), b)) paint(ctx, f, z);
      // the fences round works yards (furniture.js), worked out rather than stored
      if (MB.furniture && MB.furniture.yardFences) for (const f of MB.furniture.yardFences()) if (G.boxOverlap(boxOf(f), b)) paint(ctx, f, z);
      if (MB.parks) for (const f of MB.parks.fences()) if (G.boxOverlap(boxOf(f), b)) paint(ctx, f, z); // (a park's, parks.js)
      if (MB.rail && MB.rail.lineFences) for (const f of MB.rail.lineFences()) if (G.boxOverlap(boxOf(f), b)) paint(ctx, f, z); // (along a fenced line, rail.js)
      V.screenSpace(ctx);
    },
  });
  MB.kinds.add(T.polylineKind({
    path: FENCES, layer: 'fences', order: 57,
    box: boxOf, width: (f) => Fe.type(f).width, closed,
    inspect(objs) {
      const ui = MB.ui;
      const styles = new Set(objs.map((f) => Fe.type(f).id)), one = styles.size === 1 ? [...styles][0] : '';
      const all = (label, patch) => D.transact(label, () => objs.forEach((f) => D.update(FENCES, f.id, patch)));
      return [
        ui.title(objs.length === 1 ? Fe.type(objs[0]).name : objs.length + ' fences and hedges'),
        ui.field('Design', ui.select(one, [...(one ? [] : [['', 'Mixed']]), ...Fe.designOptions(one)], (v) => v && all('Change design', { style: v, height: null }))),
        ui.field('Height (m)', ui.num(Fe.height(objs[0]), { min: 0.3, max: 4, step: 0.1 }, (v) => v && all('Change height', { height: U.clamp(Math.round(v * 10) / 10, 0.3, 4) }))),
        ui.readout('Length', U.fmtLen(objs.reduce((a, f) => a + G.polyLen(f.points), 0))),
        ui.actions([ui.deleteBtn()]),
        ui.note('Drag a corner to move it; double-click a corner to remove it. Fences and hedges are decoration: lots, roads and trees take no notice of them. Exported with design, height and ground heights.'),
      ];
    },
  }));

  T.defOpts({ fenceStyle: 'picket' });
  T.register(T.makePolylineTool({
    id: 'fence', name: 'Fences & hedges', short: 'Fence', key: 'h', group: 'build', layer: 'fences',
    icon: '<path d="M4 20V8l2-2 2 2v12M10 20V8l2-2 2 2v12M16 20V8l2-2 2 2v12M3 11h18M3 16h18"/>',
    hint: 'Click to add corners · click the last corner again, double-click or Enter to finish · click the first corner to close a loop · right-click removes the last corner · Esc cancels · snaps to lot corners and edges, buildings and other fences (hold Alt for none)',
    commit: (pts) => D.transact('Draw fence', () => D.add(FENCES, { id: D.uid('fe', FENCES), points: pts, style: Fe.type({ style: T.opts.fenceStyle }).id })),
    reset() {
      this.lastEdge = null;
    },
    stroke() {
      const t = Fe.type({ style: T.opts.fenceStyle });
      return [t.map + 'dd', t.width];
    },
    // Fences mostly follow property, so lot corners and edges come first, then building corners,
    // then other fences.
    snapAt(ev, { r, near, out }) {
      const rings = [];
      for (const l of D.list('lots')) if (l.polygon && !out(G.boxOf(l.polygon))) rings.push([...l.polygon, l.polygon[0]]);
      for (const b of D.list('buildings')) {
        const fp = b.resolved && b.resolved.footprint;
        if (fp && fp.length > 2 && !out(G.boxOf(fp))) rings.push([...fp, fp[0]]);
      }
      for (const f of D.list(FENCES)) if (f.points.length > 1 && !out(boxOf(f))) rings.push(f.points);
      // a barrier follows a road: its kerb line and its outer edge (barrier width inside them)
      if (Fe.type({ style: T.opts.fenceStyle }).kind === 'barrier') {
        const R = MB.roads, half = Fe.type({ style: T.opts.fenceStyle }).width / 2 + 0.05;
        let eb = null, ed = r;
        for (const seg of D.list(R.SEGS)) {
          const g = R.geo(seg), dm = R.dims(seg);
          if (out(G.boxOf(g.poly, dm.total / 2 + 1))) continue;
          const offs = [dm.roadway / 2 - half, dm.total / 2 - half].filter((o, i, a) => o > 0.5 && (i === 0 || o - a[0] > 0.6));
          for (const o of offs) for (const sg of [1, -1]) {
            const line = G.offsetPoly(g.poly, sg * o), n = G.nearestOnPoly(line, ev.x, ev.y);
            if (n.d < ed) {
              const cum = G.cum(line);
              ed = n.d;
              eb = { p: [U.r2(n.x), U.r2(n.y)], kind: 'edge', line, cum, key: seg.id + ':' + sg * o, s: cum[n.i] + (cum[n.i + 1] - cum[n.i]) * n.f };
            }
          }
        }
        if (eb) return eb;
      }
      let best = null, bd = r;
      for (const ring of rings) {
        for (const p of ring) {
          const dd = near(p);
          if (dd < bd) {
            bd = dd;
            best = [p[0], p[1]];
          }
        }
      }
      if (best) return { p: best, kind: 'node' };
      bd = r * 0.75;
      for (const ring of rings) {
        const n = G.nearestOnPoly(ring, ev.x, ev.y);
        if (n.d < bd) {
          bd = n.d;
          best = [U.r2(n.x), U.r2(n.y)];
        }
      }
      return best ? { p: best, kind: 'seg' } : null;
    },
    // from one point on a road's edge to another on the same edge: follow the edge round its curve
    onPoint(s) {
      const last = this.lastEdge;
      if (s.kind === 'edge' && last && last.key === s.key && this.pts.length) {
        const run = G.subPoly(s.line, s.cum, Math.min(last.s, s.s), Math.max(last.s, s.s));
        if (run && run.length > 2) {
          const mid = run.slice(1, -1).map((q) => [U.r2(q[0]), U.r2(q[1])]);
          this.pts.push(...(s.s < last.s ? mid.reverse() : mid));
        }
      }
      this.lastEdge = s.kind === 'edge' ? s : null;
    },
    // (its button's menu and its bar: js/fence-menu.js)
  }));
})();
