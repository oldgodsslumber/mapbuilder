// Rail: a second graph, separate from roads, with rail types, grades, named coloured lines and
// stations. Trains are not simulated; this is authored data for the engine.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads, V = MB.view, T = MB.tools, P = MB.poly;
  const h = U.h;
  const LINES = 'rail.lines', STATIONS = 'rail.stations';

  const Rail = (MB.rail = MB.makeGraph({ name: 'rail', NODES: 'rail.nodes', SEGS: 'rail.segments', nodePrefix: 'rn', segPrefix: 'rs', halfWidth: () => 2.5 }));
  Rail.LINES = LINES;
  Rail.STATIONS = STATIONS;

  Rail.TYPES = [
    { id: 'commuter', name: 'Commuter rail', grades: ['surface', 'elevated', 'trench'], color: '#a071d9', width: 4.2 },
    { id: 'subway', name: 'Subway', grades: ['underground', 'surface', 'elevated'], color: '#e0714a', width: 3.6 },
    { id: 'light-rail', name: 'Light rail / streetcar', grades: ['street', 'surface'], color: '#4fb37a', width: 3 },
    { id: 'freight', name: 'Freight', grades: ['surface'], color: '#9a8a78', width: 4.2 },
    // Aerial lines (JACKSON_HOLE_PLAN.md): a cable on towers, the cabins hanging from it. They pass
    // over everything: no graded ground, no crossings, lots keep clear only of the towers.
    //   span: the most between towers; tower: how tall one stands; cabin: [length, width, height];
    //   every: metres between cabins on each cable (0: one big cabin each way, as a tram has)
    { id: 'gondola', name: 'Gondola', grades: ['aerial'], color: '#d24b3c', width: 6, aerial: true, span: 110, tower: 14, cabin: [2.2, 2, 2.3], every: 45 },
    { id: 'aerial-tram', name: 'Aerial tram', grades: ['aerial'], color: '#d8a12a', width: 9, aerial: true, span: 420, tower: 30, cabin: [7, 4.2, 3.4], every: 0 },
  ];
  Rail.GRADES = {
    underground: { name: 'Underground', z: -12 },
    trench: { name: 'Trench', z: -6 },
    surface: { name: 'Surface', z: 0 },
    street: { name: 'Street-running', z: 0 },
    elevated: { name: 'Elevated', z: 8 },
    aerial: { name: 'Aerial (on towers)', z: 0 },
  };
  // Heights (levels.js, BRIDGES_PLAN.md phase 3): track nodes carry `level` like road nodes. The
  // old grades are now presets for that height; a segment's own `grade` is only 'street'
  // (street-running, sharing the road) or 'surface' (its own track, at whatever height).
  Rail.PRESETS = { surface: 0, elevated: 8, trench: -6, underground: -12 };
  const Lvl = () => MB.levels;
  // How a stretch of track is built: 'underground' (tunnel), 'elevated' (bridge), 'trench' (cut),
  // 'surface' or 'street', from its profile.
  const gradeOfSample = (p) => (p.tunnel ? 'underground' : p.bridge ? 'elevated' : p.cut ? 'trench' : 'surface');
  const leveled = (seg) => seg.grade !== 'street' && Lvl() && Lvl().leveled(seg, Rail) && MB.terrain;
  // [{poly, grade}]: the track in pieces by how each is built
  Rail.pieces = function (seg) {
    const g = Rail.geo(seg);
    if (Rail.aerial(seg)) return [{ poly: g.poly, grade: 'aerial' }];
    if (!leveled(seg)) return [{ poly: g.poly, grade: seg.grade === 'street' ? 'street' : 'surface' }];
    const out = [];
    let cur = null;
    for (const p of MB.terrain.railProfile(seg)) {
      const k = gradeOfSample(p);
      if (!cur || cur.grade !== k) {
        const last = cur && cur.poly[cur.poly.length - 1];
        out.push((cur = { grade: k, poly: last ? [last] : [] }));
      }
      cur.poly.push([p.x, p.y]);
    }
    return out.filter((q) => q.poly.length > 1);
  };
  // how the track is built `s` metres along it
  Rail.gradeAt = function (seg, s) {
    if (Rail.aerial(seg)) return 'aerial';
    if (!leveled(seg)) return seg.grade === 'street' ? 'street' : 'surface';
    const prof = MB.terrain.railProfile(seg), len = prof[prof.length - 1].s || 1;
    return gradeOfSample(prof[Math.round(U.clamp(s / len, 0, 1) * (prof.length - 1))]);
  };
  // the whole segment underground (built as a tunnel, or both ends deep)? Cheap: no terrain needed.
  Rail.buried = (seg) => {
    if (seg.grade === 'street' || !Lvl() || Rail.aerial(seg)) return false;
    const a = Lvl().of(Rail.node(seg.from)), b = Lvl().of(Rail.node(seg.to));
    return seg.structure === 'tunnel' || (a <= -Lvl().TUNNEL && b <= -Lvl().TUNNEL);
  };
  Rail.type = (id) => Rail.TYPES.find((t) => t.id === id) || Rail.TYPES[0];
  Rail.aerial = (seg) => !!(seg && Rail.type(seg.railType).aerial);
  // Where the cable is held up along one segment, in order: [{x, y, s, tx, ty, ground, z, kind}],
  // kind 'terminal' (a line's end or a station: the cable comes down into a building, 6 m up),
  // 'tower' (between, or at a joint where the line turns). z is the cable's height there. A span that
  // would pass under 8 m of the ground below it lifts the towers at its ends.
  Rail.TERMINAL_Z = 6;
  Rail.aerialSupports = function (seg) {
    const t = Rail.type(seg.railType), g = Rail.geo(seg), Tn = MB.terrain;
    const gz = (x, y) => (Tn && Tn.exists && Tn.exists() ? Tn.heightAt(x, y) : 0);
    const at = (s0, kind) => {
      const p = G.polyAt(g.poly, g.cum, s0);
      return { x: p.x, y: p.y, s: s0, tx: p.tx, ty: p.ty, kind };
    };
    const stops = D.list(STATIONS).filter((st) => st.segment === seg.id).map((st) => st.at * g.len).filter((v) => v > 15 && v < g.len - 15);
    const sup = [at(0, Rail.aerialEnd(seg, seg.from) === 'terminal' ? 'terminal' : 'tower'), at(g.len, Rail.aerialEnd(seg, seg.to) === 'terminal' ? 'terminal' : 'tower')];
    for (const v of stops) sup.push(at(v, 'terminal'));
    sup.sort((p, q) => p.s - q.s);
    // towers in each run between terminals, no more than a span apart
    const out = [];
    for (let i = 0; i < sup.length - 1; i++) {
      const a = sup[i], b = sup[i + 1], L = b.s - a.s, n = Math.max(1, Math.ceil(L / t.span));
      out.push(a);
      for (let k = 1; k < n; k++) out.push(at(a.s + (L * k) / n, 'tower'));
    }
    out.push(sup[sup.length - 1]);
    for (const p of out) {
      p.ground = gz(p.x, p.y);
      p.z = p.ground + (p.kind === 'terminal' ? Rail.TERMINAL_Z : t.tower);
    }
    // the base station: the lower of the line's end terminals, where riders come in from the
    // street, is the bigger building (Rail.terminalSize)
    const ends = [out[0], out[out.length - 1]].filter((p) => p.kind === 'terminal');
    if (ends.length) ends.reduce((a, b) => (b.ground < a.ground - 0.5 ? b : a)).base = true;
    // clearance: the straight cable between two supports keeps 8 m over the ground
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < out.length - 1; i++) {
        const a = out[i], b = out[i + 1];
        let need = 0;
        for (let k = 1; k < 8; k++) {
          const f = k / 8, p = G.polyAt(g.poly, g.cum, a.s + (b.s - a.s) * f), line = a.z + (b.z - a.z) * f;
          // near a terminal the cable is meant to come down
          const nearEnd = (a.kind === 'terminal' && f < 0.2) || (b.kind === 'terminal' && f > 0.8);
          if (!nearEnd) need = Math.max(need, gz(p.x, p.y) + 8 - line);
        }
        if (need > 0.1) for (const q of [a, b]) if (q.kind === 'tower') q.z += need;
      }
    }
    return out;
  };
  // A terminal's building, half sizes along and across the line and the height of its eaves:
  // a base station is longer and wider, two storeys
  Rail.terminalSize = function (seg, p) {
    const t = Rail.type(seg.railType), along = t.every ? 9 : 12, across = t.width / 2 + 4.5;
    return p.base ? { along: along * 1.5, across: across + 2.5, top: Rail.TERMINAL_Z + 6.5 } : { along, across, top: Rail.TERMINAL_Z + 2.4 };
  };
  // the line's end at a node: a terminal (the line stops, or a station is there) or a joint tower
  Rail.aerialEnd = (seg, nodeId) => {
    const others = Rail.segsAt(nodeId).filter((s) => s.id !== seg.id && Rail.aerial(s));
    return others.length ? 'joint' : 'terminal';
  };
  Rail.line = (id) => (id ? D.get(LINES, id) : null);
  Rail.colorOf = (seg) => (Rail.line(seg.line) || {}).color || Rail.type(seg.railType).color;

  // ---- stations follow their segment through edits ------------------------------------------

  MB.bus.on('graph-split', ({ graph, segId, pieces, cuts }) => {
    if (graph !== Rail) return;
    for (const st of D.list(STATIONS).filter((s) => s.segment === segId)) {
      let i = 0;
      while (i < pieces.length - 1 && st.at > cuts[i + 1]) i++;
      D.update(STATIONS, st.id, { segment: pieces[i], at: U.clamp((st.at - cuts[i]) / (cuts[i + 1] - cuts[i] || 1), 0, 1) });
    }
  });
  MB.bus.on('graph-reverse', ({ graph, segId }) => {
    if (graph !== Rail) return;
    for (const st of D.list(STATIONS).filter((s) => s.segment === segId)) D.update(STATIONS, st.id, { at: 1 - st.at });
  });
  D.on('precommit', (ops) => {
    if (!ops.some((op) => op.path === Rail.SEGS || op.path === LINES)) return;
    for (const st of D.list(STATIONS).slice()) if (!Rail.seg(st.segment)) D.remove(STATIONS, st.id);
    for (const s of D.list(Rail.SEGS)) if (s.line && !D.get(LINES, s.line)) D.update(Rail.SEGS, s.id, { line: null });
  });

  Rail.stationPos = function (st) {
    const seg = Rail.seg(st.segment);
    if (!seg) return null;
    const g = Rail.geo(seg);
    return G.polyAt(g.poly, g.cum, st.at * g.len);
  };

  // Surface, trench and elevated track takes up ground, so lots keep clear of it.
  // (the track's ground is buffered once per geometry, not once per lot laid out)
  const railBuf = new WeakMap();
  MB.zones.blockers.push((box) => {
    const out = [];
    for (const s of D.list(Rail.SEGS)) {
      if (s.grade === 'street' || Rail.buried(s)) continue;
      const g = Rail.geo(s), b = g.bbox;
      if (Rail.aerial(s)) {
        // only the towers' feet (and a terminal at each end of the line) take up ground
        if (box[2] < b[0] - 12 || box[0] > b[2] + 12 || box[3] < b[1] - 12 || box[1] > b[3] + 12) continue;
        const sq = (x, y, r) => out.push({ polygon: [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]] });
        for (const p of Rail.aerialSupports(s)) {
          if (p.kind !== 'terminal') sq(p.x, p.y, 3);
          else { const z = Rail.terminalSize(s, p); sq(p.x, p.y, Math.max(z.along, z.across) + 1.5); }
        }
        continue;
      }
      if (box[2] < b[0] - 5 || box[0] > b[2] + 5 || box[3] < b[1] - 5 || box[1] > b[3] + 5) continue;
      let buf = railBuf.get(g);
      if (!buf) railBuf.set(g, (buf = P.buffer(g.poly, 4.5)));
      out.push(...buf);
    }
    return out;
  });
  // Track that moves or goes frees the ground it was on: the box covers where it was as well as
  // where it is. Nodes removed in the same edit (a dead end deleted with its track) are remembered.
  const goneNodes = new Map();
  D.on('op', (op) => {
    if (op.path === Rail.NODES && op.t === 'rem') goneNodes.set(op.obj.id, op.obj);
  });
  D.on('change', () => goneNodes.clear());
  const at = (id) => Rail.node(id) || goneNodes.get(id);
  const grow = (box, pts) => {
    for (const p of pts) box = box ? [Math.min(box[0], p[0] - 8), Math.min(box[1], p[1] - 8), Math.max(box[2], p[0] + 8), Math.max(box[3], p[1] + 8)] : [p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8];
    return box;
  };
  const segPts = (s) => [s.from, s.to].map(at).filter(Boolean).map((n) => [n.x, n.y]).concat(s.curve || []);
  MB.zones.dirtyBoxFns.push((op) => {
    if (op.path === Rail.SEGS) {
      let box = null;
      if (op.t !== 'upd') box = grow(box, segPts(op.obj));
      else {
        const cur = Rail.seg(op.id);
        if (cur) box = grow(grow(box, segPts(cur)), segPts(Object.assign({}, cur, op.before)));
      }
      return box;
    }
    if (op.path === Rail.NODES && op.t === 'upd') {
      const n = Rail.node(op.id);
      if (!n) return null;
      let box = grow(null, [[n.x, n.y], [op.before.x != null ? op.before.x : n.x, op.before.y != null ? op.before.y : n.y]]);
      for (const s of Rail.segsAt(op.id)) box = grow(box, Rail.geo(s).poly);
      return box;
    }
    return null;
  });

  // ---- where rail meets road ----------------------------------------------------------------
  // Derived, never stored: level crossing, bridge (the track far enough over the road) or underpass
  // (the road far enough over the track), from the two heights there. A tunnel has none.

  let crossings = null;
  D.on('load', () => (crossings = null));
  D.on('op', (op) => {
    // only the geometry of either network moves a crossing (not markings, lanes or stations)
    if (op.path === R.NODES || op.path === R.SEGS || op.path === R.TYPES || op.path === Rail.NODES || op.path === Rail.SEGS) crossings = null;
  });
  Rail.crossings = function () {
    if (crossings) return crossings;
    crossings = [];
    for (const rs of D.list(Rail.SEGS)) {
      if (Rail.buried(rs) || Rail.aerial(rs)) continue; // (an aerial line passes over)
      const rg = Rail.geo(rs), Lv = Lvl();
      for (const s of D.list(R.SEGS)) {
        const g = R.geo(s);
        if (!G.boxOverlap(rg.bbox, g.bbox)) continue;
        for (let i = 0; i < rg.poly.length - 1; i++) {
          for (let j = 0; j < g.poly.length - 1; j++) {
            const x = G.segInt(rg.poly[i], rg.poly[i + 1], g.poly[j], g.poly[j + 1]);
            if (!x) continue;
            if (rs.grade === 'street') continue; // street-running track shares the road
            let kind = 'level';
            if (Lv && MB.terrain && (Lv.leveled(rs, Rail) || Lv.leveled(s))) {
              const sr = rg.cum[i] + Math.hypot(x.x - rg.poly[i][0], x.y - rg.poly[i][1]), sd = g.cum[j] + Math.hypot(x.x - g.poly[j][0], x.y - g.poly[j][1]);
              if (Rail.gradeAt(rs, sr) === 'underground') continue;
              const d = Lv.zAlong(rs, sr, Rail) - Lv.zAlong(s, sd);
              kind = d >= Lv.RAIL_CLEAR ? 'bridge' : d <= -Lv.CLEAR ? 'underpass' : 'level';
            }
            crossings.push({ x: x.x, y: x.y, kind, rail: rs.id, road: s.id });
          }
        }
      }
    }
    return crossings;
  };

  // ---- drawing -----------------------------------------------------------------------------

  // Paint rail items [{poly, type, grade, color}].
  Rail.paint = function (ctx, items, alpha) {
    const z = V.cam.zoom;
    V.worldSpace(ctx);
    ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    const stroke = (list, width, color, dash, cap) => {
      if (!list.length) return;
      ctx.beginPath();
      for (const it of list) V.tracePoly(ctx, it.poly);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash || []);
      ctx.lineCap = cap || 'round';
      ctx.stroke();
    };
    const px = (n) => n / z;
    for (const it of items) {
      const w = Math.max(it.type.width, px(3));
      const one = [it];
      if (it.grade === 'underground') {
        stroke(one, Math.max(w * 0.7, px(2.5)), it.color, [px(9), px(6)], 'butt');
        continue;
      }
      if (it.grade === 'aerial') {
        // the two cables, thin, with a dash of cabins along them
        stroke(one, Math.max(px(3.5), it.type.width * 0.5), '#15171a');
        stroke(one, Math.max(px(1.6), it.type.width * 0.25), it.color);
        stroke(one, Math.max(px(3), it.type.width * 0.4), it.color, [px(2), px(16)], 'butt');
        continue;
      }
      if (it.grade === 'elevated') stroke(one, w + Math.max(3, px(5)), '#aab0b8'); // viaduct deck
      else if (it.grade === 'trench') stroke(one, w + Math.max(4, px(6)), '#101214'); // cutting
      stroke(one, w + px(2.5), '#15171a');
      stroke(one, w, it.color);
      if (it.grade === 'street') stroke(one, w * 0.45, '#3b3f45');
      else if (z >= 0.8) stroke(one, w * 0.72, 'rgba(20,22,26,0.55)', [0.5, 1.6], 'butt'); // sleepers
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    V.screenSpace(ctx);
  };

  V.addLayer({
    id: 'rail', name: 'Rail', order: 70,
    draw(ctx) {
      const b = V.bounds(), z = V.cam.zoom;
      const items = [];
      for (const s of D.list(Rail.SEGS)) {
        const g = Rail.geo(s);
        if (!G.boxOverlap(G.bbox(g.poly, 6), b)) continue;
        const type = Rail.type(s.railType), color = Rail.colorOf(s);
        for (const pc of Rail.pieces(s)) items.push({ poly: pc.poly, type, grade: pc.grade, color });
      }
      // lowest first, so elevated track draws over surface track
      const rank = { underground: 0, trench: 1, surface: 2, street: 2, elevated: 3, aerial: 4 };
      items.sort((p, q) => rank[p.grade] - rank[q.grade]);
      Rail.paint(ctx, items);
      if (z >= 0.5 && V.layer('roads').visible) {
        for (const c of Rail.crossings()) {
          if (c.x < b[0] || c.x > b[2] || c.y < b[1] || c.y > b[3]) continue;
          const [sx, sy] = V.w2s(c.x, c.y);
          if (c.kind === 'level') {
            ctx.beginPath();
            ctx.arc(sx, sy, 7, 0, Math.PI * 2);
            ctx.fillStyle = '#f4f4f4';
            ctx.fill();
            ctx.strokeStyle = '#d6453a';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(sx - 3.5, sy - 3.5);
            ctx.lineTo(sx + 3.5, sy + 3.5);
            ctx.moveTo(sx + 3.5, sy - 3.5);
            ctx.lineTo(sx - 3.5, sy + 3.5);
            ctx.strokeStyle = '#14161a';
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.rect(sx - 7, sy - 7, 14, 14);
            ctx.strokeStyle = c.kind === 'bridge' ? '#d9dde3' : '#e0b84a';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 2]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }
      for (const st of D.list(STATIONS)) drawStation(ctx, st, null);
    },
  });

  function drawStation(ctx, st, ring) {
    const p = Rail.stationPos(st);
    if (!p) return;
    const z = V.cam.zoom;
    const seg = Rail.seg(st.segment);
    const [sx, sy] = V.w2s(p.x, p.y);
    const a = -Math.atan2(p.ty, p.tx);
    const len = Math.max(16, Math.min(60 * z, 90)), wid = Math.max(9, Math.min(9 * z, 22));
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.roundRect(-len / 2, -wid / 2, len, wid, wid / 2);
    ctx.fillStyle = st.kind === 'underground' ? '#22262b' : '#f1f2f4';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ring || Rail.colorOf(seg);
    if (st.kind === 'underground') ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (st.kind === 'elevated') {
      ctx.strokeStyle = '#8b9099';
      ctx.lineWidth = 1;
      ctx.strokeRect(-len / 2 - 3, -wid / 2 - 3, len + 6, wid + 6);
    }
    ctx.restore();
    if (st.kind === 'underground') {
      // headhouse: the entrance building on the surface, set to one side of the track
      const hx = sx + (-p.ty) * (wid / 2 + 9), hy = sy - p.tx * (wid / 2 + 9);
      ctx.fillStyle = '#f1f2f4';
      ctx.strokeStyle = Rail.colorOf(seg);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(hx - 5, hy - 5, 10, 10);
      ctx.fill();
      ctx.stroke();
    }
    if (z > 0.2) {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(16,18,20,0.9)';
      ctx.strokeText(st.name, sx, sy + wid / 2 + 16);
      ctx.fillStyle = '#fff';
      ctx.fillText(st.name, sx, sy + wid / 2 + 16);
    }
  }

  // ---- lines -------------------------------------------------------------------------------

  const PALETTE = ['#1f4fa0', '#d6453a', '#e08a2c', '#2e9a57', '#8a4fc7', '#8b6b4a', '#c7458f', '#3aa7b8'];
  Rail.editLine = function (line) {
    const name = h('input', { type: 'text', class: 'grow', value: line ? line.name : '', placeholder: 'e.g. Blue Line' });
    const color = h('input', { type: 'color', value: line ? line.color : PALETTE[D.list(LINES).length % PALETTE.length] });
    const save = () => {
      const n = name.value.trim();
      if (!n) return name.focus();
      m.close();
      if (line) D.transact('Edit rail line', () => D.update(LINES, line.id, { name: n, color: color.value }));
      else {
        const id = D.uid('ln', LINES);
        D.transact('Add rail line', () => D.add(LINES, { id, name: n, color: color.value }));
        T.opts.railLine = id;
        T.saveOpts();
      }
    };
    name.addEventListener('keydown', (e) => e.key === 'Enter' && save());
    const buttons = [h('button', { class: 'btn', onclick: () => m.close() }, 'Cancel'), h('button', { class: 'btn primary', onclick: save }, line ? 'Save' : 'Add line')];
    if (line) {
      buttons.unshift(h('button', { class: 'btn danger', onclick: () => {
        m.close();
        D.transact('Delete rail line', () => D.remove(LINES, line.id)); // its track stays, unassigned
        MB.bus.emit('tool');
      } }, 'Delete line'));
    }
    const m = MB.ui.modal({ title: line ? 'Rail line' : 'New rail line', body: h('div', { class: 'row' }, h('label', null, 'Name'), name, color), buttons });
  };

  // ---- selectable kinds --------------------------------------------------------------------

  T.graphKinds(Rail, {
    layer: 'rail', order: 70,
    width: (s) => Rail.type(s.railType).width,
    inspectSegs(segs) {
      const ui = MB.ui;
      const one = (key) => (new Set(segs.map((s) => s[key])).size === 1 ? segs[0][key] : undefined);
      const type = one('railType') ? Rail.type(one('railType')) : null;
      const upd = (label, patch) => D.transact(label, () => segs.forEach((s) => D.update(Rail.SEGS, s.id, patch)));
      const grades = type ? type.grades : Object.keys(Rail.GRADES);
      const street = grades.includes('street');
      const presets = grades.filter((g) => Rail.PRESETS[g]).map((g) => [Rail.GRADES[g].name + ' (' + MB.levels.text(Rail.PRESETS[g]) + ')', Rail.PRESETS[g]]);
      const running = new Set(segs.map((s) => (s.grade === 'street' ? 'street' : 'surface')));
      return [
        ui.title(segs.length === 1 ? 'Rail track' : segs.length + ' rail tracks'),
        ui.field('Type', ui.select(one('railType') || '', [...(type ? [] : [['', 'Mixed']]), ...Rail.TYPES.map((t) => [t.id, t.name])], (v) => {
          if (!v) return;
          const t = Rail.type(v);
          D.transact('Change rail type', () => segs.forEach((s) => D.update(Rail.SEGS, s.id, { railType: v, grade: t.aerial ? 'aerial' : s.grade === 'street' && t.grades.includes('street') ? 'street' : 'surface' })));
        })),
        street ? ui.field('Runs', ui.select(running.size === 1 ? [...running][0] : '', [...(running.size === 1 ? [] : [['', 'Mixed']]), ['surface', 'On its own track'], ['street', 'Along the street']], (v) => v && upd('Change how the track runs', { grade: v }))) : null,
        // (in the street: set in paving, or in the grass of a wide median: New Orleans' neutral ground)
        street && segs.every((s) => s.grade === 'street') ? ui.field('Track bed', ui.select(one('trackbed') === undefined ? '?' : one('trackbed') || '', [...(one('trackbed') === undefined ? [['?', 'Mixed']] : []), ['', 'By the road (grass down a wide median)'], ['grass', 'Grass'], ['paved', 'Paved']], (v) => v !== '?' && upd('Change the track bed', { trackbed: v || null }))) : null,
        ui.field('Line', ui.select(one('line') === undefined ? '?' : one('line') || '', [...(one('line') === undefined ? [['?', 'Mixed']] : []), ['', 'No line'], ...D.list(LINES).map((l) => [l.id, l.name])], (v) => v !== '?' && upd('Assign line', { line: v || null }))),
        ui.readout('Length', U.fmtLen(segs.reduce((a, s) => a + Rail.geo(s).len, 0))),
        ...(segs.every((s) => s.grade === 'street' || Rail.aerial(s)) ? [] : MB.levels.segFields(segs.filter((s) => s.grade !== 'street' && !Rail.aerial(s)), Rail, presets)),
        segs.some((s) => Rail.aerial(s)) ? ui.note('An aerial line rides a cable on towers over whatever is below. Lots keep clear of its towers and its terminals; a station on it is drawn as a terminal.') : null,
        ui.actions([
          h('button', { class: 'btn', onclick: () => D.transact('Reverse track', () => segs.forEach((s) => Rail.reverse(s))) }, 'Reverse direction'),
          segs.some((s) => s.curve && s.curve.length) ? h('button', { class: 'btn', onclick: () => upd('Straighten track', { curve: [] }) }, 'Straighten') : null,
          ui.deleteBtn(),
        ]),
      ];
    },
    inspectNode(n) {
      const ui = MB.ui;
      const set = (k) => (v) => v != null && D.transact('Move rail node', () => D.update(Rail.NODES, n.id, { [k]: U.r2(v) }));
      return [
        ui.title(Rail.segsAt(n.id).length > 2 ? 'Rail junction' : 'Rail node'),
        ui.field('X (east, m)', ui.num(n.x, { step: 1 }, set('x'))),
        ui.field('Y (north, m)', ui.num(n.y, { step: 1 }, set('y'))),
        ...MB.levels.nodeFields(n, Rail),
        ui.actions([ui.deleteBtn()]),
      ];
    },
  });

  MB.kinds.add({
    path: STATIONS, layer: 'rail', order: 72,
    pick(ev) {
      for (const st of D.list(STATIONS)) {
        const p = Rail.stationPos(st);
        if (!p) continue;
        const [sx, sy] = V.w2s(p.x, p.y);
        if (Math.hypot(sx - ev.sx, sy - ev.sy) <= Math.max(12, 20 * V.cam.zoom)) return st;
      }
      return null;
    },
    highlight: (ctx, st, color) => drawStation(ctx, st, color === T.COLOR.sel ? V.COLORS.accent : color === T.COLOR.danger ? V.COLORS.danger : '#fff'),
    inBox: (b) => D.list(STATIONS).filter((st) => { const p = Rail.stationPos(st); return p && p.x >= b[0] && p.x <= b[2] && p.y >= b[1] && p.y <= b[3]; }),
    // Dragging slides a station along the track (and onto another track if dropped there).
    mover(items) {
      return {
        apply(dx, dy, ev) {
          if (items.length !== 1) return;
          const hit = Rail.hitSegment(ev.x, ev.y, 30 / V.cam.zoom, false);
          if (hit) D.update(STATIONS, items[0].id, { segment: hit.seg.id, at: Math.round((hit.s / (Rail.geo(hit.seg).len || 1)) * 1000) / 1000 });
        },
      };
    },
    remove: (st) => D.remove(STATIONS, st.id),
    inspect(objs) {
      const ui = MB.ui;
      if (objs.length > 1) return [ui.title(objs.length + ' stations'), ui.actions([ui.deleteBtn()])];
      const st = objs[0], seg = Rail.seg(st.segment);
      const upd = (patch) => D.transact('Edit station', () => D.update(STATIONS, st.id, patch));
      const line = seg && Rail.line(seg.line);
      return [
        ui.title('Station'),
        ui.field('Name', ui.text(st.name, (v) => upd({ name: v || st.name }), { id: 'station-name' })),
        ui.field('Kind', ui.select(st.kind, [['surface', 'Surface'], ['elevated', 'Elevated'], ['underground', 'Underground (with headhouse)']], (v) => upd({ kind: v }))),
        ui.readout('Line', line ? line.name : 'No line'),
        ui.actions([ui.deleteBtn()]),
        ui.note('Every station is exported as a point of interest. Drag it to slide it along the track.'),
      ];
    },
  });

  // ---- Rail tool ---------------------------------------------------------------------------

  T.defOpts({ railType: 'commuter', railGrade: 'surface', railLine: null });
  const curType = () => Rail.type(T.opts.railType);
  // 'street' or 'surface': the old grade chips other than these set the height instead (railTool.level)
  const curGrade = () => (T.opts.railGrade === 'street' && curType().grades.includes('street') ? 'street' : curType().grades.includes('surface') ? 'surface' : curType().grades[0]);
  let railTool = null;
  const curLine = () => Rail.line(T.opts.railLine);

  T.register((railTool = T.makePathTool({
    id: 'rail', name: 'Rail', key: 'l', group: 'build', graph: Rail, layer: 'rail', minLength: 4,
    icon: '<path d="M8 3L6 21M16 3l2 18M7.500 7h9M7 12h10M6.500 17h11"/>',
    hintStart: 'Click to start track · 1 straight · 2 curve · pick the type, height and line below · Alt ignores snapping',
    props: () => ({ railType: curType().id, grade: curGrade(), line: curLine() ? curLine().id : null }),
    levels: true, maxGrade: 0.03, levelChips: true,
    // Only track of the same type (and both street-running or both not) forms a junction; other
    // track just crosses. Track far enough above or below passes over or under (levels.js).
    crosses: (s) => s.railType === curType().id && (s.grade === 'street') === (curGrade() === 'street'),
    // Street-running track rides along roads: free points stick to the road centerline.
    freeSnap(ev, snap) {
      if (curGrade() !== 'street' || !T.opts.snap || ev.alt) return snap;
      const z = V.cam.zoom;
      const n = R.hitNode(ev.x, ev.y, 12 / z);
      if (n) return { kind: 'free', x: n.x, y: n.y };
      const s = R.hitSegment(ev.x, ev.y, 10 / z, true);
      return s ? { kind: 'free', x: U.r2(s.x), y: U.r2(s.y) } : snap;
    },
    ghost(ctx, poly) {
      Rail.paint(ctx, [{ poly, type: curType(), grade: curGrade(), color: curLine() ? curLine().color : curType().color }], 0.7);
    },
    subbar() {
      const ui = MB.ui;
      const setType = (t) => {
        T.opts.railType = t.id;
        if (!t.grades.includes(T.opts.railGrade)) T.opts.railGrade = t.grades[0];
        T.saveOpts();
      };
      const line = curLine();
      const lineSel = ui.select(line ? line.id : '', [['', 'No line'], ...D.list(LINES).map((l) => [l.id, l.name])], (v) => ((T.opts.railLine = v || null), T.saveOpts()));
      return [
        ui.group(Rail.TYPES.map((t) => ui.chip([ui.swatch(t.color), t.name], curType().id === t.id, t.name, () => setType(t)))),
        ui.group(curType().grades.map((g) => {
          const z = Rail.PRESETS[g], lvl = railTool ? railTool.level || 0 : 0;
          const on = g === 'street' ? curGrade() === 'street' : curGrade() !== 'street' && lvl === (z || 0);
          const tip = g === 'street' ? 'Track along the street, sharing the road' : g === 'surface' ? 'Track on the ground' : Rail.GRADES[g].name + ': the next points go ' + MB.levels.text(z) + ' (Page Up / Page Down to adjust)';
          return ui.chip(Rail.GRADES[g].name, on, tip, () => {
            T.opts.railGrade = g === 'street' ? 'street' : 'surface';
            if (railTool) railTool.level = z || 0;
            T.saveOpts(); // (refreshes the chips)
            MB.bus.emit('hint');
          });
        })),
        ui.group(line ? ui.swatch(line.color) : null, lineSel,
          line ? h('button', { class: 'chip', onclick: () => Rail.editLine(line) }, 'Edit') : null,
          h('button', { class: 'chip', onclick: () => Rail.editLine(null) }, '+ Line')),
        ui.modeChips(),
        ui.group(ui.snapChips()[0]),
      ];
    },
  })));

  // ---- Station placer ----------------------------------------------------------------------

  T.register({
    id: 'station', name: 'Station', key: 'n', cursor: 'crosshair', group: 'build',
    icon: '<rect x="4" y="9" width="16" height="7" rx="3.500"/><path d="M2 12.500h2M20 12.500h2M9 12.500h6"/>',
    hint: 'Click on a rail track to place a station, then name it in the inspector',
    hover: null,
    pick: (ev) => (V.editable('rail') ? Rail.hitSegment(ev.x, ev.y, 24 / V.cam.zoom, false) : null),
    onMove(ev) {
      this.hover = this.pick(ev);
    },
    onDown(ev) {
      if (!V.editable('rail')) return MB.ui.toast('The Rail layer is hidden or locked.');
      const hit = this.pick(ev);
      if (!hit) return MB.ui.toast('Stations go on a rail track: click a track.');
      const g = Rail.gradeAt(hit.seg, hit.s), kind = g === 'underground' ? 'underground' : g === 'elevated' ? 'elevated' : 'surface';
      const st = { id: D.uid('st', STATIONS), name: 'Station ' + (D.list(STATIONS).length + 1), segment: hit.seg.id, at: Math.round((hit.s / (Rail.geo(hit.seg).len || 1)) * 1000) / 1000, kind };
      D.transact('Add station', () => D.add(STATIONS, st));
      MB.sel.only(MB.sel.key(STATIONS, st.id));
      setTimeout(() => {
        const inp = document.getElementById('station-name');
        if (inp) {
          inp.focus();
          inp.select();
        }
      }, 80);
    },
    deactivate() {
      this.hover = null;
    },
    draw(ctx) {
      for (const it of MB.sel.items()) MB.kinds.byPath[it.path].highlight(ctx, it.obj, T.COLOR.sel);
      if (this.hover && V.mouse.inside) T.drawSnap(ctx, { kind: 'seg', x: this.hover.x, y: this.hover.y });
    },
  });
})();
