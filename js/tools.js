// Map Editor tool framework plus the general tools (select, bulldoze, measure, reference cards).
//
// A tool is an object with optional handlers: onDown/onMove/onUp/onDbl(ev), onCancel(),
// onKey(e) -> true if handled, draw(ctx), hint, subbar() -> elements, inspector() -> elements.
//
// A "kind" describes one sort of selectable map object (road segment, park, station...) so the
// select and bulldoze tools work on every layer the same way:
//   {path, layer, order, group?, pick(ev) -> obj, highlight(ctx, obj, color), inBox(box) -> [obj],
//    mover(items) -> {apply(dx, dy, ev), finish(), draw(ctx)}, handles(obj) -> [{x, y, virtual, set(x, y), dbl()}],
//    remove(obj), inspect(objs) -> elements}
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads, V = MB.view, Ref = MB.ref;

  const T = (MB.tools = {
    list: [], byId: {}, current: null,
    opts: { roadType: 'residential-street', roadMode: 'straight', snap: true, snapGrid: false, snapAngle: false },
  });
  try {
    Object.assign(T.opts, JSON.parse(localStorage.getItem('mb.toolopts') || '{}'));
  } catch (e) {}
  T.saveOpts = function () {
    try {
      localStorage.setItem('mb.toolopts', JSON.stringify(T.opts));
    } catch (e) {}
    MB.bus.emit('tool');
  };
  // Tool options a module needs, without overwriting values restored from the last session.
  T.defOpts = function (o) {
    for (const k in o) if (!(k in T.opts)) T.opts[k] = o[k];
  };
  T.register = function (tool) {
    T.list.push(tool);
    T.byId[tool.id] = tool;
  };
  T.set = function (id) {
    const next = T.byId[id];
    if (!next || next === T.current) return;
    if (T.current && T.current.deactivate) T.current.deactivate();
    if (next.id !== 'select' && MB.sel) MB.sel.clear(); // other tools start with a clean inspector
    T.current = next;
    if (next.activate) next.activate();
    V.canvas.style.cursor = next.cursor || 'default';
    MB.bus.emit('tool');
  };

  // ---- kinds -------------------------------------------------------------------------------

  const K = (MB.kinds = {
    list: [], byPath: {},
    add(h) {
      K.list.push(h);
      K.byPath[h.path] = h;
      K.list.sort((a, b) => b.order - a.order); // highest order is picked first (drawn on top)
    },
    pick(ev) {
      for (const h of K.list) {
        if (!V.editable(h.layer)) continue;
        const obj = h.pick(ev);
        if (obj) return { h, obj, key: h.path + '|' + obj.id };
      }
      return null;
    },
  });

  // ---- selection ---------------------------------------------------------------------------

  const Sel = (MB.sel = {
    set: new Set(), // keys: 'collection.path|id'
    has: (k) => Sel.set.has(k),
    key: (path, id) => path + '|' + id,
    clear() {
      if (Sel.set.size) {
        Sel.set.clear();
        MB.bus.emit('sel');
      }
    },
    only(k) {
      Sel.set.clear();
      Sel.set.add(k);
      MB.bus.emit('sel');
    },
    toggle(k) {
      if (!Sel.set.delete(k)) Sel.set.add(k);
      MB.bus.emit('sel');
    },
    setAll(keys) {
      Sel.set = new Set(keys);
      MB.bus.emit('sel');
    },
    items() {
      const out = [];
      for (const k of Sel.set) {
        const i = k.indexOf('|');
        const path = k.slice(0, i), id = k.slice(i + 1);
        const obj = D.get(path, id);
        if (obj) out.push({ path, id, obj });
      }
      return out;
    },
    of: (path) => Sel.items().filter((i) => i.path === path).map((i) => i.obj),
    segs: () => Sel.of(R.SEGS),
    nodes: () => Sel.of(R.NODES),
  });
  // Drop selected things that no longer exist (after delete, undo, or loading another world).
  D.on('change', () => {
    let changed = false;
    for (const k of Sel.set) {
      const i = k.indexOf('|');
      if (!D.get(k.slice(0, i), k.slice(i + 1))) {
        Sel.set.delete(k);
        changed = true;
      }
    }
    if (Ref.selectedId && !D.get(Ref.CARDS, Ref.selectedId)) {
      Ref.selectedId = null;
      changed = true;
    }
    if (changed) MB.bus.emit('sel');
  });

  // Deleting roads that have lots or buildings fronting them asks what to do with those first.
  // Resolves to false (cancelled) or a function to run inside the delete transaction.
  T.confirmRoadRemoval = async function (objs) {
    const segIds = new Set();
    for (const o of objs) {
      if (o.path === R.SEGS) segIds.add(o.id);
      else if (o.path === R.NODES) for (const s of R.segsAt(o.id)) segIds.add(s.id);
    }
    const none = () => {};
    if (!segIds.size || !MB.buildings) return none;
    const fr = MB.buildings.frontage([...segIds]);
    if (!fr.lots.length) return none;
    const choice = await MB.ui.confirm('Delete road', `${fr.lots.length} lot${fr.lots.length > 1 ? 's' : ''} and ${fr.buildings} building${fr.buildings === 1 ? '' : 's'} front this road. Delete them too, or keep them as orphaned lots (flagged so you can find them)? Undo covers either choice.`, [
      { label: 'Cancel', value: null },
      { label: 'Keep them (flagged)', value: 'keep' },
      { label: 'Delete them too', value: 'delete', class: 'danger' },
    ]);
    if (!choice) return false;
    return choice === 'keep' ? () => MB.buildings.keepFrontage([...segIds]) : none;
  };

  T.deleteSelection = async function () {
    const items = Sel.items();
    if (!items.length) return;
    const before = await T.confirmRoadRemoval(items);
    if (before === false) return;
    D.transact('Delete', () => {
      before();
      for (const it of items) if (D.get(it.path, it.id)) K.byPath[it.path].remove(it.obj);
    });
    Sel.clear();
  };

  // ---- snapping ----------------------------------------------------------------------------

  const NODE_PX = 12, SEG_PX = 10;

  // Where a path end would land for a cursor position: an existing node, a point on an existing
  // segment, or free ground. `from` (a point) enables angle snapping relative to it.
  T.snap = function (ev, from, exclude, graph, layer) {
    graph = graph || R;
    const z = V.cam.zoom;
    const on = T.opts.snap && !ev.alt && V.editable(layer || 'roads');
    if (on) {
      const n = graph.hitNode(ev.x, ev.y, NODE_PX / z, exclude && exclude.nodes);
      if (n) return { kind: 'node', id: n.id, x: n.x, y: n.y };
      const s = graph.hitSegment(ev.x, ev.y, SEG_PX / z, false, exclude && exclude.segs);
      if (s) return { kind: 'seg', id: s.seg.id, x: s.x, y: s.y };
    }
    let x = ev.x, y = ev.y;
    if (on && T.opts.snapAngle && from) {
      const step = Math.PI / 12;
      const a = Math.round(Math.atan2(y - from.y, x - from.x) / step) * step;
      const l = Math.hypot(x - from.x, y - from.y);
      x = from.x + Math.cos(a) * l;
      y = from.y + Math.sin(a) * l;
    } else if (on && T.opts.snapGrid) {
      const g = V.gridStep || 1;
      x = Math.round(x / g) * g;
      y = Math.round(y / g) * g;
    }
    return { kind: 'free', x: U.r2(x), y: U.r2(y) };
  };

  T.drawSnap = function (ctx, snap, color) {
    const [sx, sy] = V.w2s(snap.x, snap.y);
    ctx.lineWidth = 2;
    ctx.strokeStyle = color || V.COLORS.accent;
    ctx.fillStyle = 'rgba(76,194,255,0.25)';
    ctx.beginPath();
    if (snap.kind === 'node') {
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (snap.kind === 'seg') {
      ctx.rect(sx - 6, sy - 6, 12, 12);
      ctx.fill();
    } else ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.stroke();
  };

  T.drawNodes = function (ctx, graph, layer) {
    if (V.cam.zoom < 0.45 || !V.layer(layer).visible) return;
    const b = V.bounds();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    for (const n of D.list(graph.NODES)) {
      if (n.x < b[0] || n.x > b[2] || n.y < b[1] || n.y > b[3]) continue;
      const [sx, sy] = V.w2s(n.x, n.y);
      ctx.moveTo(sx + 2.5, sy);
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    }
    ctx.fill();
  };

  // Stroke a world-space polyline at a width in meters plus some pixels.
  T.strokePoly = function (ctx, poly, color, widthM, extraPx, closed) {
    V.worldSpace(ctx);
    ctx.beginPath();
    V.tracePoly(ctx, poly);
    if (closed) ctx.closePath();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(widthM, 3 / V.cam.zoom) + (extraPx || 0) / V.cam.zoom;
    ctx.stroke();
    V.screenSpace(ctx);
  };
  T.COLOR = { sel: 'rgba(76,194,255,0.55)', hover: 'rgba(255,255,255,0.2)', danger: 'rgba(255,93,93,0.65)' };

  // Two kinds (segments and nodes) for a graph, sharing one mover so nodes are never moved twice.
  // o: {layer, order, width(seg), inspectSegs(segs), inspectNode(node), removeSeg?(seg)}
  T.graphKinds = function (graph, o) {
    const mover = (items) => {
      const ids = new Set();
      for (const it of items) {
        if (it.path === graph.NODES) ids.add(it.id);
        else {
          ids.add(it.obj.from);
          ids.add(it.obj.to);
        }
      }
      for (const id of [...ids]) if (graph.node(id).roundabout) ids.delete(id); // a ring moves only with its roundabout
      const nodes = [...ids].map((id) => ({ id, x: graph.node(id).x, y: graph.node(id).y }));
      // Curves ride along only when both ends move; a curve with one moving end keeps its handle.
      const curves = D.list(graph.SEGS).filter((s) => s.curve && s.curve.length && ids.has(s.from) && ids.has(s.to)).map((s) => ({ id: s.id, curve: U.clone(s.curve) }));
      const allSegs = new Set(D.list(graph.SEGS).map((s) => s.id));
      let mergeInto = null;
      return {
        apply(dx, dy, ev) {
          mergeInto = null;
          if (nodes.length === 1 && items.length === 1) {
            // A single dragged node snaps onto other nodes (dropping it there joins the paths).
            const snap = T.snap(ev, null, { nodes: ids, segs: allSegs }, graph, o.layer);
            dx = snap.x - nodes[0].x;
            dy = snap.y - nodes[0].y;
            if (snap.kind === 'node') mergeInto = snap.id;
          }
          for (const n of nodes) D.update(graph.NODES, n.id, { x: U.r2(n.x + dx), y: U.r2(n.y + dy) });
          for (const c of curves) D.update(graph.SEGS, c.id, { curve: c.curve.map((p) => [U.r2(p[0] + dx), U.r2(p[1] + dy)]) });
        },
        finish() {
          if (mergeInto && graph.node(mergeInto)) {
            graph.mergeNodes(mergeInto, nodes[0].id);
            return [Sel.key(graph.NODES, mergeInto)];
          }
        },
        draw(ctx) {
          if (mergeInto && graph.node(mergeInto)) T.drawSnap(ctx, { kind: 'node', x: graph.node(mergeInto).x, y: graph.node(mergeInto).y });
        },
      };
    };
    const group = { id: graph.name, mover };
    K.add({
      path: graph.NODES, layer: o.layer, order: o.order + 1, group, isNode: true,
      pick: (ev) => graph.hitNode(ev.x, ev.y, 9 / V.cam.zoom),
      highlight(ctx, n, color) {
        const [sx, sy] = V.w2s(n.x, n.y);
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.fillStyle = color === T.COLOR.sel ? V.COLORS.accent : color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
        if (color === T.COLOR.danger) for (const s of graph.segsAt(n.id)) T.strokePoly(ctx, graph.geo(s).poly, color, o.width(s), 6);
      },
      inBox: (b) => D.list(graph.NODES).filter((n) => n.x >= b[0] && n.x <= b[2] && n.y >= b[1] && n.y <= b[3]),
      remove: (n) => {
        const rb = n.roundabout && MB.roundabouts && MB.roundabouts.get(n.roundabout);
        if (rb) return MB.roundabouts.dissolve(rb); // removing part of a ring leaves a plain intersection
        for (const s of graph.segsAt(n.id).slice()) (o.removeSeg || ((x) => graph.deleteSegment(x.id)))(s);
        if (graph.node(n.id)) D.remove(graph.NODES, n.id);
      },
      inspect: (objs) => (objs.length === 1 ? o.inspectNode(objs[0]) : null),
    });
    K.add({
      path: graph.SEGS, layer: o.layer, order: o.order, group,
      pick(ev) {
        const s = graph.hitSegment(ev.x, ev.y, 5 / V.cam.zoom, true);
        return s ? s.seg : null;
      },
      highlight: (ctx, s, color) => T.strokePoly(ctx, graph.geo(s).poly, color, o.width(s), color === T.COLOR.hover ? 4 : 6),
      inBox(b) {
        const inside = (id) => {
          const n = graph.node(id);
          return n.x >= b[0] && n.x <= b[2] && n.y >= b[1] && n.y <= b[3];
        };
        return D.list(graph.SEGS).filter((s) => inside(s.from) && inside(s.to));
      },
      // Curve handle: the control point, or the midpoint of a straight segment (drag to bend it).
      handles(s) {
        if (s.roundabout) return []; // a ring keeps its shape
        const set = (i) => (x, y) => {
          const curve = U.clone(s.curve || []);
          curve[i] = [U.r2(x), U.r2(y)];
          D.update(graph.SEGS, s.id, { curve });
        };
        const g = graph.geo(s);
        const m = G.polyAt(g.poly, g.cum, g.len / 2);
        if (s.curve && s.curve.length) {
          return s.curve.map((p, i) => ({ x: p[0], y: p[1], anchor: [m.x, m.y], set: set(i), dbl: () => D.transact('Straighten', () => D.update(graph.SEGS, s.id, { curve: [] })) }));
        }
        return [{ x: m.x, y: m.y, virtual: true, set: set(0) }];
      },
      remove: (s) => {
        const rb = s.roundabout && MB.roundabouts && MB.roundabouts.get(s.roundabout);
        if (rb) return MB.roundabouts.dissolve(rb);
        return o.removeSeg ? o.removeSeg(s) : graph.deleteSegment(s.id);
      },
      inspect: (objs) => o.inspectSegs(objs),
    });
  };

  // ---- Select / move -----------------------------------------------------------------------

  const selectTool = {
    id: 'select', name: 'Select / move', key: 'v', cursor: 'default', group: 'edit',
    icon: '<path d="M5 3l14 8-6 2-2 6z"/>',
    hint: 'Click anything to select · drag to move · Shift adds · drag empty ground to box-select · [ ] turn a selected piece · Delete removes',
    drag: null, hover: null,

    handles() {
      const items = Sel.items();
      if (items.length !== 1) return [];
      const h = K.byPath[items[0].path];
      return h.handles && V.editable(h.layer) ? h.handles(items[0].obj) : [];
    },
    pick(ev) {
      for (const h of this.handles()) {
        const [sx, sy] = V.w2s(h.x, h.y);
        if (Math.hypot(sx - ev.sx, sy - ev.sy) <= 8) return { handle: h };
      }
      return K.pick(ev);
    },
    onDown(ev) {
      const hit = this.pick(ev);
      if (hit && hit.handle) {
        this.drag = { kind: 'handle', h: hit.handle, moved: false, sx: ev.sx, sy: ev.sy };
      } else if (hit) {
        if (ev.shift) Sel.toggle(hit.key);
        else if (!Sel.has(hit.key)) Sel.only(hit.key);
        this.drag = { kind: 'move', x: ev.x, y: ev.y, sx: ev.sx, sy: ev.sy, moved: false };
      } else {
        if (!ev.shift) Sel.clear();
        this.drag = { kind: 'box', x0: ev.x, y0: ev.y, x1: ev.x, y1: ev.y, add: ev.shift };
      }
    },
    startMove(d) {
      // One mover per group of kinds (a graph's nodes and segments move together).
      const groups = new Map();
      for (const it of Sel.items()) {
        const h = K.byPath[it.path];
        if (!V.editable(h.layer)) continue;
        const g = h.group || { id: h.path, mover: h.mover };
        if (!g.mover) continue;
        if (!groups.has(g.id)) groups.set(g.id, { g, items: [] });
        groups.get(g.id).items.push(it);
      }
      D.begin('Move');
      d.movers = [...groups.values()].map(({ g, items }) => g.mover(items)).filter(Boolean);
    },
    onMove(ev) {
      const d = this.drag;
      if (!d) {
        const hit = this.pick(ev);
        this.hover = hit;
        V.canvas.style.cursor = hit ? (hit.handle ? 'grab' : 'move') : 'default';
        return;
      }
      if (d.kind === 'box') {
        d.x1 = ev.x;
        d.y1 = ev.y;
        return;
      }
      if (!d.moved) {
        if (Math.hypot(ev.sx - d.sx, ev.sy - d.sy) < 4) return;
        d.moved = true;
        if (d.kind === 'move') this.startMove(d);
        else D.begin('Edit shape');
      }
      if (d.kind === 'handle') d.h.set(ev.x, ev.y, ev);
      else for (const m of d.movers) m.apply(ev.x - d.x, ev.y - d.y, ev);
      MB.bus.emit('inspector-live');
    },
    onUp() {
      const d = this.drag;
      this.drag = null;
      if (!d) return;
      if (d.kind === 'box') {
        const box = [Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.max(d.x0, d.x1), Math.max(d.y0, d.y1)];
        if ((box[2] - box[0]) * V.cam.zoom < 4 && (box[3] - box[1]) * V.cam.zoom < 4) return;
        let found = [];
        for (const h of K.list) {
          if (!h.inBox || !V.editable(h.layer)) continue;
          for (const obj of h.inBox(box)) found.push({ h, key: Sel.key(h.path, obj.id) });
        }
        // Loose graph nodes are only box-selected when nothing else is inside the box.
        if (found.some((f) => !f.h.isNode)) found = found.filter((f) => !f.h.isNode);
        const keys = found.map((f) => f.key);
        Sel.setAll(d.add ? [...Sel.set, ...keys] : keys);
        return;
      }
      if (!d.moved) return;
      let reselect = null;
      if (d.kind === 'move') for (const m of d.movers) reselect = (m.finish && m.finish()) || reselect;
      D.commit();
      if (reselect) Sel.setAll(reselect);
    },
    onDbl(ev) {
      const hit = this.pick(ev);
      if (hit && hit.handle && hit.handle.dbl) hit.handle.dbl();
    },
    onCancel() {
      if (this.drag && this.drag.moved && D.inTx()) D.cancel();
      this.drag = null;
      Sel.clear();
    },
    onKey(e) {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        T.deleteSelection();
        return true;
      }
      if (e.key === 'Escape') {
        this.onCancel();
        return true;
      }
      if (e.key === '[' || e.key === ']' || e.key === '{' || e.key === '}') {
        // turn whatever in the selection can be turned
        const step = (e.shiftKey ? 5 : 15) * (e.key === ']' || e.key === '}' ? -1 : 1), by = new Map();
        for (const it of Sel.items()) {
          const h = K.byPath[it.path];
          if (!h.turn || !V.editable(h.layer)) continue;
          if (!by.has(h)) by.set(h, []);
          by.get(h).push(it.obj);
        }
        for (const [h, objs] of by) h.turn(objs, step);
        return by.size > 0;
      }
    },
    deactivate() {
      if (D.inTx()) D.cancel();
      this.drag = null;
    },
    subbar() {
      return [MB.ui.group(MB.ui.snapChips()[0])];
    },
    draw(ctx) {
      T.drawNodes(ctx, R, 'roads');
      if (MB.rail) T.drawNodes(ctx, MB.rail, 'rail');
      for (const it of Sel.items()) K.byPath[it.path].highlight(ctx, it.obj, T.COLOR.sel);
      const hov = this.hover;
      if (!this.drag && hov && hov.obj && !Sel.has(hov.key) && D.get(hov.h.path, hov.obj.id)) hov.h.highlight(ctx, hov.obj, T.COLOR.hover);
      V.screenSpace(ctx);
      for (const h of this.handles()) {
        const [sx, sy] = V.w2s(h.x, h.y);
        if (h.anchor) {
          const [mx, my] = V.w2s(h.anchor[0], h.anchor[1]);
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(sx, sy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.beginPath();
        ctx.rect(sx - 5, sy - 5, 10, 10);
        ctx.fillStyle = h.virtual ? 'rgba(255,255,255,0.35)' : '#fff';
        ctx.fill();
        ctx.strokeStyle = V.COLORS.accent;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const d = this.drag;
      if (d && d.kind === 'box') {
        const [ax, ay] = V.w2s(d.x0, d.y0), [bx, by] = V.w2s(d.x1, d.y1);
        ctx.fillStyle = 'rgba(76,194,255,0.12)';
        ctx.strokeStyle = V.COLORS.accent;
        ctx.lineWidth = 1;
        ctx.fillRect(ax, ay, bx - ax, by - ay);
        ctx.strokeRect(ax + 0.5, ay + 0.5, bx - ax, by - ay);
      }
      if (d && d.kind === 'move' && d.movers) for (const m of d.movers) if (m.draw) m.draw(ctx);
    },
  };

  // ---- Path tool factory (roads and rail are both drawn this way) --------------------------
  // o: {id, name, key, icon, group, graph, layer, hintStart, minLength, props(), nodeProps(),
  //     crosses(seg), ghost(ctx, poly, cum, len), freeSnap(ev, snap) -> snap, keys(e), subbar(), inspector(),
  //     levels (Page Up / Page Down set the height of the points placed next: levels.js)}
  T.makePathTool = function (o) {
    const graph = o.graph;
    const MIN = o.minLength || 2;
    const tool = {
      id: o.id, name: o.name, key: o.key, icon: o.icon, group: o.group, cursor: 'crosshair',
      start: null, ctrl: null, cur: null, level: 0,
      get hint() {
        if (!this.start) return o.hintStart + (o.levels ? ' · PgUp / PgDn raise or sink' + (this.level ? ' (now ' + Lv().text(this.level) + ')' : '') : '');
        if (T.opts.roadMode === 'curve' && !this.ctrl) return 'Click to set the direction the curve leaves in · right-click to step back';
        return 'Click to place it · it keeps going from there · right-click or Esc to finish';
      },
      snap(ev) {
        let s = T.snap(ev, this.ctrl || this.start, null, graph, o.layer);
        if (s.kind === 'free' && o.freeSnap) s = o.freeSnap(ev, s);
        return s;
      },
      onMove(ev) {
        this.cur = this.snap(ev);
      },
      onDown(ev) {
        if (!V.editable(o.layer)) return MB.ui.toast(`The ${V.layer(o.layer).name} layer is hidden or locked.`);
        const snap = this.snap(ev);
        this.cur = snap;
        if (!this.start) {
          this.start = snap;
        } else if (T.opts.roadMode === 'curve' && !this.ctrl) {
          this.ctrl = { x: snap.x, y: snap.y };
        } else {
          if (Math.hypot(snap.x - this.start.x, snap.y - this.start.y) < MIN) return;
          const start = this.start, ctrl = this.ctrl || (o.autoCtrl && o.autoCtrl(start, snap)) || null;
          let res = null;
          const lv = o.levels ? Lv() : null, level = this.level;
          D.transact('Draw ' + o.name.toLowerCase(), () => {
            res = graph.addPath(start, snap, ctrl, o.props(), lv ? {
              crosses: o.crosses, nodeProps: level ? { level } : null, splitProps: lv.splitProps(graph),
              passes: lv.passesFor(graph),
            } : { crosses: o.crosses, nodeProps: o.nodeProps && o.nodeProps() });
            if (res && o.afterAdd) o.afterAdd(res);
          });
          this.ctrl = null;
          if (res) {
            const n = graph.node(res.endNode);
            this.start = { kind: 'node', id: n.id, x: n.x, y: n.y };
          }
        }
        MB.bus.emit('hint');
      },
      onCancel() {
        if (this.ctrl) this.ctrl = null;
        else this.start = null;
        MB.bus.emit('hint');
      },
      onKey(e) {
        if (e.key === 'Escape') {
          this.start = this.ctrl = null;
          MB.bus.emit('hint');
          return true;
        }
        if (e.key === '1' || e.key === '2') {
          T.opts.roadMode = e.key === '1' ? 'straight' : 'curve';
          this.ctrl = null;
          T.saveOpts();
          return true;
        }
        if (o.levels && (e.key === 'PageUp' || e.key === 'PageDown')) {
          const step = e.shiftKey ? Lv().FINE : Lv().STEP;
          this.level = Lv().round(this.level + (e.key === 'PageUp' ? step : -step));
          MB.bus.emit('hint');
          if (o.levelChips) MB.bus.emit('tool'); // a subbar showing the height follows it
          return true;
        }
        return o.keys ? o.keys(e) : false;
      },
      activate() {
        this.start = this.ctrl = this.cur = null;
        this.level = 0;
      },
      deactivate() {
        this.start = this.ctrl = this.cur = null;
      },
      subbar: o.subbar,
      inspector: o.inspector,
      draw(ctx) {
        T.drawNodes(ctx, graph, o.layer);
        const cur = this.cur;
        if (!cur || !V.mouse.inside) return;
        if (this.start) {
          const a = this.start;
          const P = T.opts.roadMode === 'curve' && this.ctrl ? [[a.x, a.y], [this.ctrl.x, this.ctrl.y], [cur.x, cur.y]] : [[a.x, a.y], [cur.x, cur.y]];
          const poly = G.flatten(P, 40);
          const cum = G.cum(poly);
          const len = cum[cum.length - 1];
          if (len > 0.5) {
            if (T.opts.roadMode === 'curve' && !this.ctrl) {
              const [ax, ay] = V.w2s(a.x, a.y), [bx, by] = V.w2s(cur.x, cur.y);
              ctx.setLineDash([6, 5]);
              ctx.strokeStyle = 'rgba(255,255,255,0.7)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
              ctx.setLineDash([]);
            } else {
              o.ghost(ctx, poly, cum, len);
              V.screenSpace(ctx);
              ctx.globalAlpha = 1;
              const mid = G.polyAt(poly, cum, len / 2);
              const [mx, my] = V.w2s(mid.x, mid.y);
              V.label(ctx, U.fmtLen(len), mx, my - 22, len < MIN ? V.COLORS.danger : '#fff');
              if (o.levels) this.drawLevel(ctx, a, cur, len);
            }
            if (this.ctrl) {
              const [cx, cy] = V.w2s(this.ctrl.x, this.ctrl.y);
              ctx.fillStyle = '#fff';
              ctx.fillRect(cx - 3, cy - 3, 6, 6);
            }
          }
          T.drawSnap(ctx, a);
        }
        T.drawSnap(ctx, cur);
        if (o.levels && this.level && !this.start) {
          const [sx, sy] = V.w2s(cur.x, cur.y);
          V.label(ctx, Lv().text(this.level), sx, sy - 22, '#9fd8ff');
        }
      },
      // the height the next point goes at, and the slope up to it from where this piece starts
      drawLevel(ctx, a, cur, len) {
        const lv = Lv(), Tn = MB.terrain;
        const [sx, sy] = V.w2s(cur.x, cur.y);
        const n0 = a.kind === 'node' && graph.node(a.id);
        const l0 = n0 ? lv.of(n0) : this.level;
        if (!this.level && !l0) return;
        let txt = lv.text(this.level), color = '#9fd8ff';
        if (Tn && Tn.exists()) {
          const za = Tn.nodeHeight({ x: a.x, y: a.y }) + l0, zb = Tn.nodeHeight({ x: cur.x, y: cur.y }) + this.level;
          const g = Math.abs(zb - za) / Math.max(1, len);
          if (g > 0.001) txt += ' · ' + Math.round(g * 100) + '%';
          if (g > (o.maxGrade || 0.08)) color = V.COLORS.danger;
        }
        V.label(ctx, txt, sx, sy - 22, color);
      },
    };
    return tool;
  };
  const Lv = () => MB.levels;

  // ---- Polyline tool factory (fences and footpaths are both drawn this way) ----------------
  // Click to add points · click the last point again, double-click or Enter to finish · click the
  // first point to close a loop · right-click drops the last point · Esc cancels. Each tool brings
  // its own snap targets and what it commits.
  // o: {id, name, short, key, icon, group, hint, subbar, layer,
  //     snapAt(ev, {r, near, out}) -> {p, kind} | null (only asked with snap on and no Alt),
  //     onPoint?(s) (before a point is added), reset?() (on finish and deactivate),
  //     stroke() -> [color, widthM] (the preview line), commit(pts)}
  T.makePolylineTool = function (o) {
    return {
      id: o.id, name: o.name, short: o.short, key: o.key, cursor: 'crosshair', group: o.group, icon: o.icon, hint: o.hint,
      pts: [], cur: null,
      subbar: o.subbar,
      finish() {
        // drop repeated clicks on one spot
        const pts = this.pts.filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.05);
        this.pts = [];
        if (o.reset) o.reset.call(this);
        this.cur = null;
        if (pts.length < 2) return;
        o.commit(pts);
      },
      // Where a click would land: {p, kind} with kind 'close' (the first point), 'end' (the last
      // point: clicking there finishes), 'node' (a corner), 'seg' (along a line), whatever else
      // snapAt gives, or 'free'.
      place(ev) {
        const free = { p: [U.r2(ev.x), U.r2(ev.y)], kind: 'free' };
        const z = V.cam.zoom, r = 11 / z, near = (p) => Math.hypot(p[0] - ev.x, p[1] - ev.y);
        const mine = this.pts;
        if (mine.length >= 2 && near(mine[mine.length - 1]) < 7 / z) return { p: mine[mine.length - 1].slice(), kind: 'end' };
        if (mine.length >= 3 && near(mine[0]) < r) return { p: mine[0].slice(), kind: 'close' };
        if (!T.opts.snap || ev.alt) return free;
        const out = (bx) => ev.x < bx[0] - r || ev.x > bx[2] + r || ev.y < bx[1] - r || ev.y > bx[3] + r;
        return o.snapAt.call(this, ev, { r, near, out }) || free;
      },
      onDown(ev) {
        if (!V.editable(o.layer)) return MB.ui.toast(`The ${V.layer(o.layer).name} layer is hidden or locked.`);
        const s = this.place(ev);
        if (s.kind === 'end') return this.finish(); // clicking the last point again ends the line
        if (o.onPoint) o.onPoint.call(this, s);
        this.pts.push(s.p);
        if (s.kind === 'close') this.finish();
      },
      onMove(ev) {
        this.cur = this.place(ev);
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
        if (o.reset) o.reset.call(this);
      },
      draw(ctx) {
        const cur = this.cur && V.mouse.inside ? this.cur : null;
        const pts = cur && this.pts.length ? [...this.pts, cur.p] : this.pts;
        if (pts.length > 1) {
          const [color, width] = o.stroke();
          T.strokePoly(ctx, pts, color, width, 0);
        }
        for (const p of this.pts) {
          const [sx, sy] = V.w2s(p[0], p[1]);
          ctx.fillStyle = '#fff';
          ctx.fillRect(sx - 3, sy - 3, 6, 6);
        }
        // show what the next click will do: snap marker, or a ring on the point that finishes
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
    };
  };

  // The selection side of a stored polyline ({id, points}): pick, highlight, box-select, move,
  // and corner handles. A closed one (o.closed) keeps its repeated last point on the first.
  // o: {path, layer, order, box(f), width(f), closed?(f), inspect(objs)}
  T.polylineKind = function (o) {
    const P = o.path;
    return {
      path: P, layer: o.layer, order: o.order,
      pick(ev) {
        const tol = 6 / V.cam.zoom;
        for (const f of D.list(P)) {
          const b = o.box(f);
          if (ev.x < b[0] - tol || ev.x > b[2] + tol || ev.y < b[1] - tol || ev.y > b[3] + tol) continue;
          if (f.points.length > 1 && G.nearestOnPoly(f.points, ev.x, ev.y).d <= tol + o.width(f) / 2) return f;
        }
        return null;
      },
      highlight: (ctx, f, color) => T.strokePoly(ctx, f.points, color, o.width(f), 6),
      inBox: (b) => D.list(P).filter((f) => f.points.every((p) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3])),
      mover(items) {
        const orig = items.map((it) => ({ id: it.id, points: U.clone(it.obj.points) }));
        return { apply: (dx, dy) => orig.forEach((ob) => D.update(P, ob.id, { points: ob.points.map((p) => [U.r2(p[0] + dx), U.r2(p[1] + dy)]) })) };
      },
      handles(f) {
        const loop = !!(o.closed && o.closed(f)), n = f.points.length;
        return f.points.slice(0, loop ? n - 1 : n).map((p, i) => ({
          x: p[0], y: p[1],
          set(x, y) {
            const points = U.clone(f.points);
            points[i] = [U.r2(x), U.r2(y)];
            if (loop && i === 0) points[n - 1] = points[0].slice(); // a loop stays closed
            D.update(P, f.id, { points });
          },
          dbl() {
            if (n - (loop ? 1 : 0) <= 2) return;
            D.transact('Remove point', () => {
              let points = f.points.filter((_, j) => j !== i);
              if (loop && i === 0) points = [...points.slice(0, -1), points[0].slice()];
              D.update(P, f.id, { points });
            });
          },
        }));
      },
      remove: (f) => D.remove(P, f.id),
      inspect: o.inspect,
    };
  };

  // ---- Road --------------------------------------------------------------------------------

  const roadType = () => {
    const t = D.get(R.TYPES, T.opts.roadType);
    return t && !t.ring ? t : D.list(R.TYPES).find((x) => !x.ring);
  };
  T.roadType = roadType;
  // the roadside options chosen in the road tool, shaped like the fields a road keeps
  const roadside = () => ({ walk: T.opts.roadWalk || null, park: T.opts.roadPark || null, trees: T.opts.roadTrees === 'on' ? true : T.opts.roadTrees === 'off' ? false : null });
  const parkText = (d) => (d.parkSides ? R.PARK[d.parkStyle].name + ', ' + (d.parkSides === 2 ? 'both sides' : 'one side') : 'None');

  const roadTool = T.makePathTool({
    id: 'road', name: 'Road', key: 'd', group: 'build', graph: R, layer: 'roads',
    icon: '<path d="M7 21L10 3M17 21L14 3M12 5v3M12 11v3M12 17v3"/>',
    hintStart: 'Click to start a road · 1 straight · 2 curve · [ ] change road type · Alt ignores snapping',
    autoCtrl: (a, b) => R.rampCtrl(a, b, roadType().id),
    levels: true,
    props: () => ({ roadType: roadType().id, lanes: null, speedLimitMph: null, walk: T.opts.roadWalk || null, park: T.opts.roadPark || null, trees: roadside().trees }),
    ghost(ctx, poly, cum, len) {
      const type = roadType();
      V.paintRoads(ctx, [{ geo: { poly, cum, len }, type, dims: R.dims(roadside(), type) }], 0.6);
    },
    afterAdd: (res) => MB.bus.emit('road-drawn', res),
    keys(e) {
      if (e.key === '[' || e.key === ']') {
        const types = D.list(R.TYPES).filter((t) => !t.ring);
        const i = types.findIndex((t) => t.id === roadType().id);
        T.opts.roadType = types[(i + (e.key === ']' ? 1 : types.length - 1)) % types.length].id;
        T.saveOpts();
        return true;
      }
    },
    subbar() {
      const ui = MB.ui, h = U.h, cur = roadType();
      const types = ui.group(D.list(R.TYPES).filter((t) => !t.ring).map((t) =>
        h('button', { class: 'chip road' + (t.id === cur.id ? ' on' : ''), title: describeType(t), onclick: () => ((T.opts.roadType = t.id), T.saveOpts()) },
          h('i', { style: { background: t.surface === 'dirt' ? V.COLORS.dirt : t.surface === 'coral-sand' ? V.COLORS.coralSand : t.divided ? V.COLORS.highway : V.COLORS.asphalt, height: Math.round(U.clamp(R.dims(null, t).roadway / 2.2, 3, 14)) + 'px' } }), t.name)));
      // how the roadside is laid out, for the roads drawn next
      const pick = (key, list, tip) => h('label', { class: 'dim', title: tip, style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, { roadWalk: 'Sidewalks', roadPark: 'Parking', roadTrees: 'Trees' }[key],
        ui.select(T.opts[key] || '', list, (v) => ((T.opts[key] = v || ''), T.saveOpts())));
      const sides = ui.group(pick('roadWalk', R.WALKS, 'Sidewalks for the roads you draw next: as the road type says, wide, a strip of grass between the kerb and the sidewalk, or none'),
        pick('roadPark', R.PARKS, 'Kerbside parking for the roads you draw next: as the road type says, parallel, slanted, perpendicular, or none. Slanted and perpendicular parking make the road a good deal wider: deep spaces plus room to back out.'),
        pick('roadTrees', R.TREES, 'Street trees for the roads you draw next'));
      return [types, ui.modeChips(), sides, ui.group(ui.snapChips())];
    },
    inspector() {
      const ui = MB.ui, t = roadType(), d = R.dims(roadside(), t);
      return [
        ui.title(t.name),
        ui.readout('Lanes', t.lanes + (t.lanesMax > t.lanesMin ? ` (${t.lanesMin}–${t.lanesMax})` : '')),
        ui.readout('Direction', t.oneWay ? 'One-way' : t.divided ? 'Two-way, divided' : 'Two-way'),
        ui.readout('Roadway', d.roadway.toFixed(1) + ' m'),
        ui.readout('Sidewalks', d.sidewalk ? d.sidewalk.toFixed(1) + ' m each side' + (d.verge ? ', behind ' + d.verge + ' m of grass' : '') : 'None'),
        ui.readout('Street trees', d.treeSpacing ? 'Every ' + d.treeSpacing + ' m' : 'None'),
        ui.readout('Parking', parkText(d)),
        ui.readout('Speed limit', t.speedLimitMph + ' mph'),
        ui.actions([U.h('button', { class: 'btn', onclick: () => MB.library.open('roadTypes', t.id) }, 'Edit this road type…')]),
      ];
    },
  });
  function describeType(t) {
    const d = R.dims(null, t);
    return `${t.name}: ${t.lanes}${t.lanesMax > t.lanesMin ? ` (${t.lanesMin}–${t.lanesMax})` : ''} lane${t.lanes > 1 ? 's' : ''}, ${t.oneWay ? 'one-way' : 'two-way'}, ${d.roadway.toFixed(1)} m wide${t.sidewalk ? ', sidewalks' : ''}${t.median ? ', median' : ''}, ${t.speedLimitMph} mph`;
  }

  T.graphKinds(R, {
    layer: 'roads', order: 60,
    width: (s) => R.dims(s).roadway,
    inspectSegs(segs) {
      const ui = MB.ui, h = U.h, out = [];
      // ring pieces are edited through their roundabout, never as loose roads
      if (segs.some((s) => s.roundabout)) {
        const loose = segs.filter((s) => !s.roundabout);
        if (!loose.length) return [ui.title('Roundabout ring'), ui.note('This is part of a roundabout. Click the roundabout to name it, resize it, move it or turn it back into an intersection.'), ui.actions([ui.deleteBtn()])];
        segs = loose;
      }
      const typeIds = new Set(segs.map((s) => s.roadType));
      const type = typeIds.size === 1 ? R.type(segs[0]) : null;
      out.push(ui.title(segs.length === 1 ? segs[0].name || 'Road' : segs.length + ' roads'));
      if (MB.names) out.push(...MB.names.roadFields(segs));
      out.push(ui.field('Type', h('select', { onchange: (e) => D.transact('Change road type', () => segs.forEach((s) => D.update(R.SEGS, s.id, { roadType: e.target.value, lanes: null }))) },
        typeIds.size > 1 ? h('option', { value: '', disabled: true, selected: true }, 'Mixed') : null,
        D.list(R.TYPES).filter((t) => !t.ring).map((t) => h('option', { value: t.id, selected: type && t.id === type.id }, t.name)))));
      if (type) {
        if (type.lanesMax > type.lanesMin) {
          const lanes = new Set(segs.map((s) => R.dims(s).lanes));
          const step = type.oneWay || type.lanesMin % 2 ? 1 : 2;
          out.push(ui.field('Lanes', ui.num(lanes.size === 1 ? [...lanes][0] : null, { min: type.lanesMin, max: type.lanesMax, step }, (v) => {
            if (v != null) v = U.clamp(Math.round(v), type.lanesMin, type.lanesMax);
            D.transact('Change lanes', () => segs.forEach((s) => D.update(R.SEGS, s.id, { lanes: v === type.lanes ? null : v })));
          })));
        }
        const limits = new Set(segs.map((s) => s.speedLimitMph));
        out.push(ui.field('Speed limit (mph)', ui.num(limits.size === 1 ? [...limits][0] : null, { min: 5, max: 85, step: 5, placeholder: type.speedLimitMph + ' (type default)' }, (v) =>
          D.transact('Change speed limit', () => segs.forEach((s) => D.update(R.SEGS, s.id, { speedLimitMph: v }))))));
        const walks = new Set(segs.map((s) => s.walk || '')), trs = new Set(segs.map((s) => (s.trees === true ? 'on' : s.trees === false ? 'off' : '')));
        const mixed = (set, list) => (set.size === 1 ? list : [['mixed', 'Mixed']].concat(list));
        out.push(ui.field('Sidewalks', ui.select(walks.size === 1 ? [...walks][0] : 'mixed', mixed(walks, R.WALKS), (v) => v !== 'mixed' &&
          D.transact('Change sidewalks', () => segs.forEach((s) => D.update(R.SEGS, s.id, { walk: v || null }))))));
        out.push(ui.field('Street trees', ui.select(trs.size === 1 ? [...trs][0] : 'mixed', mixed(trs, R.TREES), (v) => v !== 'mixed' &&
          D.transact('Change street trees', () => segs.forEach((s) => D.update(R.SEGS, s.id, { trees: v === 'on' ? true : v === 'off' ? false : null }))))));
        const parks = new Set(segs.map((s) => s.park || ''));
        out.push(ui.field('Parking', ui.select(parks.size === 1 ? [...parks][0] : 'mixed', mixed(parks, R.PARKS), (v) => v !== 'mixed' &&
          D.transact('Change parking', () => segs.forEach((s) => D.update(R.SEGS, s.id, { park: v || null }))))));
        const d0 = R.dims(segs[0]);
        const spaces = segs.reduce((a, s) => a + R.parkCount(s), 0);
        out.push(ui.readout('Kerbside parking', segs.length === 1 ? parkText(d0) + (spaces ? ' · about ' + spaces + ' spaces' : '') : spaces ? 'About ' + spaces + ' spaces' : 'None'));
        if (segs.length === 1 && d0.parkSides === 1) out.push(ui.note('Parking is on the ' + R.driveSide() + '-hand side of the way the road runs. Reverse direction puts it on the other side.'));
        out.push(ui.readout('Width', d0.roadway.toFixed(1) + ' m' + (d0.sidewalk ? ' + ' + d0.sidewalk.toFixed(1) + ' m sidewalks' + (d0.verge ? ' behind grass' : '') : '')));
      }
      out.push(ui.readout('Length', U.fmtLen(segs.reduce((a, s) => a + R.geo(s).len, 0))));
      if (MB.levels) out.push(...MB.levels.segFields(segs));
      const actions = [h('button', { class: 'btn', title: 'Swap which way the road runs (matters for one-way roads)', onclick: () => D.transact('Reverse road', () => segs.forEach((s) => R.reverse(s))) }, 'Reverse direction')];
      if (segs.some((s) => s.curve && s.curve.length)) actions.push(h('button', { class: 'btn', onclick: () => D.transact('Straighten road', () => segs.forEach((s) => D.update(R.SEGS, s.id, { curve: [] }))) }, 'Straighten'));
      actions.push(ui.deleteBtn());
      out.push(ui.actions(actions));
      return out;
    },
    inspectNode(n) {
      const ui = MB.ui;
      const set = (k) => (v) => v != null && D.transact('Move node', () => D.update(R.NODES, n.id, { [k]: U.r2(v) }));
      if (n.roundabout) return [ui.title('Roundabout entry'), ui.note('Where a road meets a roundabout. Move or resize the roundabout to move it.'), ui.readout('Roads meeting here', String(R.segsAt(n.id).length))];
      return [
        ui.title(R.segsAt(n.id).length > 2 ? 'Intersection' : 'Road node'),
        ui.field('X (east, m)', ui.num(n.x, { step: 1 }, set('x'))),
        ui.field('Y (north, m)', ui.num(n.y, { step: 1 }, set('y'))),
        ui.readout('Roads meeting here', String(R.segsAt(n.id).length)),
        ...(MB.levels ? MB.levels.nodeFields(n) : []),
        ui.actions([ui.deleteBtn()]),
      ];
    },
  });

  // ---- Bulldoze ----------------------------------------------------------------------------

  const bulldozeTool = {
    id: 'bulldoze', name: 'Bulldoze', key: 'b', cursor: 'crosshair', group: 'edit',
    icon: '<path d="M4 20h16M7 16l8-10 5 4-8 10H9z"/>',
    hint: 'Click anything to remove it · click a node to remove everything meeting there · Ctrl+Z brings it back',
    hover: null,
    onMove(ev) {
      this.hover = K.pick(ev);
    },
    async onDown(ev) {
      const hit = K.pick(ev);
      if (!hit) return;
      this.hover = null;
      const before = await T.confirmRoadRemoval([{ path: hit.h.path, id: hit.obj.id }]);
      if (before === false || !D.get(hit.h.path, hit.obj.id)) return;
      D.transact('Bulldoze', () => {
        before();
        hit.h.remove(hit.obj);
      });
    },
    deactivate() {
      this.hover = null;
    },
    draw(ctx) {
      T.drawNodes(ctx, R, 'roads');
      if (MB.rail) T.drawNodes(ctx, MB.rail, 'rail');
      const h = this.hover;
      if (h && D.get(h.h.path, h.obj.id)) h.h.highlight(ctx, h.obj, T.COLOR.danger);
    },
  };

  // ---- Measure -----------------------------------------------------------------------------

  const measureTool = {
    id: 'measure', name: 'Measure', key: 'm', cursor: 'crosshair', group: 'edit',
    icon: '<path d="M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>',
    hint: 'Click points to measure a path · right-click or Esc to clear',
    pts: [], cur: null,
    onMove(ev) {
      this.cur = [ev.x, ev.y];
    },
    onDown(ev) {
      this.pts.push([ev.x, ev.y]);
    },
    onCancel() {
      this.pts = [];
    },
    onKey(e) {
      if (e.key === 'Escape') {
        this.pts = [];
        return true;
      }
    },
    deactivate() {
      this.pts = [];
    },
    draw(ctx) {
      const pts = this.cur && V.mouse.inside && this.pts.length ? [...this.pts, this.cur] : this.pts;
      if (!pts.length) return;
      ctx.strokeStyle = '#ffd24c';
      ctx.fillStyle = '#ffd24c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const [sx, sy] = V.w2s(p[0], p[1]);
        if (i) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
      });
      ctx.stroke();
      let total = 0;
      pts.forEach((p, i) => {
        const [sx, sy] = V.w2s(p[0], p[1]);
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (i) {
          const q = pts[i - 1];
          const l = G.dist(q[0], q[1], p[0], p[1]);
          total += l;
          const [qx, qy] = V.w2s(q[0], q[1]);
          if (pts.length > 2) V.label(ctx, U.fmtLen(l), (sx + qx) / 2, (sy + qy) / 2 - 14, '#ffd24c');
        }
      });
      if (pts.length > 1) {
        const last = pts[pts.length - 1];
        const [sx, sy] = V.w2s(last[0], last[1]);
        V.label(ctx, (pts.length > 2 ? 'Total ' : '') + U.fmtLen(total), sx, sy + 22);
      }
    },
  };

  // ---- Reference cards ---------------------------------------------------------------------

  const refTool = {
    id: 'reference', name: 'Real maps', short: 'Import', key: 'f', cursor: 'default', group: 'edit',
    icon: '<path d="M9 4l6 2 5-2v14l-5 2-6-2-5 2V6zM9 4v14M15 6v14"/>',
    hint: 'Click an imported map to select it · drag to move · corner handles scale · top handle rotates (Shift = 15° steps)',
    drag: null,
    handles(c) {
      const cs = Ref.corners(c);
      const top = Ref.toWorld(c, 0, c.hMeters / 2);
      const [tx, ty] = V.w2s(top[0], top[1]);
      const a = ((c.rotation + 90) * Math.PI) / 180;
      return {
        corners: cs.map((p) => V.w2s(p[0], p[1])),
        rot: [tx + Math.cos(a) * 28, ty - Math.sin(a) * 28],
        top: [tx, ty],
      };
    },
    pick(ev) {
      if (!V.editable('reference')) return null;
      const c = Ref.selected();
      if (c) {
        const h = this.handles(c);
        if (Math.hypot(h.rot[0] - ev.sx, h.rot[1] - ev.sy) <= 9) return { kind: 'rotate', card: c };
        for (const p of h.corners) if (Math.hypot(p[0] - ev.sx, p[1] - ev.sy) <= 9) return { kind: 'scale', card: c };
      }
      const hit = Ref.hit(ev.x, ev.y);
      return hit ? { kind: 'move', card: hit } : null;
    },
    // Cutting a piece out of the selected card: click the corners over it.
    cut: null, // { id, pts: [[x, y]], hover }
    cutHole: true,
    startCut(id) {
      this.cut = { id, pts: [], hover: null };
      MB.bus.emit('sel');
      V.request();
    },
    endCut() {
      this.cut = null;
      MB.bus.emit('sel');
      V.request();
    },
    finishCut() {
      const cut = this.cut, card = cut && D.get(Ref.CARDS, cut.id);
      if (!card) return this.endCut();
      if (cut.pts.length < 3) return;
      const b = G.bbox(cut.pts);
      if ((b[2] - b[0]) / card.scale < 20 || (b[3] - b[1]) / card.scale < 20) return MB.ui.toast('That piece is too small (under 20 m across in the real world).');
      this.cut = null;
      const piece = Ref.cutPiece(card, cut.pts, { hole: this.cutHole });
      Ref.select(piece.id);
      MB.ui.toast(`Cut out "${piece.name}". It sits on top: drag its corners to resize it.`);
    },
    onDown(ev) {
      if (this.cut) {
        const pts = this.cut.pts;
        if (pts.length >= 3) {
          const [fx, fy] = V.w2s(pts[0][0], pts[0][1]);
          if (Math.hypot(fx - ev.sx, fy - ev.sy) < 10) return this.finishCut();
        }
        const last = pts[pts.length - 1];
        // the second click of a double-click lands on the corner just made
        if (!last || Math.hypot(...V.w2s(last[0], last[1]).map((v, i) => v - [ev.sx, ev.sy][i])) > 3) pts.push([ev.x, ev.y]);
        return;
      }
      const hit = this.pick(ev);
      if (!hit) return Ref.select(null);
      const c = hit.card;
      if (Ref.selectedId !== c.id) Ref.select(c.id);
      this.drag = {
        kind: hit.kind, id: c.id, x: ev.x, y: ev.y, sx: ev.sx, sy: ev.sy, moved: false,
        orig: { x: c.x, y: c.y, scale: c.scale, rotation: c.rotation },
        dist0: Math.hypot(ev.x - c.x, ev.y - c.y) || 1,
        ang0: Math.atan2(ev.y - c.y, ev.x - c.x),
      };
    },
    onDbl() {
      if (this.cut) this.finishCut();
    },
    onMove(ev) {
      const d = this.drag;
      if (this.cut) {
        this.cut.hover = [ev.x, ev.y];
        V.canvas.style.cursor = 'crosshair';
        return;
      }
      if (!d) {
        const hit = this.pick(ev);
        V.canvas.style.cursor = !hit ? 'default' : hit.kind === 'move' ? 'move' : hit.kind === 'scale' ? 'nwse-resize' : 'grab';
        return;
      }
      if (!d.moved) {
        if (Math.hypot(ev.sx - d.sx, ev.sy - d.sy) < 3) return;
        d.moved = true;
        D.begin(d.kind === 'move' ? 'Move real map' : d.kind === 'scale' ? 'Scale real map' : 'Rotate real map');
      }
      const o = d.orig;
      if (d.kind === 'move') D.update(Ref.CARDS, d.id, { x: U.r2(o.x + ev.x - d.x), y: U.r2(o.y + ev.y - d.y) });
      else if (d.kind === 'scale') {
        const k = Math.hypot(ev.x - o.x, ev.y - o.y) / d.dist0;
        D.update(Ref.CARDS, d.id, { scale: U.clamp(Math.round(o.scale * k * 1000) / 1000, 0.02, 50) });
      } else {
        let deg = o.rotation + ((Math.atan2(ev.y - o.y, ev.x - o.x) - d.ang0) * 180) / Math.PI;
        if (ev.shift) deg = Math.round(deg / 15) * 15;
        deg = ((deg % 360) + 540) % 360 - 180;
        D.update(Ref.CARDS, d.id, { rotation: Math.round(deg * 10) / 10 });
      }
      MB.bus.emit('inspector-live');
    },
    onUp() {
      const d = this.drag;
      this.drag = null;
      if (d && d.moved) D.commit();
    },
    onCancel() {
      if (this.cut) return this.endCut();
      if (this.drag && this.drag.moved && D.inTx()) D.cancel();
      this.drag = null;
      Ref.select(null);
    },
    onKey(e) {
      if (this.cut) {
        if (e.key === 'Enter') this.finishCut();
        else if (e.key === 'Backspace' || e.key === 'Delete') this.cut.pts.pop();
        else if (e.key === 'Escape') this.endCut();
        else return false;
        V.request();
        return true;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && Ref.selectedId) {
        Ref.remove(Ref.selectedId);
        return true;
      }
      if (e.key === 'Escape') {
        this.onCancel();
        return true;
      }
    },
    deactivate() {
      if (D.inTx()) D.cancel();
      this.drag = null;
      this.cut = null;
      Ref.select(null);
    },
    subbar() {
      return [MB.ui.group(U.h('button', { class: 'chip', onclick: Ref.openPicker }, '+ Import a real place…'))];
    },
    drawCut(ctx) {
      const cut = this.cut;
      const pts = cut.hover && V.mouse.inside && cut.pts.length ? [...cut.pts, cut.hover] : cut.pts;
      if (!pts.length) return;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const [sx, sy] = V.w2s(p[0], p[1]);
        if (i) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
      });
      if (pts.length > 2) {
        ctx.closePath();
        ctx.fillStyle = 'rgba(76,194,255,0.18)';
        ctx.fill();
      }
      ctx.strokeStyle = '#4cc2ff';
      ctx.lineWidth = 2;
      ctx.stroke();
      cut.pts.forEach((p, i) => {
        const [sx, sy] = V.w2s(p[0], p[1]);
        ctx.beginPath();
        ctx.arc(sx, sy, i === 0 && cut.pts.length >= 3 ? 7 : 4, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#4cc2ff' : '#fff';
        ctx.fill();
      });
    },
    inspector() {
      return Ref.selected() ? MB.ui.inspectCard(Ref.selected()) : MB.ui.inspectCardList();
    },
    draw(ctx) {
      for (const c of D.list(Ref.CARDS)) {
        if (c.hidden) continue;
        const tl = Ref.corners(c)[0];
        const [sx, sy] = V.w2s(tl[0], tl[1]);
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = c.id === Ref.selectedId ? V.COLORS.accent : 'rgba(255,255,255,0.75)';
        ctx.fillText(`${c.name} · ×${c.scale}`, sx + 4, sy - 6);
      }
      if (this.cut) return this.drawCut(ctx);
      const c = Ref.selected();
      if (!c || !V.editable('reference')) return;
      const h = this.handles(c);
      ctx.strokeStyle = V.COLORS.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(h.top[0], h.top[1]);
      ctx.lineTo(h.rot[0], h.rot[1]);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      for (const p of h.corners) {
        ctx.beginPath();
        ctx.rect(p[0] - 5, p[1] - 5, 10, 10);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(h.rot[0], h.rot[1], 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    },
  };

  Ref.tool = refTool;
  T.register(selectTool);
  T.register(roadTool);
  T.core = { bulldozeTool, measureTool, refTool }; // registered last so they sit at the end of the bar
  T.finishRegistration = function () {
    T.register(bulldozeTool);
    T.register(measureTool);
    T.register(refTool);
  };
})();
