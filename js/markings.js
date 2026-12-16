// Road markings and gameplay overrides painted on top of the road graph: crosswalks, stop lines,
// turn arrows, parking stretches, per-segment speed limits and lane connections at intersections.
// Lane lines themselves come from the road type; everything here is an explicit override.
// `at`, `from` and `to` are fractions (0..1) of the segment's length, measured from its start.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads, V = MB.view, T = MB.tools;
  const MARKS = 'roads.markings', CONNS = 'roads.laneConnections';
  const M = (MB.markings = { MARKS, CONNS });

  M.ARROWS = [
    { id: 'straight', name: 'Straight', glyph: '↑' },
    { id: 'left', name: 'Left', glyph: '↰' },
    { id: 'right', name: 'Right', glyph: '↱' },
    { id: 'left-straight', name: 'Left + straight', glyph: '↰↑' },
    { id: 'straight-right', name: 'Straight + right', glyph: '↑↱' },
  ];

  // Point on a segment at fraction `at`, with unit tangent (tx, ty) and left normal (nx, ny).
  function frame(seg, at) {
    const g = R.geo(seg);
    const p = G.polyAt(g.poly, g.cum, U.clamp(at, 0, 1) * g.len);
    return { x: p.x, y: p.y, tx: p.tx, ty: p.ty, nx: -p.ty, ny: p.tx };
  }
  // Where a stop line runs across the road, [from, to] metres left of the centre line: the whole
  // road on a one-way, else the half traffic in direction `dir` keeps to (dir 1 the right half
  // driving on the right, the left half driving on the left).
  M.stopSpan = function (t, half, dir) {
    if (t.oneWay) return [-half, half];
    const sd = -dir * R.keep(), m = (t.median || 0) / 2;
    return sd < 0 ? [-half, -m] : [m, half];
  };
  M.anchor = function (m) {
    const seg = R.seg(m.segment);
    if (!seg) return null;
    const f = frame(seg, m.kind === 'parking' ? (m.from + m.to) / 2 : m.at);
    let off = 0;
    if (m.kind === 'arrow') {
      const lane = R.lanes(seg).find((l) => l.dir === m.dir && l.index === m.lane);
      off = lane ? lane.offset : 0;
    } else if (m.kind === 'parking') off = m.side * (R.dims(seg).roadway / 2 - 1.1);
    else if (m.kind === 'stop-line' && !R.type(seg).oneWay) off = (-m.dir * R.keep() * R.dims(seg).roadway) / 4;
    return [f.x + f.nx * off, f.y + f.ny * off];
  };

  // ---- drawing -----------------------------------------------------------------------------

  function paintMark(ctx, m, color) {
    const seg = R.seg(m.segment);
    if (!seg) return;
    const t = R.type(seg), d = R.dims(seg, t), half = d.roadway / 2;
    ctx.strokeStyle = color || V.COLORS.white;
    ctx.fillStyle = color || V.COLORS.white;
    ctx.setLineDash([]);
    ctx.lineCap = 'butt';
    if (m.kind === 'crosswalk') {
      const f = frame(seg, m.at);
      ctx.beginPath();
      ctx.moveTo(f.x - f.nx * half, f.y - f.ny * half);
      ctx.lineTo(f.x + f.nx * half, f.y + f.ny * half);
      ctx.lineWidth = 3;
      ctx.setLineDash([0.55, 0.55]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (m.kind === 'stop-line') {
      const f = frame(seg, m.at);
      const [a, b] = M.stopSpan(t, half, m.dir);
      ctx.beginPath();
      ctx.moveTo(f.x + f.nx * a, f.y + f.ny * a);
      ctx.lineTo(f.x + f.nx * b, f.y + f.ny * b);
      ctx.lineWidth = 0.5;
      ctx.stroke();
    } else if (m.kind === 'arrow') {
      const f = frame(seg, m.at);
      const lane = R.lanes(seg).find((l) => l.dir === m.dir && l.index === m.lane);
      if (!lane) return;
      const ox = f.x + f.nx * lane.offset, oy = f.y + f.ny * lane.offset;
      // local axes: forward = direction of travel, left = 90° counter-clockwise from it
      const fx = f.tx * m.dir, fy = f.ty * m.dir, lx = -fy, ly = fx;
      const pt = (a, b) => [ox + fx * a + lx * b, oy + fy * a + ly * b];
      const stroke = (pts) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
      };
      const head = (tip, dirA, dirB) => {
        // tip in local coords; (dirA, dirB) is the unit direction the head points in
        const back = [tip[0] - dirA * 0.9, tip[1] - dirB * 0.9];
        ctx.beginPath();
        const a = pt(tip[0], tip[1]), b = pt(back[0] - dirB * 0.45, back[1] + dirA * 0.45), c = pt(back[0] + dirB * 0.45, back[1] - dirA * 0.45);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.closePath();
        ctx.fill();
      };
      ctx.lineWidth = 0.28;
      ctx.lineJoin = 'round';
      const parts = m.arrow.split('-');
      for (const part of parts) {
        if (part === 'straight') {
          stroke([pt(-1.8, 0), pt(1.2, 0)]);
          head([2, 0], 1, 0);
        } else {
          const s = part === 'left' ? 1 : -1;
          stroke([pt(-1.8, 0), pt(0.2, 0), pt(0.6, 0.5 * s), pt(0.6, 0.6 * s)]);
          head([0.6, 1.4 * s], 0, s);
        }
      }
    } else if (m.kind === 'parking') {
      const g = R.geo(seg);
      const s0 = Math.min(m.from, m.to) * g.len, s1 = Math.max(m.from, m.to) * g.len;
      const n = Math.max(1, Math.round((s1 - s0) / 6));
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const p = G.polyAt(g.poly, g.cum, s0 + ((s1 - s0) * i) / n);
        const nx = -p.ty * m.side, ny = p.tx * m.side;
        ctx.moveTo(p.x + nx * half, p.y + ny * half);
        ctx.lineTo(p.x + nx * (half - 2.3), p.y + ny * (half - 2.3));
      }
      const inner = [];
      for (let i = 0; i <= n; i++) {
        const p = G.polyAt(g.poly, g.cum, s0 + ((s1 - s0) * i) / n);
        inner.push([p.x - p.ty * m.side * (half - 2.3), p.y + p.tx * m.side * (half - 2.3)]);
      }
      V.tracePoly(ctx, inner);
      ctx.stroke();
    }
  }
  M.paint = paintMark;

  // ---- the scramble crossing (TOKYO_PACKS_PLAN.md phase 3b) ---------------------------------
  // A junction's node.scramble: a zebra across every arm just outside the junction, a stop line
  // behind each, and where four arms meet two diagonal zebras corner to corner across the middle.
  // M.scramble(nodeId) -> {walks: [{a, b, w}], stops: [{a, b}], diagonals} in map metres or null;
  // a walk's stripes lie across a->b (you walk from a to b), 0.55 m wide every 1.1 m, w long.
  M.scramble = function (nodeId, force) {
    const node = R.node(nodeId);
    if (!node || !(node.scramble || force)) return null;
    const arms = R.junction(nodeId).filter((a) => !R.isRamp(a.seg));
    if (arms.length < 3) return null;
    arms.sort((p, q) => Math.atan2(p.dir[1], p.dir[0]) - Math.atan2(q.dir[1], q.dir[0]));
    const left = (a) => [-a.dir[1], a.dir[0]];
    // the corner between arm i and the next one round: arm i's left kerb meets the next one's right
    const corner = (A, Bm) => {
      const la = left(A), lb = left(Bm), p = [node.x + la[0] * A.half, node.y + la[1] * A.half], q = [node.x - lb[0] * Bm.half, node.y - lb[1] * Bm.half];
      const den = A.dir[0] * Bm.dir[1] - A.dir[1] * Bm.dir[0];
      if (Math.abs(den) < 1e-3) return p; // (straight on: no corner to speak of)
      const tt = ((q[0] - p[0]) * Bm.dir[1] - (q[1] - p[1]) * Bm.dir[0]) / den;
      return [p[0] + A.dir[0] * tt, p[1] + A.dir[1] * tt];
    };
    const cs = arms.map((A, i) => corner(A, arms[(i + 1) % arms.length]));
    const out = { walks: [], stops: [], diagonals: 0 };
    arms.forEach((A, i) => {
      const g = R.geo(A.seg), la = left(A);
      const reach = (c) => (c[0] - node.x) * A.dir[0] + (c[1] - node.y) * A.dir[1];
      const s = Math.max(0, reach(cs[i]), reach(cs[(i - 1 + arms.length) % arms.length])) + 2.2;
      if (s + 4 > g.len) return;
      const p = [node.x + A.dir[0] * s, node.y + A.dir[1] * s];
      out.walks.push({ a: [p[0] - la[0] * A.half, p[1] - la[1] * A.half], b: [p[0] + la[0] * A.half, p[1] + la[1] * A.half], w: 3, seg: A.seg.id });
      // the stop line, on the half traffic comes in on (in the segment's own frame)
      const t = R.type(A.seg), ss = A.end ? g.len - (s + 2.6) : s + 2.6, f = G.polyAt(g.poly, g.cum, ss), dir = A.end ? 1 : -1;
      const [o0, o1] = M.stopSpan(t, A.half, dir), nx = -f.ty, ny = f.tx;
      out.stops.push({ a: [f.x + nx * o0, f.y + ny * o0], b: [f.x + nx * o1, f.y + ny * o1] });
    });
    if (arms.length === 4) for (const [i, j] of [[0, 2], [1, 3]]) {
      const a = cs[i], b = cs[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 8) continue;
      const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, inset = 1.6;
      out.walks.push({ a: [a[0] + ux * inset, a[1] + uy * inset], b: [b[0] - ux * inset, b[1] - uy * inset], w: 3, diagonal: true });
      out.diagonals++;
    }
    return out;
  };
  // the zebra of one walk as quads [[x, y] x 4]: stripes across a->b
  M.zebra = function (wk) {
    const l = Math.hypot(wk.b[0] - wk.a[0], wk.b[1] - wk.a[1]), ux = (wk.b[0] - wk.a[0]) / (l || 1), uy = (wk.b[1] - wk.a[1]) / (l || 1), vx = -uy * wk.w / 2, vy = ux * wk.w / 2, out = [];
    const n = Math.max(1, Math.floor((l + 0.55) / 1.1)), t0 = (l - (n * 1.1 - 0.55)) / 2;
    for (let k = 0; k < n; k++) {
      const s0 = t0 + k * 1.1, s1 = s0 + 0.55, P = (s, sg) => [wk.a[0] + ux * s + vx * sg, wk.a[1] + uy * s + vy * sg];
      out.push([P(s0, -1), P(s1, -1), P(s1, 1), P(s0, 1)]);
    }
    return out;
  };
  function paintScramble(ctx, nodeId, color, force) {
    const L = M.scramble(nodeId, force);
    if (!L) return;
    ctx.fillStyle = color || V.COLORS.white;
    ctx.strokeStyle = color || V.COLORS.white;
    for (const wk of L.walks) for (const q of M.zebra(wk)) { ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); }
    ctx.lineWidth = 0.5;
    ctx.setLineDash([]);
    for (const st of L.stops) { ctx.beginPath(); ctx.moveTo(st.a[0], st.a[1]); ctx.lineTo(st.b[0], st.b[1]); ctx.stroke(); }
  }
  M.paintScramble = paintScramble;

  V.addLayer({
    id: 'markings', name: 'Markings', order: 65,
    draw(ctx) {
      if (V.cam.zoom < 1.2 || !V.layer('roads').visible) return;
      const b = V.bounds();
      V.worldSpace(ctx);
      for (const m of D.list(MARKS)) {
        const seg = R.seg(m.segment);
        if (!seg || !G.boxOverlap(G.bbox(R.geo(seg).poly, 12), b)) continue;
        paintMark(ctx, m);
      }
      for (const nd of D.list(R.NODES)) if (nd.scramble && nd.x > b[0] - 30 && nd.x < b[2] + 30 && nd.y > b[1] - 30 && nd.y < b[3] + 30) paintScramble(ctx, nd.id);
      V.screenSpace(ctx);
    },
  });

  // ---- keeping attached data valid through road edits --------------------------------------

  const laneKey = (segId, dir, index) => segId + ':' + dir + ':' + index;
  const parseKey = (k) => {
    const [seg, dir, index] = k.split(':');
    return { seg, dir: +dir, index: +index };
  };

  MB.bus.on('graph-split', ({ graph, segId, pieces, cuts }) => {
    if (graph !== R) return;
    const locate = (f) => {
      let i = 0;
      while (i < pieces.length - 1 && f > cuts[i + 1]) i++;
      return { i, f: U.clamp((f - cuts[i]) / (cuts[i + 1] - cuts[i] || 1), 0, 1) };
    };
    for (const m of D.list(MARKS).filter((m) => m.segment === segId)) {
      if (m.kind === 'parking') {
        const mid = locate((m.from + m.to) / 2);
        const lo = cuts[mid.i], span = cuts[mid.i + 1] - lo || 1;
        D.update(MARKS, m.id, { segment: pieces[mid.i], from: U.clamp((m.from - lo) / span, 0, 1), to: U.clamp((m.to - lo) / span, 0, 1) });
      } else {
        const l = locate(m.at);
        D.update(MARKS, m.id, { segment: pieces[l.i], at: l.f });
      }
    }
    // The far end of the original segment now belongs to the last piece.
    const last = pieces[pieces.length - 1];
    const farNode = R.seg(last).to;
    const swap = (k) => (k.startsWith(segId + ':') ? last + k.slice(segId.length) : k);
    for (const c of D.list(CONNS).filter((c) => c.node === farNode)) D.update(CONNS, c.id, { from: swap(c.from), to: c.to.map(swap) });
  });
  MB.bus.on('graph-reverse', ({ graph, segId }) => {
    if (graph !== R) return;
    for (const m of D.list(MARKS).filter((m) => m.segment === segId)) {
      if (m.kind === 'parking') D.update(MARKS, m.id, { from: 1 - m.to, to: 1 - m.from, side: -m.side });
      else D.update(MARKS, m.id, Object.assign({ at: 1 - m.at }, m.dir ? { dir: -m.dir } : {}));
    }
    const flip = (k) => {
      const p = parseKey(k);
      return p.seg === segId ? laneKey(p.seg, -p.dir, p.index) : k;
    };
    for (const c of D.list(CONNS)) {
      if (c.from.startsWith(segId + ':') || c.to.some((k) => k.startsWith(segId + ':'))) D.update(CONNS, c.id, { from: flip(c.from), to: c.to.map(flip) });
    }
  });
  D.on('precommit', (ops) => {
    if (!ops.some((op) => op.path === R.SEGS || op.path === R.NODES || op.path === R.TYPES)) return;
    for (const m of D.list(MARKS).slice()) {
      const seg = R.seg(m.segment);
      if (!seg) D.remove(MARKS, m.id);
      else if (m.kind === 'arrow' && !R.lanes(seg).some((l) => l.dir === m.dir && l.index === m.lane)) D.remove(MARKS, m.id);
    }
    for (const c of D.list(CONNS).slice()) {
      if (!R.node(c.node)) {
        D.remove(CONNS, c.id);
        continue;
      }
      const valid = lanesAt(c.node);
      const ins = new Set(valid.ins.map((l) => l.key)), outs = new Set(valid.outs.map((l) => l.key));
      if (!ins.has(c.from)) D.remove(CONNS, c.id);
      else if (c.to.some((k) => !outs.has(k))) {
        // an override left with nowhere to go would close the lane: drop it and fall back to the default turns
        const to = c.to.filter((k) => outs.has(k));
        if (to.length) D.update(CONNS, c.id, { to });
        else D.remove(CONNS, c.id);
      }
    }
  });

  // ---- lanes at an intersection ------------------------------------------------------------

  // Lanes arriving at (ins) and leaving (outs) a node: {key, seg, lane, x, y, hx, hy} where
  // (hx, hy) is the direction of travel at that point.
  function lanesAt(nodeId) {
    const segs = R.segsAt(nodeId);
    let reach = 0;
    for (const s of segs) reach = Math.max(reach, R.dims(s).roadway / 2);
    const ins = [], outs = [];
    for (const seg of segs) {
      const g = R.geo(seg);
      const dn = Math.min(g.len * 0.45, reach + 5);
      const atStart = seg.from === nodeId;
      const p = G.polyAt(g.poly, g.cum, atStart ? dn : g.len - dn);
      for (const lane of R.lanes(seg)) {
        const arriving = atStart ? lane.dir === -1 : lane.dir === 1;
        const e = {
          key: laneKey(seg.id, lane.dir, lane.index), seg, lane,
          x: p.x - p.ty * lane.offset, y: p.y + p.tx * lane.offset,
          hx: p.tx * lane.dir, hy: p.ty * lane.dir,
        };
        (arriving ? ins : outs).push(e);
      }
    }
    return { ins, outs };
  }
  M.lanesAt = lanesAt;

  // Default turn permissions: a single approach lane may go anywhere; with several, the inner
  // lane turns left, the outer lane turns right, and all may go straight on (mirrored where
  // traffic drives on the left: on a two-way road the inner lane is then the right-hand one).
  function defaultTargets(inLane, all) {
    const group = all.ins.filter((l) => l.seg === inLane.seg);
    const outs = all.outs.filter((o) => o.seg !== inLane.seg);
    const cls = (o) => {
      const cross = inLane.hx * o.hy - inLane.hy * o.hx, dot = inLane.hx * o.hx + inLane.hy * o.hy;
      const a = Math.atan2(cross, dot);
      return Math.abs(a) < Math.PI / 4 ? 'straight' : a > 0 ? 'left' : 'right';
    };
    if (group.length < 2) return outs.map((o) => o.key);
    const k = group.length, i = inLane.lane.index;
    const hasStraight = outs.some((o) => cls(o) === 'straight');
    const allow = new Set(hasStraight ? ['straight'] : []);
    const inner = !R.type(inLane.seg).oneWay && R.keep() < 0 ? 'right' : 'left', outer = inner === 'left' ? 'right' : 'left';
    if (i === 0) allow.add(inner);
    if (i === k - 1) allow.add(outer);
    if (!hasStraight && i > 0 && i < k - 1) {
      allow.add('left');
      allow.add('right');
    }
    const picked = outs.filter((o) => allow.has(cls(o)));
    return (picked.length ? picked : outs).map((o) => o.key);
  }
  // Effective connections at a node: Map(inKey -> Set(outKey)), overrides applied over defaults.
  M.connections = function (nodeId) {
    const all = lanesAt(nodeId);
    const map = new Map();
    for (const l of all.ins) map.set(l.key, new Set(defaultTargets(l, all)));
    for (const c of D.list(CONNS)) if (c.node === nodeId && map.has(c.from)) map.set(c.from, new Set(c.to));
    return map;
  };
  M.setConnection = function (nodeId, inKey, outKeys) {
    const cur = D.list(CONNS).find((c) => c.node === nodeId && c.from === inKey);
    if (cur) D.update(CONNS, cur.id, { to: outKeys });
    else D.add(CONNS, { id: D.uid('lc', CONNS), node: nodeId, from: inKey, to: outKeys });
  };

  // ---- Marking tool ------------------------------------------------------------------------

  T.defOpts({ markKind: 'crosswalk', markArrow: 'straight', markSpeed: 25 });
  const LANE_COLORS = ['#ff7a59', '#4cc2ff', '#6fd08c', '#ffc857', '#c58cf0', '#ff8fc7', '#8fe0d0', '#d0d36a'];

  T.register({
    id: 'marking', name: 'Markings & lanes', short: 'Mark', key: 'k', cursor: 'crosshair', group: 'build',
    icon: '<path d="M4 20L8 4M20 20L16 4M12 5v3M12 11v2M12 16v3M5.500 14h13"/>',
    hover: null, drag: null, node: null, inLane: null,
    get hint() {
      return {
        crosswalk: 'Click a road to paint a crosswalk across it',
        stop: 'Click a lane side of a road to paint a stop line for traffic on that side',
        arrow: 'Click a lane to paint a turn arrow in it',
        parking: 'Drag along the edge of a road to mark parking spaces on that side',
        speed: 'Click a road to set its speed limit · Shift+click returns it to the road type default',
        lanes: this.node ? 'Click an arriving lane (dot), then click leaving lanes (squares) to allow or forbid them' : 'Click an intersection to edit which lanes connect through it',
        erase: 'Click a marking to remove it',
        scramble: 'Click an intersection to paint a scramble crossing over it (zebras on every arm and corner to corner); click it again to take it off',
      }[T.opts.markKind];
    },
    pickSeg(ev) {
      return V.editable('markings') && V.editable('roads') ? R.hitSegment(ev.x, ev.y, 3 / V.cam.zoom, true) : null;
    },
    // The marking a click here would create.
    candidate(hit) {
      const seg = hit.seg, at = Math.round((hit.s / (R.geo(seg).len || 1)) * 1000) / 1000;
      const kind = T.opts.markKind, oneWay = R.type(seg).oneWay;
      if (kind === 'crosswalk') return { kind: 'crosswalk', segment: seg.id, at };
      if (kind === 'stop') return { kind: 'stop-line', segment: seg.id, at, dir: oneWay ? 1 : hit.side * R.keep() < 0 ? 1 : -1 };
      if (kind === 'arrow') {
        const off = hit.side * hit.d;
        let best = null;
        for (const l of R.lanes(seg)) if (!best || Math.abs(l.offset - off) < Math.abs(best.offset - off)) best = l;
        return best ? { kind: 'arrow', segment: seg.id, at, dir: best.dir, lane: best.index, arrow: T.opts.markArrow } : null;
      }
      return null;
    },
    pickMark(ev) {
      let best = null, bd = 14;
      for (const m of D.list(MARKS)) {
        const a = M.anchor(m);
        if (!a) continue;
        const [sx, sy] = V.w2s(a[0], a[1]);
        const d = Math.hypot(sx - ev.sx, sy - ev.sy);
        if (d < bd) {
          bd = d;
          best = m;
        }
      }
      return best;
    },
    laneHit(ev) {
      if (!this.node || !R.node(this.node)) return null;
      const all = lanesAt(this.node);
      let best = null, bd = 10;
      for (const [list, type] of [[all.ins, 'in'], [all.outs, 'out']]) {
        for (const l of list) {
          const [sx, sy] = V.w2s(l.x, l.y);
          const d = Math.hypot(sx - ev.sx, sy - ev.sy);
          if (d < bd) {
            bd = d;
            best = { type, l };
          }
        }
      }
      return best;
    },
    onMove(ev) {
      const kind = T.opts.markKind;
      this.shift = ev.shift;
      if (kind === 'erase') this.hover = { mark: this.pickMark(ev) };
      else if (kind === 'lanes') this.hover = { lane: this.laneHit(ev), node: V.editable('roads') ? R.hitNode(ev.x, ev.y, 14 / V.cam.zoom) : null };
      else if (kind === 'scramble') this.hover = { node: V.editable('roads') ? R.hitNode(ev.x, ev.y, 14 / V.cam.zoom) : null };
      else this.hover = { hit: this.pickSeg(ev) };
      if (this.drag && this.hover.hit && this.hover.hit.seg.id === this.drag.seg) this.drag.to = this.hover.hit.s / (R.geo(this.hover.hit.seg).len || 1);
    },
    onDown(ev) {
      if (!V.editable('markings')) return MB.ui.toast('The Markings layer is hidden or locked.');
      const kind = T.opts.markKind;
      if (kind === 'erase') {
        const m = this.pickMark(ev);
        if (m) D.transact('Remove marking', () => D.remove(MARKS, m.id));
        return;
      }
      if (kind === 'scramble') {
        const n = V.editable('roads') ? R.hitNode(ev.x, ev.y, 14 / V.cam.zoom) : null;
        if (!n || R.segsAt(n.id).length < 3) return MB.ui.toast('Pick an intersection where three or more roads meet.');
        D.transact(n.scramble ? 'Remove scramble crossing' : 'Paint scramble crossing', () => D.update(R.NODES, n.id, { scramble: n.scramble ? null : true }));
        return;
      }
      if (kind === 'lanes') {
        const lh = this.laneHit(ev);
        if (lh && lh.type === 'in') this.inLane = lh.l.key;
        else if (lh && lh.type === 'out' && this.inLane) {
          const set = new Set(M.connections(this.node).get(this.inLane) || []);
          if (!set.delete(lh.l.key)) set.add(lh.l.key);
          D.transact('Change lane connection', () => M.setConnection(this.node, this.inLane, [...set]));
        } else {
          const n = R.hitNode(ev.x, ev.y, 14 / V.cam.zoom);
          this.node = n && R.segsAt(n.id).length >= 2 ? n.id : null;
          this.inLane = null;
          if (n && !this.node) MB.ui.toast('Pick a node where roads meet.');
        }
        MB.bus.emit('hint');
        MB.ui.refreshInspector();
        return;
      }
      const hit = this.pickSeg(ev);
      if (!hit) return;
      if (kind === 'speed') {
        D.transact('Set speed limit', () => D.update(R.SEGS, hit.seg.id, { speedLimitMph: ev.shift ? null : T.opts.markSpeed }));
      } else if (kind === 'parking') {
        const f = hit.s / (R.geo(hit.seg).len || 1);
        this.drag = { seg: hit.seg.id, side: hit.side, from: f, to: f };
      } else {
        const m = this.candidate(hit);
        if (m) D.transact('Paint marking', () => D.add(MARKS, Object.assign({ id: D.uid('m', MARKS) }, m)));
      }
    },
    onUp() {
      const d = this.drag;
      this.drag = null;
      if (!d) return;
      const seg = R.seg(d.seg);
      if (!seg || Math.abs(d.to - d.from) * R.geo(seg).len < 4) return MB.ui.toast('Drag along the road edge to mark a stretch of parking.');
      const r3 = (v) => Math.round(v * 1000) / 1000;
      D.transact('Mark parking', () => D.add(MARKS, { id: D.uid('m', MARKS), kind: 'parking', segment: d.seg, from: r3(Math.min(d.from, d.to)), to: r3(Math.max(d.from, d.to)), side: d.side }));
    },
    onCancel() {
      this.drag = null;
      if (this.inLane) this.inLane = null;
      else this.node = null;
      MB.bus.emit('hint');
      MB.ui.refreshInspector();
    },
    onKey(e) {
      if (e.key === 'Escape') {
        this.onCancel();
        return true;
      }
    },
    deactivate() {
      this.drag = this.hover = this.node = this.inLane = null;
    },
    subbar() {
      const ui = MB.ui;
      const kinds = [['crosswalk', 'Crosswalk'], ['scramble', 'Scramble crossing'], ['stop', 'Stop line'], ['arrow', 'Turn arrow'], ['parking', 'Parking'], ['speed', 'Speed limit'], ['lanes', 'Lane connections'], ['erase', 'Erase']];
      const out = [ui.group(kinds.map(([id, name]) => ui.optChip(name, 'markKind', id, name)))];
      if (T.opts.markKind === 'arrow') out.push(ui.group(M.ARROWS.map((a) => ui.optChip(a.glyph, 'markArrow', a.id, a.name))));
      if (T.opts.markKind === 'speed') out.push(ui.group([15, 20, 25, 30, 35, 45, 55, 65].map((v) => ui.optChip(String(v), 'markSpeed', v, v + ' mph'))));
      return out;
    },
    inspector() {
      const ui = MB.ui;
      if (T.opts.markKind !== 'lanes' || !this.node || !R.node(this.node)) return null;
      const node = this.node;
      const custom = D.list(CONNS).filter((c) => c.node === node);
      return [
        ui.title('Lane connections'),
        ui.readout('Arriving lanes', String(lanesAt(node).ins.length)),
        ui.readout('Customised', custom.length ? custom.length + ' lane' + (custom.length > 1 ? 's' : '') : 'None (defaults)'),
        ui.note('Defaults: a single lane may turn anywhere; with several lanes the inner one turns left, the outer one turns right, and all may go straight.'),
        ui.actions([U.h('button', { class: 'btn', disabled: !custom.length, onclick: () => D.transact('Reset lane connections', () => custom.forEach((c) => D.remove(CONNS, c.id))) }, 'Reset this intersection')]),
      ];
    },
    draw(ctx) {
      const kind = T.opts.markKind, z = V.cam.zoom, h = this.hover || {};
      if (kind === 'speed') {
        const b = V.bounds();
        for (const s of D.list(R.SEGS)) {
          const g = R.geo(s);
          if (!G.boxOverlap(g.bbox, b) || g.len * z < 46) continue;
          const m = G.polyAt(g.poly, g.cum, g.len / 2);
          const [sx, sy] = V.w2s(m.x, m.y);
          ctx.beginPath();
          ctx.arc(sx, sy, 11, 0, Math.PI * 2);
          ctx.fillStyle = '#fff';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = s.speedLimitMph != null ? '#e0483c' : '#8b9099';
          ctx.stroke();
          ctx.fillStyle = '#14161a';
          ctx.font = '700 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(R.speedLimit(s)), sx, sy + 0.5);
          ctx.textBaseline = 'alphabetic';
        }
        if (h.hit && R.seg(h.hit.seg.id)) T.strokePoly(ctx, R.geo(h.hit.seg).poly, T.COLOR.hover, R.dims(h.hit.seg).roadway, 4);
        return;
      }
      if (kind === 'erase') {
        if (h.mark && D.get(MARKS, h.mark.id)) {
          V.worldSpace(ctx);
          paintMark(ctx, h.mark, V.COLORS.danger);
          V.screenSpace(ctx);
        }
        return;
      }
      if (kind === 'scramble') {
        T.drawNodes(ctx, R, 'roads');
        const n = h.node && R.node(h.node.id);
        if (n && R.segsAt(n.id).length >= 3) {
          V.worldSpace(ctx);
          ctx.globalAlpha = 0.75;
          paintScramble(ctx, n.id, n.scramble ? V.COLORS.danger : V.COLORS.accent, true);
          ctx.globalAlpha = 1;
          V.screenSpace(ctx);
        }
        return;
      }
      if (kind === 'lanes') return this.drawLanes(ctx, h);
      if (this.drag && R.seg(this.drag.seg)) {
        V.worldSpace(ctx);
        paintMark(ctx, { kind: 'parking', segment: this.drag.seg, from: this.drag.from, to: this.drag.to, side: this.drag.side }, V.COLORS.accent);
        V.screenSpace(ctx);
      } else if (h.hit && V.mouse.inside && R.seg(h.hit.seg.id)) {
        if (kind === 'parking') return T.drawSnap(ctx, { kind: 'free', x: h.hit.x, y: h.hit.y });
        const m = this.candidate(h.hit);
        if (m) {
          V.worldSpace(ctx);
          ctx.globalAlpha = 0.75;
          paintMark(ctx, m, V.COLORS.accent);
          ctx.globalAlpha = 1;
          V.screenSpace(ctx);
        }
      }
    },
    drawLanes(ctx, h) {
      T.drawNodes(ctx, R, 'roads');
      if (!this.node || !R.node(this.node)) {
        if (h.node) T.drawSnap(ctx, { kind: 'node', x: h.node.x, y: h.node.y });
        return;
      }
      const node = R.node(this.node);
      const all = lanesAt(this.node), conns = M.connections(this.node);
      const outByKey = new Map(all.outs.map((o) => [o.key, o]));
      const [nx, ny] = V.w2s(node.x, node.y);
      all.ins.forEach((l, i) => {
        const color = LANE_COLORS[i % LANE_COLORS.length];
        const active = !this.inLane || this.inLane === l.key;
        const [ax, ay] = V.w2s(l.x, l.y);
        ctx.globalAlpha = active ? 0.95 : 0.18;
        ctx.strokeStyle = color;
        ctx.lineWidth = this.inLane === l.key ? 3 : 2;
        for (const k of conns.get(l.key) || []) {
          const o = outByKey.get(k);
          if (!o) continue;
          const [bx, by] = V.w2s(o.x, o.y);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(nx, ny, bx, by);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(ax, ay, this.inLane === l.key ? 8 : 6, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = this.inLane === l.key ? '#fff' : '#14161a';
        ctx.stroke();
      });
      const allowed = this.inLane ? conns.get(this.inLane) || new Set() : null;
      for (const o of all.outs) {
        const [bx, by] = V.w2s(o.x, o.y);
        ctx.beginPath();
        ctx.rect(bx - 6, by - 6, 12, 12);
        ctx.fillStyle = allowed ? (allowed.has(o.key) ? '#fff' : '#14161a') : '#c9ced6';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = allowed && !allowed.has(o.key) ? '#8b9099' : '#14161a';
        ctx.stroke();
      }
    },
  });
})();
