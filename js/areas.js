// Painted areas: polygon layers where each spot belongs to at most one kind (greenery now;
// biome regions and water reuse this). Painting with a brush or polygon unions into the chosen
// kind and carves the stroke out of every other kind on the same layer.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, V = MB.view, P = MB.poly, T = MB.tools;
  const A = (MB.areas = { defs: {} });

  const shapeOf = (a) => ({ polygon: a.polygon, holes: a.holes || [] });
  A.box = (a) => G.boxOf(a.polygon);
  A.hit = (path, x, y) => {
    const list = D.list(path);
    for (let i = list.length - 1; i >= 0; i--) {
      const b = A.box(list[i]);
      if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && P.inShape(shapeOf(list[i]), x, y)) return list[i];
    }
    return null;
  };

  // Paint `strokes` (shapes) as `value` on a layer, or erase them from it. Call inside a transaction.
  A.paint = function (def, value, strokes, erase) {
    const path = def.path, field = def.field;
    let box = null;
    for (const s of strokes) {
      const b = P.bbox(s);
      box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b;
    }
    if (!box) return;
    // (areas of a kind that differ in something else, as two kinds of forest do, stay two)
    const fresh = erase ? null : def.make(value), alike = (a) => a[field] === value && (!def.same || def.same(a, fresh));
    const minArea = def.minArea || 2; // square metres below which a scrap is dropped
    const touched = D.list(path).filter((a) => G.boxOverlap(A.box(a), box));
    const write = (a, s) => D.update(path, a.id, { polygon: P.round(s.polygon), holes: s.holes.length ? s.holes.map(P.round) : undefined });
    const create = (s, proto) => D.add(path, Object.assign(proto ? U.clone(proto) : def.make(value), { id: D.uid(def.idPrefix, path), polygon: P.round(s.polygon), holes: s.holes.length ? s.holes.map(P.round) : undefined }));
    // Carve the stroke out of everything it should not overlap.
    for (const a of touched) {
      if (!erase && alike(a)) continue;
      const left = P.diff([shapeOf(a)], strokes, minArea);
      if (!left.length) D.remove(path, a.id);
      else {
        write(a, left[0]);
        for (let i = 1; i < left.length; i++) create(left[i], a);
      }
    }
    if (erase) return;
    // Merge the stroke with same-kind areas it touches; reuse their ids where possible.
    const same = touched.filter(alike);
    const merged = P.union([...same.map(shapeOf), ...strokes], minArea);
    const free = new Set(same);
    for (const s of merged) {
      let owner = null;
      for (const a of free) {
        if (P.inShape(s, a.polygon[0][0], a.polygon[0][1]) || G.pointInPoly(s.polygon, ...P.centroid(a.polygon))) {
          owner = a;
          break;
        }
      }
      if (owner) {
        free.delete(owner);
        write(owner, s);
      } else create(s);
    }
    for (const a of free) D.remove(path, a.id);
  };

  // Define a painted-area layer: its drawing, its selectable kind and its paint tool.
  // def: {id, name, order, path, field, idPrefix, kinds() -> [{id, name, color}], make(value),
  //       alpha, optKey, tool: {id, name, short, key, icon, group}, inspectExtra(objs)}
  A.define = function (def) {
    A.defs[def.id] = def;
    const kindOf = (id) => def.kinds().find((k) => k.id === id) || { id, name: id, color: '#888' };

    V.addLayer({
      id: def.id, name: def.name, order: def.order,
      draw(ctx) {
        const b = V.bounds();
        V.worldSpace(ctx);
        const byKind = new Map();
        for (const a of D.list(def.path)) {
          if (!G.boxOverlap(A.box(a), b)) continue;
          if (!byKind.has(a[def.field])) byKind.set(a[def.field], []);
          byKind.get(a[def.field]).push(a);
        }
        for (const [k, list] of byKind) {
          ctx.beginPath();
          for (const a of list) P.trace(ctx, shapeOf(a));
          const kind = kindOf(k);
          ctx.globalAlpha = def.alpha == null ? 0.8 : def.alpha;
          ctx.fillStyle = kind.color;
          ctx.fill('evenodd');
          if (def.outline !== false) {
            ctx.globalAlpha = Math.min(1, (def.alpha == null ? 0.8 : def.alpha) + 0.2);
            ctx.strokeStyle = kind.edge || 'rgba(0,0,0,0.35)';
            ctx.lineWidth = 1.2 / V.cam.zoom;
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
        V.screenSpace(ctx);
        if (def.drawExtra) def.drawExtra(ctx);
      },
    });

    MB.kinds.add({
      path: def.path, layer: def.id, order: def.pickOrder || def.order, // pickOrder: what a click prefers, when that differs from the drawing order
      pick: (ev) => A.hit(def.path, ev.x, ev.y),
      highlight(ctx, a, color) {
        T.strokePoly(ctx, a.polygon, color, 0, 3, true);
        for (const hole of a.holes || []) T.strokePoly(ctx, hole, color, 0, 3, true);
      },
      inBox: (b) => D.list(def.path).filter((a) => { const ab = A.box(a); return ab[0] >= b[0] && ab[2] <= b[2] && ab[1] >= b[1] && ab[3] <= b[3]; }),
      mover(items) {
        const orig = items.map((it) => ({ id: it.id, polygon: U.clone(it.obj.polygon), holes: U.clone(it.obj.holes) }));
        const shift = (ring, dx, dy) => ring.map((p) => [U.r2(p[0] + dx), U.r2(p[1] + dy)]);
        return {
          apply(dx, dy) {
            for (const o of orig) D.update(def.path, o.id, { polygon: shift(o.polygon, dx, dy), holes: o.holes ? o.holes.map((r) => shift(r, dx, dy)) : undefined });
          },
        };
      },
      handles(a) {
        if (a.polygon.length > 60) return []; // brush-painted outlines have too many points to hand-edit
        return a.polygon.map((p, i) => ({
          x: p[0], y: p[1],
          set(x, y) {
            const polygon = U.clone(a.polygon);
            polygon[i] = [U.r2(x), U.r2(y)];
            D.update(def.path, a.id, { polygon });
          },
          dbl() {
            if (a.polygon.length > 3) D.transact('Remove point', () => D.update(def.path, a.id, { polygon: a.polygon.filter((_, j) => j !== i) }));
          },
        }));
      },
      remove: (a) => D.remove(def.path, a.id),
      inspect(objs) {
        const ui = MB.ui;
        const vals = new Set(objs.map((o) => o[def.field]));
        const area = objs.reduce((s, o) => s + P.shapeArea(shapeOf(o)), 0);
        return [
          ui.title(objs.length === 1 ? kindOf(objs[0][def.field]).name : objs.length + ' areas'),
          ui.field(def.fieldLabel || 'Kind', ui.select(vals.size === 1 ? [...vals][0] : '', [...(vals.size === 1 ? [] : [['', 'Mixed']]), ...def.kinds().map((k) => [k.id, k.name])], (v) => v && D.transact('Change area', () => objs.forEach((o) => D.update(def.path, o.id, Object.assign({ [def.field]: v }, def.patch && o[def.field] !== v ? def.patch(v) : {})))))),
          ui.readout('Area', area >= 10000 ? (area / 10000).toFixed(2) + ' ha' : Math.round(area) + ' m²'),
          ...(def.inspectExtra ? def.inspectExtra(objs) : []),
          ui.actions([ui.deleteBtn()]),
          objs.length === 1 && objs[0].polygon.length <= 60 ? ui.note('Drag a corner to reshape; double-click a corner to remove it.') : null,
        ];
      },
    });

    if (!def.tool) return;
    const ok = def.optKey;
    T.defOpts({ [ok + 'Kind']: def.kinds()[0] && def.kinds()[0].id, [ok + 'Mode']: def.tool.mode || 'brush', [ok + 'Erase']: false, brushRadius: 20 });
    const curKind = () => kindOf(def.kinds().some((k) => k.id === T.opts[ok + 'Kind']) ? T.opts[ok + 'Kind'] : (def.kinds()[0] || {}).id);
    T.register({
      id: def.tool.id, name: def.tool.name, short: def.tool.short, key: def.tool.key, icon: def.tool.icon, group: def.tool.group, cursor: 'crosshair',
      stroke: null, pts: [], cur: null,
      get hint() {
        if (T.opts[ok + 'Mode'] === 'polygon') return 'Click corners · click the first corner, double-click or press Enter to close · Esc cancels';
        return 'Drag to paint · [ ] brush size · Shift erases';
      },
      erasing: (ev) => T.opts[ok + 'Erase'] || (ev && ev.shift),
      commit(strokes, erase) {
        if (!def.kinds().length) return MB.ui.toast('Nothing to paint yet.');
        D.transact((erase ? 'Erase ' : 'Paint ') + def.name.toLowerCase(), () => A.paint(def, curKind().id, strokes, erase));
      },
      onDown(ev) {
        if (!V.editable(def.id)) return MB.ui.toast(`The ${def.name} layer is hidden or locked.`);
        if (T.opts[ok + 'Mode'] === 'polygon') {
          if (this.pts.length >= 3) {
            const [sx, sy] = V.w2s(this.pts[0][0], this.pts[0][1]);
            if (Math.hypot(sx - ev.sx, sy - ev.sy) < 10) return this.close(ev);
          }
          this.pts.push([U.r2(ev.x), U.r2(ev.y)]);
        } else this.stroke = { pts: [[ev.x, ev.y]], erase: this.erasing(ev) };
      },
      onMove(ev) {
        this.cur = [ev.x, ev.y];
        this.shift = ev.shift;
        const s = this.stroke;
        if (s) {
          const last = s.pts[s.pts.length - 1];
          if (Math.hypot(ev.x - last[0], ev.y - last[1]) > T.opts.brushRadius / 4) s.pts.push([ev.x, ev.y]);
        }
      },
      onUp() {
        const s = this.stroke;
        this.stroke = null;
        if (!s) return;
        const r = T.opts.brushRadius;
        this.commit(s.pts.length === 1 ? [{ polygon: P.circle(s.pts[0][0], s.pts[0][1], r, 28), holes: [] }] : P.buffer(s.pts, r), s.erase);
      },
      close(ev) {
        const pts = this.pts;
        this.pts = [];
        if (pts.length >= 3) this.commit(P.union([{ polygon: pts, holes: [] }], def.minArea || 1), this.erasing(ev));
      },
      onDbl(ev) {
        if (T.opts[ok + 'Mode'] === 'polygon') {
          this.pts.pop(); // the second click of the double-click added a duplicate corner
          this.close(ev);
        }
      },
      onCancel() {
        this.pts = [];
        this.stroke = null;
      },
      onKey(e) {
        if (e.key === 'Escape') {
          this.onCancel();
          return true;
        }
        if (e.key === 'Enter' && this.pts.length >= 3) {
          this.close(null);
          return true;
        }
        if (e.key === '[' || e.key === ']') {
          const now = T.opts.brushRadius, next = Math.round(now * (e.key === ']' ? 1.25 : 0.8));
          T.opts.brushRadius = U.clamp(next === now ? now + (e.key === ']' ? 1 : -1) : next, def.tool.brushMin || 2, 400);
          T.saveOpts();
          return true;
        }
      },
      deactivate() {
        this.onCancel();
      },
      subbar() {
        const ui = MB.ui;
        const kindChip = (k) => ui.chip([ui.swatch(k.color), k.name], curKind().id === k.id && !T.opts[ok + 'Erase'], (k.group ? k.group + ' · ' : '') + k.name, () => ((T.opts[ok + 'Kind'] = k.id), (T.opts[ok + 'Erase'] = false), T.saveOpts()));
        const kindChips = () => {
          const kinds = def.kinds(), groups = [...new Set(kinds.map((k) => k.group || ''))];
          // kinds that name a group get a block of chips each, so a long list wraps tidily
          return groups.map((g) => ui.group(kinds.filter((k) => (k.group || '') === g).map(kindChip)));
        };
        return [
          ...(def.chips ? def.chips() : kindChips()),
          ui.group(ui.optChip('Brush', ok + 'Mode', 'brush', 'Paint with a round brush'), ui.optChip('Outline', ok + 'Mode', 'polygon', 'Click out a polygon'), ui.chip('Erase', T.opts[ok + 'Erase'], 'Erase instead of paint (or hold Shift)', () => ((T.opts[ok + 'Erase'] = !T.opts[ok + 'Erase']), T.saveOpts()))),
          T.opts[ok + 'Mode'] === 'brush' ? ui.optSlider('Size', 'brushRadius', def.tool.brushMin || 2, 200, 1, (v) => v * 2 + ' m') : null,
          ...(def.tool.subbarExtra ? def.tool.subbarExtra() : []),
        ];
      },
      inspector: def.tool.inspector,
      draw(ctx) {
        const erase = T.opts[ok + 'Erase'] || this.shift;
        const color = erase ? V.COLORS.danger : curKind().color || '#fff';
        if (T.opts[ok + 'Mode'] === 'polygon') {
          const pts = this.cur && V.mouse.inside ? [...this.pts, this.cur] : this.pts;
          if (!pts.length) return;
          ctx.beginPath();
          pts.forEach((p, i) => {
            const [sx, sy] = V.w2s(p[0], p[1]);
            if (i) ctx.lineTo(sx, sy);
            else ctx.moveTo(sx, sy);
          });
          ctx.closePath();
          ctx.globalAlpha = 0.3;
          ctx.fillStyle = color;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          for (const p of this.pts) {
            const [sx, sy] = V.w2s(p[0], p[1]);
            ctx.fillStyle = '#fff';
            ctx.fillRect(sx - 3, sy - 3, 6, 6);
          }
          return;
        }
        const r = T.opts.brushRadius;
        if (this.stroke) T.strokePoly(ctx, this.stroke.pts.length > 1 ? this.stroke.pts : [this.stroke.pts[0], this.stroke.pts[0]], color + '88', r * 2, 0);
        if (this.cur && V.mouse.inside) {
          const [sx, sy] = V.w2s(this.cur[0], this.cur[1]);
          ctx.beginPath();
          ctx.arc(sx, sy, r * V.cam.zoom, 0, Math.PI * 2);
          ctx.strokeStyle = erase ? V.COLORS.danger : '#fff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          const tag = !erase && def.tag && def.tag(this.cur[0], this.cur[1]); // (what is about to be painted, under the brush)
          if (tag) { const y = Math.min(sy + r * V.cam.zoom + 18, ctx.canvas.clientHeight - 14); ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(tag, sx, y); ctx.fillStyle = '#fff'; ctx.fillText(tag, sx, y); ctx.textAlign = 'start'; }
        }
      },
    });
  };

  // ---- Greenery ----------------------------------------------------------------------------

  A.GREENERY = [
    { id: 'park', name: 'Park', color: '#3f7248' },
    { id: 'lawn', name: 'Lawn', color: '#5f8a45' },
    { id: 'forest', name: 'Forest', color: '#2a4d35' },
    { id: 'meadow', name: 'Meadow', color: '#7d8f45' }, // (wild grass and flowers: js/meadow.js)
    { id: 'farmland', name: 'Farmland', color: '#8a8046' },
    { id: 'pine-belt', name: 'Pine belt (seaside black pines)', color: '#2f5a3a' }, // (treegen.js: dense pruned black pines, little under them)
  ];
  A.define({
    id: 'greenery', name: 'Greenery', order: 20, path: 'greenery', field: 'kind', idPrefix: 'g', optKey: 'green',
    kinds: () => A.GREENERY,
    make: (kind) => ({ kind }),
    tool: { id: 'greenery', name: 'Greenery', short: 'Parks & woods', key: 'g', group: 'nature', icon: '<path d="M12 21v-6M5 15c-2-4 1-7 3-7 0-3 2-5 4-5s4 2 4 5c2 0 5 3 3 7z"/>' },
  });
})();
