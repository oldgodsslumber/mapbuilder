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
    { id: 'split-rail', group: 'Fences', name: 'Split rail', kind: 'rail', height: 1.1, width: 0.14, post: 3, rails: 2, color: '#8a7a66', map: '#8a7a66' },
    { id: 'ranch', group: 'Fences', name: 'Ranch rail (white)', kind: 'rail', height: 1.3, width: 0.12, post: 2.6, rails: 3, color: '#eeeeea', map: '#e4e4de' },
    { id: 'chain-link', group: 'Fences', name: 'Chain link', kind: 'mesh', height: 1.5, width: 0.06, post: 3, color: '#9aa0a6', map: '#9aa0a6' },
    { id: 'wrought-iron', group: 'Fences', name: 'Wrought iron', kind: 'bars', height: 1.4, width: 0.06, post: 2.4, color: '#1d1f22', map: '#2a2c30' },
    { id: 'stone-wall', group: 'Walls', name: 'Dry stone wall', kind: 'wall', height: 0.9, width: 0.55, color: '#8d8a83', map: '#8d8a83', rough: 0.14 },
    { id: 'brick-wall', group: 'Walls', name: 'Brick wall', kind: 'wall', height: 1.8, width: 0.26, color: '#8a4b3c', map: '#8a4b3c', cap: '#c9c4b8' },
    // a concrete highway barrier (the safety-shaped kind): hip high, in 3 m sections; highways get
    // them along both edges by themselves (view3d), and drawn by hand it snaps to a road's edges
    { id: 'concrete-barrier', group: 'Barriers', name: 'Concrete barrier', kind: 'barrier', height: 0.95, width: 0.6, post: 3, color: '#bcb8ae', map: '#bcb8ae' },
    { id: 'hedge-low', group: 'Hedges', name: 'Low clipped hedge', kind: 'hedge', height: 0.8, width: 0.7, color: '#3f7a3a', map: '#3f7a3a' },
    { id: 'hedge-tall', group: 'Hedges', name: 'Tall privet hedge', kind: 'hedge', height: 2.1, width: 1.0, color: '#2f6a35', map: '#2f6a35' },
    { id: 'hedge-wild', group: 'Hedges', name: 'Wild hedgerow', kind: 'hedge', height: 1.7, width: 1.5, color: '#4c7a3a', map: '#4c7a3a', rough: 0.45 },
    { id: 'hedge-flower', group: 'Hedges', name: 'Flowering hedge', kind: 'hedge', height: 1.3, width: 1.0, color: '#4a8440', map: '#4a8440', bloom: '#e9a9c4', rough: 0.15 },
  ];
  Fe.type = (f) => Fe.TYPES.find((t) => t.id === ((f && f.style) || 'picket')) || Fe.TYPES[0];
  Fe.height = (f) => (f && f.height) || Fe.type(f).height;
  const boxes = new WeakMap();
  const boxOf = (f) => {
    let b = boxes.get(f.points);
    if (!b) boxes.set(f.points, (b = G.bbox(f.points, 3)));
    return b;
  };
  Fe.box = boxOf;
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
      V.screenSpace(ctx);
    },
  });
  MB.kinds.add({
    path: FENCES, layer: 'fences', order: 57,
    pick(ev) {
      const tol = 6 / V.cam.zoom;
      for (const f of D.list(FENCES)) {
        const b = boxOf(f);
        if (ev.x < b[0] - tol || ev.x > b[2] + tol || ev.y < b[1] - tol || ev.y > b[3] + tol) continue;
        if (f.points.length > 1 && G.nearestOnPoly(f.points, ev.x, ev.y).d <= tol + Fe.type(f).width / 2) return f;
      }
      return null;
    },
    highlight: (ctx, f, color) => T.strokePoly(ctx, f.points, color, Fe.type(f).width, 6),
    inBox: (b) => D.list(FENCES).filter((f) => f.points.every((p) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3])),
    mover(items) {
      const orig = items.map((it) => ({ id: it.id, points: U.clone(it.obj.points) }));
      return { apply: (dx, dy) => orig.forEach((o) => D.update(FENCES, o.id, { points: o.points.map((p) => [U.r2(p[0] + dx), U.r2(p[1] + dy)]) })) };
    },
    handles(f) {
      const loop = closed(f), n = f.points.length;
      return f.points.slice(0, loop ? n - 1 : n).map((p, i) => ({
        x: p[0], y: p[1],
        set(x, y) {
          const points = U.clone(f.points);
          points[i] = [U.r2(x), U.r2(y)];
          if (loop && i === 0) points[n - 1] = points[0].slice(); // a loop stays closed
          D.update(FENCES, f.id, { points });
        },
        dbl() {
          if (n - (loop ? 1 : 0) <= 2) return;
          D.transact('Remove point', () => {
            let points = f.points.filter((_, j) => j !== i);
            if (loop && i === 0) points = [...points.slice(0, -1), points[0].slice()];
            D.update(FENCES, f.id, { points });
          });
        },
      }));
    },
    remove: (f) => D.remove(FENCES, f.id),
    inspect(objs) {
      const ui = MB.ui;
      const styles = new Set(objs.map((f) => Fe.type(f).id)), one = styles.size === 1 ? [...styles][0] : '';
      const all = (label, patch) => D.transact(label, () => objs.forEach((f) => D.update(FENCES, f.id, patch)));
      return [
        ui.title(objs.length === 1 ? Fe.type(objs[0]).name : objs.length + ' fences and hedges'),
        ui.field('Design', ui.select(one, [...(one ? [] : [['', 'Mixed']]), ...Fe.TYPES.map((t) => [t.id, t.group + ' · ' + t.name])], (v) => v && all('Change design', { style: v, height: null }))),
        ui.field('Height (m)', ui.num(Fe.height(objs[0]), { min: 0.3, max: 4, step: 0.1 }, (v) => v && all('Change height', { height: U.clamp(Math.round(v * 10) / 10, 0.3, 4) }))),
        ui.readout('Length', U.fmtLen(objs.reduce((a, f) => a + G.polyLen(f.points), 0))),
        ui.actions([ui.deleteBtn()]),
        ui.note('Drag a corner to move it; double-click a corner to remove it. Fences and hedges are decoration: lots, roads and trees take no notice of them. Exported with design, height and ground heights.'),
      ];
    },
  });

  T.defOpts({ fenceStyle: 'picket' });
  T.register({
    id: 'fence', name: 'Fences & hedges', short: 'Fence', key: 'h', cursor: 'crosshair', group: 'build',
    icon: '<path d="M4 20V8l2-2 2 2v12M10 20V8l2-2 2 2v12M16 20V8l2-2 2 2v12M3 11h18M3 16h18"/>',
    hint: 'Click to add corners · click the last corner again, double-click or Enter to finish · click the first corner to close a loop · right-click removes the last corner · Esc cancels · snaps to lot corners and edges, buildings and other fences (hold Alt for none)',
    pts: [], cur: null,
    finish() {
      const pts = this.pts.filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.05);
      this.pts = [];
      this.lastEdge = null;
      this.cur = null;
      if (pts.length < 2) return;
      D.transact('Draw fence', () => D.add(FENCES, { id: D.uid('fe', FENCES), points: pts, style: Fe.type({ style: T.opts.fenceStyle }).id }));
    },
    // Where a click would land: {p, kind} as for footpaths. Fences mostly follow property, so
    // lot corners and edges come first, then building corners, then other fences.
    place(ev) {
      const free = { p: [U.r2(ev.x), U.r2(ev.y)], kind: 'free' };
      const z = V.cam.zoom, r = 11 / z, near = (p) => Math.hypot(p[0] - ev.x, p[1] - ev.y);
      const mine = this.pts;
      if (mine.length >= 2 && near(mine[mine.length - 1]) < 7 / z) return { p: mine[mine.length - 1].slice(), kind: 'end' };
      if (mine.length >= 3 && near(mine[0]) < r) return { p: mine[0].slice(), kind: 'close' };
      if (!T.opts.snap || ev.alt) return free;
      const out = (bx) => ev.x < bx[0] - r || ev.x > bx[2] + r || ev.y < bx[1] - r || ev.y > bx[3] + r;
      const rings = [];
      for (const l of D.list('lots')) if (l.polygon && !out(G.bbox(l.polygon))) rings.push([...l.polygon, l.polygon[0]]);
      for (const b of D.list('buildings')) {
        const fp = b.resolved && b.resolved.footprint;
        if (fp && fp.length > 2 && !out(G.bbox(fp))) rings.push([...fp, fp[0]]);
      }
      for (const f of D.list(FENCES)) if (f.points.length > 1 && !out(boxOf(f))) rings.push(f.points);
      // a barrier follows a road: its kerb line and its outer edge (barrier width inside them)
      if (Fe.type({ style: T.opts.fenceStyle }).kind === 'barrier') {
        const R = MB.roads, half = Fe.type({ style: T.opts.fenceStyle }).width / 2 + 0.05;
        let eb = null, ed = r;
        for (const seg of D.list(R.SEGS)) {
          const g = R.geo(seg), dm = R.dims(seg);
          if (out(G.bbox(g.poly, dm.total / 2 + 1))) continue;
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
      return best ? { p: best, kind: 'seg' } : free;
    },
    onDown(ev) {
      if (!V.editable('fences')) return MB.ui.toast('The Fences & hedges layer is hidden or locked.');
      const s = this.place(ev);
      if (s.kind === 'end') return this.finish();
      // from one point on a road's edge to another on the same edge: follow the edge round its curve
      const last = this.lastEdge;
      if (s.kind === 'edge' && last && last.key === s.key && this.pts.length) {
        const run = G.subPoly(s.line, s.cum, Math.min(last.s, s.s), Math.max(last.s, s.s));
        if (run && run.length > 2) {
          const mid = run.slice(1, -1).map((q) => [U.r2(q[0]), U.r2(q[1])]);
          this.pts.push(...(s.s < last.s ? mid.reverse() : mid));
        }
      }
      this.lastEdge = s.kind === 'edge' ? s : null;
      this.pts.push(s.p);
      if (s.kind === 'close') this.finish();
    },
    onMove(ev) {
      this.cur = this.place(ev);
    },
    subbar() {
      const ui = MB.ui, groups = [...new Set(Fe.TYPES.map((t) => t.group))];
      return groups.map((g) => ui.group(Fe.TYPES.filter((t) => t.group === g).map((t) => ui.optChip([ui.swatch(t.map), t.name], 'fenceStyle', t.id, t.group + ' · ' + t.name + ' · ' + t.height + ' m high'))));
    },
    onDbl() {
      this.pts.pop();
      this.finish();
    },
    onCancel() {
      this.pts.pop();
    },
    onKey(e) {
      if (e.key === 'Enter') {
        this.finish();
        return true;
      }
      if (e.key === 'Escape') {
        this.pts = [];
        return true;
      }
    },
    deactivate() {
      this.pts = [];
      this.lastEdge = null;
    },
    draw(ctx) {
      const cur = this.cur && V.mouse.inside ? this.cur : null;
      const pts = cur && this.pts.length ? [...this.pts, cur.p] : this.pts;
      const t = Fe.type({ style: T.opts.fenceStyle });
      if (pts.length > 1) T.strokePoly(ctx, pts, t.map + 'dd', t.width, 0);
      for (const p of this.pts) {
        const [sx, sy] = V.w2s(p[0], p[1]);
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      }
      if (cur && cur.kind !== 'free') {
        const done = cur.kind === 'end' || cur.kind === 'close';
        T.drawSnap(ctx, { kind: cur.kind === 'seg' ? 'seg' : 'node', x: cur.p[0], y: cur.p[1] }, done ? '#6fd08c' : undefined);
        if (done) {
          const [sx, sy] = V.w2s(cur.p[0], cur.p[1]);
          ctx.font = '600 12px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(16,18,20,0.9)';
          const label = cur.kind === 'close' ? 'Close loop' : 'Finish';
          ctx.strokeText(label, sx + 14, sy + 4);
          ctx.fillStyle = '#fff';
          ctx.fillText(label, sx + 14, sy + 4);
        }
      }
    },
  });
})();
